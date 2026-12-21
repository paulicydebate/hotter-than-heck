import { categories } from '../lib/catalog'
import { KEY, LAST, request, guest } from '../lib/api'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { loadProfile, saveProfile } from '../lib/storage'
import { SOLO_EDGES, ONE_VS_X_EDGES } from '../lib/edges'
import { rankForElo } from '../lib/ranks'
import { CavernScene } from './CavernScene'
import { CornerCutterIcon, DoubleDipIcon, SwapIcon } from './pixel/EdgeIcons'

type Player = {
  overall: number
  soloElo: number
  showElo: number
  id: string
  name: string
  elo: number
  games: number
  currentRoom: string | null
}
type Account = {
  cut: number
  rooms: { code: string; host: string; count: number }[]
  me: Player
  board: Player[]
  next: number
  revision: number
  key?: string
}
type Match = {
  kind: 'custom' | 'ranked' | 'show'
  options?: { seconds: number; rounds: number; edges: boolean; category: string; low: number; high: number }

  code: string
  scheduled: number | null
  phase: 'lobby' | 'answer' | 'reveal' | 'finished' | 'cancelled'
  host: boolean
  featured: string | null
  round: number
  remaining: number
  players: { id: string; name: string; points: number; out: number; delta?: number; winner: boolean }[]
  me: {
    out: number
    used: string[]
    cut?: number[]
    armed: boolean
    miss?: number
    choice?: number
    copy?: string
    earned: number
  }
  question?: { id: string; prompt: string; choices: string[]; correct?: number }
}

export function Online() {
  const [user, setUser] = useState<Account>()
  const [game, setGame] = useState<Match>()
  const [options, configure] = useState({
    seconds: 25,
    rounds: 12,
    low: 1,
    high: 12,
    category: '',
    edges: true,
    listed: false,
  })
  const [key, setKey] = useState('')
  const [code, setCode] = useState('')
  const [msg, tell] = useState('')
  const [busy, setBusy] = useState(() => Boolean(localStorage.getItem(KEY)))
  const [showKey, reveal] = useState(false)
  const [now, setNow] = useState(Date.now)
  const epoch = useRef(0)
  const codeInPlay = game?.code
  const done = game?.phase === 'finished' || game?.phase === 'cancelled'

  async function act(fn: () => Promise<void>) {
    ++epoch.current
    setBusy(true)
    tell('')
    try {
      await fn()
    } catch (e) {
      tell(e instanceof Error ? e.message : 'Connection interrupted')
    } finally {
      setBusy(false)
    }
  }
  async function login(credential = localStorage.getItem(KEY)) {
    const account = await request<Account>('account', {}, credential || (await guest()))
    const nextKey = account.key || credential
    if (nextKey !== localStorage.getItem(KEY)) localStorage.removeItem(LAST)
    if (nextKey) localStorage.setItem(KEY, nextKey)
    setUser(account)
    setKey('')
    reveal(false)
    const active = account.me.currentRoom
    if (active) {
      localStorage.setItem(LAST, active)
      setGame(await request<Match>('state', { code: active }))
    } else if (localStorage.getItem(LAST)) {
      try {
        setGame(await request<Match>('state', { code: localStorage.getItem(LAST) }))
      } catch {
        localStorage.removeItem(LAST)
      }
    }
  }
  const resume = useEffectEvent(() => {
    void act(() => login())
  })
  useEffect(() => {
    const init = setTimeout(resume, 0)
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => {
      clearTimeout(init)
      clearInterval(timer)
    }
  }, [])
  useEffect(() => {
    if (!codeInPlay || done || busy) return
    let stopped = false
    let timer = 0
    async function poll() {
      const generation = epoch.current
      try {
        const fresh = await request<Match>('state', { code: codeInPlay })
        if (!stopped && generation === epoch.current) {
          setGame(fresh)
          tell('')
        }
      } catch (e) {
        if (!stopped) tell(e instanceof Error ? e.message : 'Reconnecting')
      }
      if (!stopped) timer = window.setTimeout(poll, 900)
    }
    timer = window.setTimeout(poll, 700)
    return () => {
      stopped = true
      clearTimeout(timer)
    }
  }, [codeInPlay, done, busy])

  function play(action: string, values: object = {}) {
    void act(async () => {
      const fresh = await request<Match>(action, {
        code: game?.code || code.toUpperCase().trim(),
        round: game?.round,
        question: game?.question?.id,
        ...values,
      })
      if (action === 'leave') {
        localStorage.removeItem(LAST)
        setGame(undefined)
        await login()
      } else {
        localStorage.setItem(LAST, fresh.code)
        setGame(fresh)
      }
    })
  }
  const notice = msg && (
    <p role="status" className="arena-note">
      {msg}
    </p>
  )
  if (!user)
    return (
      <section className="hero online">
        <h1>ENTER THE ARENA</h1>
        <button className="primary-btn" disabled={busy} onClick={() => void act(() => login(null))}>
          {busy ? 'ENTERING…' : 'PLAY AS GUEST'}
        </button>
        <label htmlFor="guest-key">Existing account key</label>
        <input
          className="name-input"
          type="password"
          autoComplete="off"
          id="guest-key"
          placeholder="Existing account key"
          value={key}
          onChange={(e) => setKey(e.target.value)}
        />
        <button disabled={busy} className="secondary-btn" onClick={() => void act(() => login(key.trim()))}>
          SIGN IN
        </button>
        {notice}
      </section>
    )
  const me = user.me
  if (game) {
    const q = game.question
    const self = game.me
    const locked = busy || self.choice != null || !!self.copy || game.phase !== 'answer' || !!self.out
    const featured = game.featured === me.id
    const remaining = game.players.filter((p) => !p.out)
    const winner = game.players[0]
    const shared = game.players.filter((p) => p.winner)
    return (
      <section className="online hero">
        <h1>
          {game.scheduled ? '1 VS 99 LIVE' : game.kind === 'ranked' ? 'RANKED DUEL' : 'ROOM ' + game.code}
        </h1>
        {notice}
        {msg && (
          <button
            className="ghost-btn"
            onClick={() =>
              void act(async () => {
                setGame(undefined)
                await login()
              })
            }
          >
            RECONNECT
          </button>
        )}
        {game.phase === 'lobby' && (
          <>
            <p>
              {game.scheduled
                ? 'Starts ' + new Date(game.scheduled).toLocaleString() + ' with 10–100 entrants.'
                : game.kind === 'ranked'
                  ? 'Waiting for an opponent. The duel starts automatically.'
                  : `Share the code · ${game.options?.rounds} questions · ${game.options?.seconds}s each · ${game.options?.edges ? 'Edges enabled' : 'No Edges'}`}
            </p>
            {game.host && game.kind === 'custom' && (
              <button
                className="primary-btn"
                disabled={busy || game.players.length < 2}
                onClick={() => play('start')}
              >
                START MATCH
              </button>
            )}
            <button className="ghost-btn" disabled={busy} onClick={() => play('leave')}>
              LEAVE LOBBY
            </button>
          </>
        )}
        {game.phase === 'cancelled' && <p>Match cancelled. No rating change.</p>}
        {game.phase === 'finished' && (
          <h2>{!game.scheduled && shared.length > 1 ? 'Shared victory' : winner.name + ' wins'}</h2>
        )}
        {done && (
          <button
            className="primary-btn"
            onClick={() =>
              void act(async () => {
                localStorage.removeItem(LAST)
                setGame(undefined)
                await login()
              })
            }
          >
            BACK TO ARENA
          </button>
        )}
        {!done && game.round > 0 && (
          <>
            <CavernScene
              compact
              level={Math.min(game.round, 12)}
              mood={game.phase === 'answer' ? 'idle' : self.earned ? 'happy' : 'singed'}
            />
            <strong>
              Q {game.round} · {Math.ceil(game.remaining / 1000)}s · {remaining.length} playing
            </strong>
            {game.scheduled && remaining.length === 2 && <strong>FINAL TWO · SUDDEN DEATH</strong>}
            {game.scheduled && (
              <p>
                {self.out
                  ? 'Eliminated · Watching'
                  : featured
                    ? 'You are the One'
                    : 'The One · ' + game.players.find((p) => p.id === game.featured)?.name}
              </p>
            )}
          </>
        )}
        {q && (
          <>
            <section className="question-card">
              <h2>{q.prompt}</h2>
            </section>
            <div className="choice-grid">
              {q.choices.map((text, i) => {
                const cut = self.cut?.includes(i) || self.miss === i
                const state =
                  q.correct === i
                    ? 'correct'
                    : cut
                      ? 'eliminated'
                      : self.choice === i
                        ? q.correct == null
                          ? 'locked'
                          : 'wrong'
                        : ''
                return (
                  <button
                    key={i}
                    disabled={locked || cut}
                    className={`choice choice-${'abcd'[i]} ${state}`}
                    onClick={() => play('submit', { choice: i })}
                  >
                    <span className="letter">{q.correct === i ? '✓' : 'ABCD'[i]}</span>
                    {text}
                  </button>
                )
              })}
            </div>
            {game.phase === 'answer' &&
              game.options?.edges !== false &&
              (!game.scheduled || (featured && remaining.length > 2)) && (
                <div className="edges">
                  {(game.scheduled ? ONE_VS_X_EDGES : SOLO_EDGES).map((e) => (
                    <button
                      key={e.id}
                      title={e.description}
                      className={'edge ' + (self.armed && e.id === 'double' ? 'armed' : '')}
                      disabled={locked || self.used.includes(e.id)}
                      onClick={() => play('submit', { edge: e.id })}
                    >
                      {e.id === 'corner' ? (
                        <CornerCutterIcon />
                      ) : e.id === 'double' ? (
                        <DoubleDipIcon />
                      ) : e.id === 'swap' ? (
                        <SwapIcon />
                      ) : e.id === 'quick-draw' ? (
                        'ϟ'
                      ) : (
                        '●●●'
                      )}
                      <span>{e.name}</span>
                      <small>
                        {self.used.includes(e.id)
                          ? self.armed && e.id === 'double'
                            ? 'Armed'
                            : 'Used'
                          : {
                              corner: 'Remove 2 wrong',
                              double: 'Second try',
                              swap: 'Replace question',
                              'quick-draw': 'First answer',
                              'crowd-call': 'Most votes',
                            }[e.id]}
                      </small>
                    </button>
                  ))}
                </div>
              )}
            <p>
              {q.correct != null
                ? 'Correct · ' + q.choices[q.correct] + ' · +' + self.earned + ' pts'
                : self.copy
                  ? 'Copy locked · resolves at deadline'
                  : self.choice != null
                    ? 'Answer locked'
                    : self.miss != null
                      ? 'Try again'
                      : null}
            </p>
          </>
        )}
        <h3>Standings · {game.players.length}</h3>
        {game.players.map((p) => (
          <div className="score-row" key={p.id}>
            <span>
              {p.name}
              {p.id === me.id ? ' (you)' : ''}
              {p.out ? ' · Out R' + p.out : ''}
            </span>
            <span>
              {p.points}
              {p.delta != null ? ' · ' + (p.delta >= 0 ? '+' : '') + p.delta + ' Elo' : ''}
            </span>
          </div>
        ))}
      </section>
    )
  }
  return (
    <section className="hero online lobby">
      <h1>
        {me.name} · {me.overall} OVERALL
      </h1>
      <p className="identity">
        {rankForElo(me.overall).name} · Solo {me.soloElo} · Ranked {me.elo} · Show {me.showElo}
      </p>
      <div className="match-tools">
        {notice}
        <button className="primary-btn" disabled={busy} onClick={() => play('ranked')}>
          RANKED DUEL
        </button>
        <p>Play 12 questions against a matched opponent. Each question lasts 25 seconds. All three solo Edges are available.</p>
        <details>
          <summary>Custom group match · Unranked</summary>
          <label>
            Topic{' '}
            <select
              value={options.category}
              onChange={(e) => configure({ ...options, category: e.target.value })}
            >
              <option value="">All topics</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.count})
                </option>
              ))}
            </select>
          </label>
          {(['rounds', 'seconds', 'low', 'high'] as const).map((k) => (
            <label key={k}>
              {{ rounds: 'Questions', seconds: 'Seconds', low: 'Minimum tier', high: 'Maximum tier' }[k]}
              <select
                value={options[k]}
                onChange={(e) => configure({ ...options, [k]: Number(e.target.value) })}
              >
                {(k === 'rounds'
                  ? [5, 10, 12, 20]
                  : k === 'seconds'
                    ? [10, 15, 25, 40]
                    : Array.from({ length: 12 }, (_, i) => i + 1)
                ).map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
          ))}
          <label>
            Enable Edges
            <input
              type="checkbox"
              checked={options.edges}
              onChange={() => configure({ ...options, edges: !options.edges })}
            />
          </label>
          <label>
            List publicly
            <input
              type="checkbox"
              checked={options.listed}
              onChange={() => configure({ ...options, listed: !options.listed })}
            />
          </label>
          <button className="secondary-btn" disabled={busy} onClick={() => play('create', { options })}>
            HOST GROUP MATCH
          </button>
        </details>
        <details>
          <summary>Public rooms ({user.rooms.length})</summary>
          {!user.rooms.length && <p>No public rooms are open.</p>}
          <button className="secondary-btn" disabled={busy} onClick={() => void act(() => login())}>
            REFRESH PUBLIC ROOMS
          </button>
          {user.rooms.map((r) => (
            <button
              key={r.code}
              className="secondary-btn"
              disabled={busy}
              onClick={() => play('join', { code: r.code })}
            >
              {r.host} · {r.count} playing
            </button>
          ))}
        </details>
        <label htmlFor="room-code">Room code</label>
        <div className="room-entry">
          <input
            className="name-input"
            id="room-code"
            placeholder="Room code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
          <button className="secondary-btn" disabled={busy || !code.trim()} onClick={() => play('join')}>
            JOIN
          </button>
        </div>
        <h3>1 vs 99 · {new Date(user.next).toLocaleString()}</h3>
        <p>Queue opens 15 minutes before showtime. 10–100 players.</p>
        {now >= user.next ? (
          <button className="secondary-btn" onClick={() => void act(() => login())}>
            NEXT SHOW
          </button>
        ) : (
          <button
            className="secondary-btn"
            disabled={busy || now < user.next - 900000}
            onClick={() => play('queue', { slot: user.next })}
          >
            JOIN SCHEDULED SHOW
          </button>
        )}
        <details>
          <summary>Show rules and Edges</summary>
          <p>
            One random entrant faces the crowd. A miss promotes the highest ranked survivor from the crowd.
            Each round cuts the bottom {user.cut}% of the remaining crowd. The last two play sudden death
            without Edges.
          </p>
          {ONE_VS_X_EDGES.map((e) => (
            <p key={e.id}>
              <strong>{e.name}</strong> · {e.description}
            </p>
          ))}
        </details>
      </div>
      <div className="board">
        <h3>Overall leaderboard</h3>
        {!user.board.length && <p>Complete the first match to appear here.</p>}
        {user.board.map((p, i) => (
          <div key={p.id} className="score-row">
            <span>
              {i + 1}. {p.name}
            </span>
            <strong>{p.overall}</strong>
          </div>
        ))}
        <details open={showKey} onToggle={(e) => reveal(e.currentTarget.open)}>
          <summary>Guest key &amp; solo backups</summary>
          <p>Clearing browser data removes your local identity. Keep your key to play on another device.</p>
          <label htmlFor="restore-key">Existing account key</label>
          <input
            className="name-input"
            type="password"
            id="restore-key"
            placeholder="Existing account key"
            value={key}
            onChange={(e) => setKey(e.target.value)}
          />
          <button
            className="secondary-btn"
            disabled={busy || !key.trim()}
            onClick={() => {
              if (confirm('Switch guests? Save your current key first.')) void act(() => login(key.trim()))
            }}
          >
            USE EXISTING KEY
          </button>
          <p>
            Save this private key in a password manager. Anyone with it can access your account. There is no
            email recovery.
          </p>
          <code>{showKey && localStorage.getItem(KEY)}</code>
          <button
            className="secondary-btn"
            disabled={busy}
            onClick={() =>
              void act(async () => {
                if (
                  user.revision &&
                  !confirm('Replace the current cloud backup with this device’s solo progress?')
                )
                  return
                const r = await request<{ revision: number }>('backup', {
                  profile: loadProfile(),
                  revision: user.revision,
                })
                setUser({ ...user, revision: r.revision })
                tell('Backup saved.')
              })
            }
          >
            BACK UP SOLO PROGRESS
          </button>
          <button
            className="secondary-btn"
            disabled={busy || !user.revision}
            onClick={() =>
              void act(async () => {
                if (!confirm('Replace solo progress on this device with the cloud backup?')) return
                const r = await request<{ profile: ReturnType<typeof loadProfile> }>('restore')
                saveProfile(r.profile)
                location.reload()
              })
            }
          >
            RESTORE BACKUP
          </button>
          <button
            className="ghost-btn"
            onClick={() => {
              if (
                !confirm(
                  'Save your private key before leaving. Without it you cannot restore this guest identity. Continue?',
                )
              )
                return
              localStorage.removeItem(KEY)
              localStorage.removeItem(LAST)
              setUser(undefined)
            }}
          >
            SIGN OUT
          </button>
        </details>
      </div>
    </section>
  )
}
