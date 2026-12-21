import { DurableObject } from 'cloudflare:workers'
import { advance, check, ratings, room, seat, start, submit, view } from './match.mjs'

const reply = (data, status = 200) =>
  Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } })
const digest = async (value) =>
  Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('')
const token = () => crypto.randomUUID().replaceAll('-', '')
function showTime(now, hour) {
  const slot = new Date(now)
  slot.setUTCHours(Number(hour), 0, 0, 0)
  return +slot > now ? +slot : +slot + 86400000
}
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
    this.sql.exec('CREATE INDEX IF NOT EXISTS timer ON rooms(due)')
  }
  row(query, ...args) {
    return this.sql.exec(query, ...args).toArray()[0]
  }
  store(m, now) {
    const done = ['finished', 'cancelled'].includes(m.phase)
    if (done) {
      if (m.phase === 'finished') {
        const accounts = new Map(
          m.players.map((p) => [p.id, this.row('SELECT elo FROM people WHERE id=?', p.id).elo]),
        )
        for (const { id, delta } of ratings(m, accounts)) {
          this.sql.exec('UPDATE people SET elo=elo+?, games=games+1 WHERE id=?', delta, id)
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
    const next = showTime(now, this.env.SHOW_HOUR_UTC)
    if (action === 'register' || action === 'account') {
      const board = this.sql
        .exec('SELECT id,name,elo,games FROM people WHERE games>0 ORDER BY elo DESC,games DESC,id LIMIT 20')
        .toArray()
      return {
        me,
        next,
        board,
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
    if (['create', 'queue', 'join'].includes(action)) {
      check(!me.currentRoom, 'Resume your current room first')
      if (action === 'create') {
        const code = token().slice(0, 8).toUpperCase()
        check(!this.row('SELECT code FROM rooms WHERE code=?', code), 'Try again')
        m = room(code, null, now)
      } else {
        if (action === 'queue')
          check(next - now <= 15 * 60000 && b.slot === next, 'Queue opens 15 minutes before the show')
        const code = action === 'queue' ? 'S' + next : b.code
        check(typeof code === 'string', 'Invalid code')
        const data = this.row('SELECT data FROM rooms WHERE code=?', code)?.data
        if (data) m = JSON.parse(data)
        else if (action === 'queue') m = room(code, next, now)
        check(m && !!m.scheduled === (action === 'queue'), 'Room unavailable')
      }
      seat(m, me)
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
        check(!m.scheduled && m.players[0]?.id === me.id, 'Only the host can start')
        start(m, now)
      } else if (action === 'submit') submit(m, me.id, b, now)
      else check(false, 'Unknown action')
    }
    this.store(m, now)
    return view(m, me.id, now)
  }
}
