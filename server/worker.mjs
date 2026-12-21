import { custom, showTime } from './rules.mjs'
import { solo } from './solo.mjs'
import { DurableObject } from 'cloudflare:workers'
import { advance, check, ratings, room, seat, start, submit, view } from './match.mjs'

const reply = (data, status = 200) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } })
const digest = async (value) =>
  Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('')
const token = () => crypto.randomUUID().replaceAll('-', '')
export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname !== '/api/arena' || request.method !== 'POST')
      return reply({ error: 'Unknown route' }, 404)
    if (
      request.headers.get('content-type') !== 'application/json' ||
      Number(request.headers.get('content-length') || Infinity) > 750000
    )
      return reply({ error: 'Invalid request' }, 400)
    const origin = request.headers.get('origin')
    if (origin && origin !== new URL(request.url).origin) return reply({ error: 'Wrong origin' }, 403)
    return env.ARENA.getByName('arena-v1').fetch(request)
  },
}

// One coordinator serializes all state changes, including final Elo settlement.
export class Arena extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env)
    this.sql = ctx.storage.sql
    this.sql.exec(
      'CREATE TABLE IF NOT EXISTS people(id TEXT PRIMARY KEY, secret TEXT UNIQUE, name TEXT, elo INTEGER DEFAULT 1000, games INTEGER DEFAULT 0, currentRoom TEXT)',
    )
    this.sql.exec('CREATE TABLE IF NOT EXISTS saves(id TEXT PRIMARY KEY, data TEXT, revision INTEGER)')
    this.sql.exec('CREATE TABLE IF NOT EXISTS rooms(code TEXT PRIMARY KEY, data TEXT, due INTEGER)')
    this.sql.exec('CREATE TABLE IF NOT EXISTS credits(id TEXT,day TEXT,qid TEXT,PRIMARY KEY(id,day,qid))')
    this.sql.exec('CREATE TABLE IF NOT EXISTS reports(id TEXT,qid TEXT,reason TEXT,PRIMARY KEY(id,qid))')
    this.sql.exec(
      'CREATE TABLE IF NOT EXISTS dailyScores(id TEXT,day TEXT,correct INTEGER,PRIMARY KEY(id,day))',
    )
    this.sql.exec('CREATE TABLE IF NOT EXISTS dailyDeck(day TEXT PRIMARY KEY, ids TEXT, seed TEXT)')
    this.sql.exec('CREATE TABLE IF NOT EXISTS lastDaily(qid TEXT PRIMARY KEY, stamp INTEGER)')
    this.sql.exec(
      'CREATE TABLE IF NOT EXISTS dailyCalibration(id TEXT PRIMARY KEY,day TEXT,correct INTEGER,edges INTEGER,firstHalf INTEGER)',
    )
    this.sql.exec('CREATE TABLE IF NOT EXISTS solo(id TEXT PRIMARY KEY,data TEXT)')
    this.sql.exec(
      'CREATE TABLE IF NOT EXISTS ladders(id TEXT PRIMARY KEY, soloElo INTEGER DEFAULT 1000, soloCount INTEGER DEFAULT 0,showElo INTEGER DEFAULT 1000,showGames INTEGER DEFAULT 0)',
    )

    this.sql.exec('CREATE INDEX IF NOT EXISTS timer ON rooms(due)')
  }
  row(query, ...args) {
    return this.sql.exec(query, ...args).toArray()[0]
  }
  store(m, now) {
    const done = ['finished', 'cancelled'].includes(m.phase)
    if (done) {
      if (m.phase === 'finished' && m.kind !== 'custom') {
        const show = !!m.scheduled
        const accounts = new Map(
          m.players.map((p) => [
            p.id,
            this.row(
              show ? 'SELECT showElo AS elo FROM ladders WHERE id=?' : 'SELECT elo FROM people WHERE id=?',
              p.id,
            ).elo,
          ]),
        )
        for (const { id, delta } of ratings(m, accounts)) {
          this.sql.exec(
            show
              ? 'UPDATE ladders SET showElo=showElo+?,showGames=showGames+1 WHERE id=?'
              : 'UPDATE people SET elo=elo+?, games=games+1 WHERE id=?',
            delta,
            id,
          )
          m.players.find((p) => p.id === id).delta = delta
        }
      }
      this.sql.exec('UPDATE people SET currentRoom=NULL WHERE currentRoom=?', m.code)
    }
    this.sql.exec(
      'INSERT OR REPLACE INTO rooms VALUES(?,?,?)',
      m.code,
      JSON.stringify(m),
      done ? now + 3600000 : m.deadline,
    )
  }
  tick(now) {
    for (const r of this.sql.exec('SELECT * FROM rooms WHERE due<=? LIMIT 30', now).toArray()) {
      const m = JSON.parse(r.data)
      if (advance(m, now)) this.store(m, now)
      else this.sql.exec('DELETE FROM rooms WHERE code=?', r.code)
    }
  }
  async schedule() {
    const when = this.row('SELECT MIN(due) AS next FROM rooms').next
    if (when && when !== (await this.ctx.storage.getAlarm())) await this.ctx.storage.setAlarm(when)
  }
  async alarm() {
    this.ctx.storage.transactionSync(() => this.tick(Date.now()))
    await this.schedule()
  }
  async fetch(request) {
    try {
      const body = await request.json()
      const creating = body?.action === 'register'
      const key = creating ? token() : request.headers.get('authorization')?.slice(7)
      check(typeof key === 'string' && /^[a-f0-9]{32}$/.test(key), 'Enter a valid account key')
      const hash = await digest(key)
      const now = Date.now()
      this.ctx.storage.transactionSync(() => this.tick(now))
      const result = this.ctx.storage.transactionSync(() => this.handle(body, hash, now))
      return reply(creating ? { ...result, key } : result)
    } catch (e) {
      if (e instanceof RangeError || e instanceof SyntaxError) return reply({ error: e.message }, 400)
      console.error(e.message)
      return reply({ error: 'Arena temporarily unavailable' }, 503)
    } finally {
      await this.schedule()
    }
  }
  handle(b, secret, now) {
    const action = b.action
    if (action === 'register') {
      check(
        typeof b.name === 'string' && /^[a-zA-Z0-9 _-]{2,20}$/.test(b.name.trim()),
        'Use 2–20 letters, digits, spaces, - or _',
      )
      this.sql.exec('INSERT INTO people(id,secret,name) VALUES(?,?,?)', token(), secret, b.name.trim())
    }
    const me = this.row('SELECT id,name,elo,games,currentRoom FROM people WHERE secret=?', secret)
    check(me, 'Account key not recognized')
    if (!this.row('SELECT id FROM ladders WHERE id=?', me.id))
      this.sql.exec('INSERT OR IGNORE INTO ladders(id) VALUES(?)', me.id)
    if (action === 'report') {
      check(
        ['Too hard', 'Too easy', 'Wrong answer', 'Ambiguous', 'Wrong topic'].includes(b.reason) &&
          typeof b.qid === 'string' &&
          this.row('SELECT 1 FROM credits WHERE id=? AND qid=?', me.id, b.qid),
        'Only recently played questions can be reported',
      )
      this.sql.exec('INSERT OR REPLACE INTO reports VALUES(?,?,?)', me.id, b.qid, b.reason)
      return { ok: true }
    }
    if (action === 'solo') return solo(this, me.id, b, now)
    const next = showTime(now, this.env.SHOW_HOUR_UTC, this.env.SHOW_DAYS_UTC)
    if (action === 'register' || action === 'account') {
      const stats = this.row('SELECT * FROM ladders WHERE id=?', me.id)
      Object.assign(me, stats, { overall: Math.round((stats.soloElo + stats.showElo + me.elo) / 3) })
      const rooms = this.sql
        .exec(
          "SELECT code,json_extract(data,'$.players[0].name') AS host,json_array_length(data,'$.players') AS count FROM rooms WHERE json_extract(data,'$.phase')='lobby' AND json_extract(data,'$.options.listed')=1 AND json_array_length(data,'$.players')<100 LIMIT 20",
        )
        .toArray()
      const board = this.sql
        .exec(
          'SELECT p.id,p.name,p.elo,p.games,l.soloElo,l.showElo,ROUND((p.elo+l.soloElo+l.showElo)/3.0) AS overall FROM people p JOIN ladders l ON l.id=p.id WHERE p.games+l.showGames+l.soloCount>0 ORDER BY overall DESC,p.id LIMIT 20',
        )
        .toArray()
      return {
        me,
        next,
        board,
        rooms,
        cut: Number(this.env.SHOW_CUT_PERCENT ?? 15),
        revision: this.row('SELECT revision FROM saves WHERE id=?', me.id)?.revision || 0,
      }
    }
    if (action === 'backup') {
      check(
        b.profile?.version === 1 && b.profile.stats && !b.profile.activeRun,
        'Finish your solo run before saving',
      )
      const revision = this.row('SELECT revision FROM saves WHERE id=?', me.id)?.revision || 0
      check(b.revision === revision, 'Newer backup available. Refresh before saving.')
      this.sql.exec(
        'INSERT OR REPLACE INTO saves VALUES(?,?,?)',
        me.id,
        JSON.stringify(b.profile),
        revision + 1,
      )
      return { revision: revision + 1 }
    }
    if (action === 'restore') {
      const save = this.row('SELECT * FROM saves WHERE id=?', me.id)
      check(save, 'No backup yet')
      return { profile: JSON.parse(save.data) }
    }
    let m
    if (['create', 'ranked', 'queue', 'join'].includes(action)) {
      check(!me.currentRoom, 'Resume your current room first')
      if (action === 'ranked') {
        const waiting = this.row(
          "SELECT data FROM rooms WHERE code LIKE 'R-%' AND json_extract(data,'$.phase')='lobby' ORDER BY due LIMIT 1",
        )
        m = waiting ? JSON.parse(waiting.data) : room('R-' + token(), null, now)
        m.kind = 'ranked'
      } else if (action === 'create') {
        const code = token().slice(0, 8).toUpperCase()
        check(!this.row('SELECT code FROM rooms WHERE code=?', code), 'Try again')
        m = room(code, null, now)
        custom(m, b.options)
      } else {
        if (action === 'queue')
          check(next - now <= 15 * 60000 && b.slot === next, 'Queue opens 15 minutes before the show')
        const code = action === 'queue' ? 'S' + next : b.code
        check(typeof code === 'string', 'Invalid code')
        const data = this.row('SELECT data FROM rooms WHERE code=?', code)?.data
        if (data) m = JSON.parse(data)
        else if (action === 'queue') {
          m = room(code, next, now)
          const cut = Number(this.env.SHOW_CUT_PERCENT ?? 15)
          check(cut >= 1 && cut <= 100, 'Invalid show settings')
          m.cutRate = cut / 100
        }
        check(m && m.kind !== 'ranked' && !!m.scheduled === (action === 'queue'), 'Room unavailable')
      }
      seat(m, me)
      if (m.kind === 'ranked' && m.players.length === 2) start(m, now)
      this.sql.exec('UPDATE people SET currentRoom=? WHERE id=?', m.code, me.id)
    } else {
      check(typeof b.code === 'string', 'Enter a room code')
      const data = this.row('SELECT data FROM rooms WHERE code=?', b.code)?.data
      check(data, 'Room expired')
      m = JSON.parse(data)
      check(
        m.players.some((p) => p.id === me.id),
        'Not in room',
      )
      if (action === 'state') return view(m, me.id, now)
      if (action === 'leave') {
        check(m.phase === 'lobby', 'Match already started')
        m.players = m.players.filter((p) => p.id !== me.id)
        this.sql.exec('UPDATE people SET currentRoom=NULL WHERE id=?', me.id)
        if (m.players.length) this.store(m, now)
        else this.sql.exec('DELETE FROM rooms WHERE code=?', m.code)
        return {}
      }
      if (action === 'start') {
        check(!m.scheduled && m.kind !== 'ranked' && m.players[0]?.id === me.id, 'Only the host can start')
        start(m, now)
      } else if (action === 'submit') submit(m, me.id, b, now)
      else check(false, 'Unknown action')
    }
    this.store(m, now)
    return view(m, me.id, now)
  }
}
