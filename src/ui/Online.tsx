import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { loadProfile, saveProfile } from '../lib/storage'
import { SOLO_EDGES, ONE_VS_X_EDGES } from '../lib/edges'
import { rankForElo } from '../lib/ranks'
import { CavernScene } from './CavernScene'
import { CornerCutterIcon, DoubleDipIcon, SwapIcon } from './pixel/EdgeIcons'

type Player = { id: string; name: string; elo: number; games: number; currentRoom: string | null }
type Account = { me: Player; board: Player[]; next: number; revision: number; key?: string }
type Match = {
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

const KEY = 'heck-arena-key'
const LAST = 'heck-arena-last'
async function request<T>(action: string, data: object = {}, key = localStorage.getItem(KEY)): Promise<T> {
  const response = await fetch('/api/arena', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(key ? { Authorization: 'Bearer ' + key } : {}) },
    body: JSON.stringify({ ...data, action }),
    signal: AbortSignal.timeout(8000),
  })
  if (!response.headers.get('content-type')?.includes('application/json'))
    throw Error('The live server is offline. Solo play is available.')
  const result = await response.json()
  if (!response.ok) throw Error(result.error || 'Try again')
  return result
}

export function Online() {
  const [user, setUser] = useState<Account>()
  const [game, setGame] = useState<Match>()
  const [name, setName] = useState(() => loadProfile().displayName)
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
  async function login(create = false, credential = localStorage.getItem(KEY)) {
    const account = await request<Account>(create ? 'register' : 'account', { name }, credential)
    const nextKey = account.key || credential
    if (nextKey !== localStorage.getItem(KEY)) localStorage.removeItem(LAST)
    if (nextKey) localStorage.setItem(KEY, nextKey)
    setUser(account)
    setKey('')
    reveal(create)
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
    if (localStorage.getItem(KEY)) void act(() => login())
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
        <p>Choose a public name for ranked play. Solo progress stays on this device until you back it up.</p>
        <input
          className="name-input"
          aria-label="Arena name"
          placeholder="Arena name"
          maxLength={20}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
        <button disabled={busy} className="primary-btn" onClick={() => void act(() => login(true))}>
          CREATE ACCOUNT
        </button>
        <input
          className="name-input"
          type="password"
          autoComplete="off"
          aria-label="Account key"
          placeholder="Existing account key"
          value={key}
          onChange={(e) => setKey(e.target.value)}
        />
        <button
          disabled={busy}
          className="secondary-btn"
          onClick={() => void act(() => login(false, key.trim()))}
        >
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
        <h1>{game.scheduled ? '1 VS 99 LIVE' : 'ROOM ' + game.code}</h1>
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
                ? 'Starts ' + new Date(game.scheduled).toLocaleString() + ' with 100 entrants.'
                : 'Share the room code. Everyone gets 12 questions and 25 seconds each. Highest total wins.'}
            </p>
            {game.host && !game.scheduled && (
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
        {game.phase === 'cancelled' && <p>Lobby closed without a match. No rating change.</p>}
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
            {game.phase === 'answer' && (!game.scheduled || featured) && (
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
    <section className="hero online">
      <h1>
        {me.name} · {me.elo} ELO
      </h1>
      <p>
        {rankForElo(me.elo).name} · {me.games} ranked matches
      </p>
      {notice}
      <p>
        Group Head-to-Head · Same 12 questions. Highest score wins. Use each solo Edge once. A swap keeps the
        shared clock running.
      </p>
      <button className="primary-btn" disabled={busy} onClick={() => play('create')}>
        HOST GROUP MATCH
      </button>
      <div className="room-entry">
        <input
          className="name-input"
          aria-label="Room code"
          placeholder="Room code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
        />
        <button className="secondary-btn" disabled={busy || !code.trim()} onClick={() => play('join')}>
          JOIN
        </button>
      </div>
      <h3>1 vs 99 · {new Date(user.next).toLocaleString()}</h3>
      <p>Queue opens 15 minutes before showtime. All 100 seats must fill.</p>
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
          One random entrant faces 99 opponents. A miss promotes the highest ranked survivor from the crowd.
          Each round cuts the bottom 15% of the remaining crowd. Last player standing wins.
        </p>
        {ONE_VS_X_EDGES.map((e) => (
          <p key={e.id}>
            <strong>{e.name}</strong> · {e.description}
          </p>
        ))}
      </details>
      <h3>Ranked leaderboard</h3>
      {!user.board.length && <p>Complete the first match to appear here.</p>}
      {user.board.map((p, i) => (
        <div key={p.id} className="score-row">
          <span>
            {i + 1}. {p.name}
          </span>
          <strong>{p.elo}</strong>
        </div>
      ))}
      <details open={showKey} onToggle={(e) => reveal(e.currentTarget.open)}>
        <summary>Account key &amp; solo backups</summary>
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
            localStorage.removeItem(KEY)
            localStorage.removeItem(LAST)
            setUser(undefined)
          }}
        >
          SIGN OUT
        </button>
      </details>
    </section>
  )
}
