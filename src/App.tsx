import { DailyReview } from './ui/DailyReview'
import { Book, Crest, Wardrobe } from './ui/Regalia'
import { Online } from './ui/Online'
import { Gates } from './ui/Gates'
import { Descent } from './ui/Descent'
import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react'
import { playSound, unlockAudio } from './lib/audio'
import { setBgmLevel, setBgmMuted, startBgm } from './lib/bgm'
import { BADGES, badgeById } from './lib/badges'
import { childCategories, getCategory } from './lib/catalog'
import { guest, request } from './lib/api'
import { SOLO_EDGES } from './lib/edges'
import { descentLevel } from './lib/heck'
import { formatStandingMove, standingForElo } from './lib/standing'
import './arcade.css'
import { commitFinishedRun } from './lib/progress'
import { formatCountdown, msUntilUtcMidnight, utcDateKey } from './lib/rng'
import { accuracyPercent, ladderPercentile, nextRank, rankForElo } from './lib/scoring'
import { formatPoints, formatResponseTime, maxPointsForTier } from './lib/score'
import { buildShareText, copyText, correctCount } from './lib/share'
import { loadProfile, saveProfile } from './lib/storage'
import type { BadgeId, Profile, RunState } from './lib/types'
import { CavernScene, type ImpMood } from './ui/CavernScene'
import { CornerCutterIcon, DoubleDipIcon, SwapIcon } from './ui/pixel/EdgeIcons'

type View = 'home' | 'categories' | 'arena' | 'profile' | 'play' | 'summary'

const LETTERS = ['A', 'B', 'C', 'D']

const tabs = ['home', 'categories', 'arena', 'profile'] as const
function currentTab(): View {
  return tabs.find((id) => location.hash === '#' + id) ?? 'home'
}

export default function App() {
  const [profile, setProfile] = useState<Profile>(() => loadProfile())
  const [view, setView] = useState<View>(() => (loadProfile().activeRun?.session ? 'play' : currentTab()))
  const [run, setRun] = useState<RunState | null>(() =>
    loadProfile().activeRun?.session ? loadProfile().activeRun : null,
  )
  const pending = useRef(false)
  const [issue, setIssue] = useState('')
  const [toasts, setToasts] = useState<BadgeId[]>([])
  const [copied, setCopied] = useState(false)
  const [now, setNow] = useState(() => Date.now())
  const [categoryFocus, setCategoryFocus] = useState<string | null>(null)

  const committed = useRef(false)
  const [waiting, setWaiting] = useState(false)
  const content = useRef<HTMLElement>(null)
  const navigate = (id: View) => {
    if (pending.current) return
    setIssue('')
    setCategoryFocus(null)
    setView(id)
    if (location.hash !== '#' + id) history.pushState(null, '', '#' + id)
  }
  useEffect(() => {
    const back = () => {
      if (view === 'play' || pending.current) return
      setCategoryFocus(null)
      setView(currentTab())
    }
    window.addEventListener('popstate', back)
    return () => window.removeEventListener('popstate', back)
  }, [view])
  useEffect(() => {
    document.title =
      view === 'home' ? 'Hotter Than Heck' : view[0].toUpperCase() + view.slice(1) + ' | Hotter Than Heck'
    window.scrollTo(0, 0)
    content.current?.focus({ preventScroll: true })
  }, [view, categoryFocus])

  const dateKey = utcDateKey(new Date(now))
  const dailyDone = Boolean(profile.dailyResults[dateKey])
  const rank = rankForElo(profile.stats.elo)
  const upcoming = nextRank(profile.stats.elo)
  const standing = standingForElo(profile.stats.elo)
  const [runEloBefore, setRunEloBefore] = useState(() => loadProfile().stats.elo)

  useEffect(() => {
    saveProfile({ ...profile, activeRun: run && run.phase !== 'ended' ? run : null })
  }, [profile, run])

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(id)
  }, [])

  async function send(move: string, values: object = {}) {
    if (pending.current) return
    pending.current = true
    setWaiting(true)
    setIssue('')
    try {
      const key = await guest()
      const updated = await request<RunState>(
        'solo',
        {
          move,
          session: run?.session,
          index: run?.index,
          question: run?.questions[run.index]?.id,
          ...values,
        },
        key,
      )
      if (move === 'start') {
        committed.current = false
        setRunEloBefore(profile.stats.elo)
        setView('play')
      }
      if (move === 'choice') {
        playSound('lock', profile.muted)
        setRun((current) =>
          current
            ? { ...current, phase: 'locked', selectedIndex: Number((values as { choice: number }).choice) }
            : current,
        )
        await new Promise((resolve) => setTimeout(resolve, 450))
      }
      if (updated.phase === 'ended') settleRun(updated)
      else
        setRun({
          ...updated,
          questionStartedAt: Date.now() - updated.questionDurationMs + updated.remainingMs,
        })
    } catch (e) {
      setIssue(e instanceof Error ? e.message : 'Connection lost')
    } finally {
      pending.current = false
      setWaiting(false)
    }
  }

  const countdown = useEffectEvent(() => {
    if (!run || pending.current || issue || run.phase !== 'answering') return
    const ms = Math.max(0, run.questionStartedAt + run.questionDurationMs - Date.now())
    if (!ms) void send('sync')
    else setRun({ ...run, remainingMs: ms })
  })
  useEffect(() => {
    if (run?.phase !== 'answering') return
    const timer = setInterval(countdown, 100)
    return () => clearInterval(timer)
  }, [run?.phase])

  useEffect(() => {
    if (!run || run.phase !== 'reveal') return
    if (run.lastOutcome === 'correct') {
      playSound(run.endedReason === 'complete' && run.mode !== 'endless' ? 'win' : 'correct', profile.muted)
    }
    if (run.lastOutcome === 'wrong' || run.lastOutcome === 'timeout') playSound('wrong', profile.muted)
  }, [run, profile.muted])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!run || view !== 'play') return
      const key = event.key.toLowerCase()
      if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return
      if (key === 'enter' && event.target instanceof HTMLButtonElement) return
      const map: Record<string, number> = { a: 0, b: 1, c: 2, d: 3, '1': 0, '2': 1, '3': 2, '4': 3 }
      if (key in map) {
        event.preventDefault()
        handleChoice(map[key])
      }
      if (key === 'enter' && run.phase === 'reveal') {
        event.preventDefault()
        handleContinue()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  function persistProfile(next: Profile) {
    setProfile(next)
  }

  function startDaily() {
    void unlockAudio()
    if (dailyDone) {
      setRun(null)
      setView('summary')
      return
    }
    void send('start', { mode: 'daily' })
  }
  function startEndless() {
    void unlockAudio()
    void send('start', { mode: 'endless' })
  }
  function startCategory(categoryId: string) {
    void unlockAudio()
    if (profile.categoryResults[dateKey]?.[categoryId]) return
    void send('start', { mode: 'category', categoryId })
  }
  function handleChoice(choice: number) {
    if (run?.phase !== 'answering') return
    playSound('select', profile.muted)
    void send('choice', { choice })
  }

  function settleRun(ended: RunState) {
    if (committed.current) {
      setRun(ended)
      setView('summary')
      return
    }
    committed.current = true
    const result = commitFinishedRun(profile, ended)
    setProfile(result.profile)
    setRun(ended)
    if (result.newBadges.length > 0) {
      setToasts(result.newBadges)
      window.setTimeout(() => setToasts([]), 4200)
    }
    setView('summary')
  }

  function handleContinue() {
    if (!run || run.phase !== 'reveal') return
    playSound('clank', profile.muted)
    void send('next')
  }

  function quitRun() {
    if (!run || pending.current) return
    setIssue('')
    if (run.answers.length === 0 && run.phase === 'answering') {
      setRun(null)
      setView('home')
      return
    }
    settleRun({
      ...run,
      phase: 'ended',
      endedReason: run.endedReason ?? 'wrong',
    })
  }

  const summaryShare = useMemo(() => {
    if (run && run.phase === 'ended') {
      return buildShareText({
        mode: run.mode,
        dateKey: run.dateKey,
        title: run.title,
        rungReached: run.rungReached,
        total: run.questions.length,
        score: run.score,
        answers: run.answers,
      })
    }
    return profile.dailyResults[dateKey]?.shareText ?? ''
  }, [run, profile.dailyResults, dateKey])

  async function handleCopy() {
    const ok = await copyText(summaryShare)
    setCopied(ok)
    window.setTimeout(() => setCopied(false), 1800)
  }

  const playing = view === 'play' && run && run.phase !== 'ended'
  const sceneLevel =
    playing && run ? descentLevel(run.mode, run.index, run.questions.length) : view === 'summary' ? 12 : 1

  useEffect(() => {
    setBgmLevel(sceneLevel)
  }, [sceneLevel])

  useEffect(() => {
    void setBgmMuted(profile.bgmMuted)
  }, [profile.bgmMuted])

  useEffect(() => {
    const arm = () => {
      void unlockAudio()
      if (!profile.bgmMuted) startBgm()
    }
    window.addEventListener('pointerdown', arm, { once: true })
    window.addEventListener('keydown', arm, { once: true })
    return () => {
      window.removeEventListener('pointerdown', arm)
      window.removeEventListener('keydown', arm)
    }
  }, [profile.bgmMuted])

  return (
    <div className="app-shell" data-skin={profile.skin}>
      <main
        ref={content}
        tabIndex={-1}
        data-view={view}
        className={`app-content ${playing ? 'playing' : ''}`}
      >
        {issue && (
          <div role="alert" className="issue">
            {issue}
            <button className="ghost-btn" onClick={() => (playing ? void send('sync') : setIssue(''))}>
              {playing ? 'Retry' : 'Dismiss'}
            </button>
          </div>
        )}
        {waiting && !playing && (
          <div className="loading" role="status">
            Opening the gates…
          </div>
        )}
        {!playing && (
          <header className={view === 'home' ? 'topbar gate-tools' : 'topbar'}>
            <div className="brand-logo">
              HOTTER <span>THAN</span> HECK
            </div>
            <div className="audio-toggles">
              <button
                className={`icon-btn ${profile.bgmMuted ? 'off' : ''}`}
                aria-label={profile.bgmMuted ? 'Unmute music' : 'Mute music'}
                onClick={() => persistProfile({ ...profile, bgmMuted: !profile.bgmMuted })}
              >
                Music <span>{profile.bgmMuted ? 'off' : 'on'}</span>
              </button>
              <button
                className={`icon-btn ${profile.muted ? 'off' : ''}`}
                aria-label={profile.muted ? 'Unmute sounds' : 'Mute sounds'}
                onClick={() => persistProfile({ ...profile, muted: !profile.muted })}
              >
                Sound <span>{profile.muted ? 'off' : 'on'}</span>
              </button>
            </div>
          </header>
        )}

        {view === 'home' && (
          <HomeView
            profile={profile}
            dailyDone={dailyDone}
            dateKey={dateKey}
            waiting={waiting}
            countdown={formatCountdown(msUntilUtcMidnight(new Date(now)))}
            rankName={rank.name}
            standingLabel={standing.label}
            onDaily={startDaily}
            onEndless={startEndless}
            onResume={() => setView('play')}
            hasActive={Boolean(run && run.phase !== 'ended')}
          />
        )}

        {view === 'categories' && (
          <CategoriesView
            profile={profile}
            dateKey={dateKey}
            focusId={categoryFocus}
            onFocus={setCategoryFocus}
            onPlay={startCategory}
          />
        )}

        {view === 'arena' && <Online />}

        {view === 'profile' && (
          <ProfileView
            profile={profile}
            rankName={rank.name}
            standingLabel={standing.label}
            nextRankName={upcoming?.name ?? null}
            nextRankElo={upcoming?.minElo ?? null}
            onSkin={(skin) => persistProfile({ ...profile, skin })}
            onName={(displayName) => persistProfile({ ...profile, displayName })}
          />
        )}

        {playing && run && (
          <GameView
            run={run}
            muted={profile.muted}
            bgmMuted={profile.bgmMuted}
            onMute={() => persistProfile({ ...profile, muted: !profile.muted })}
            onBgm={() => persistProfile({ ...profile, bgmMuted: !profile.bgmMuted })}
            onQuit={quitRun}
            onChoice={handleChoice}
            onContinue={handleContinue}
            onCorner={() => {
              playSound('slash', profile.muted)
              void send('corner')
            }}
            onDouble={() => {
              playSound('edge', profile.muted)
              void send('double')
            }}
            onSwap={() => {
              playSound('edge', profile.muted)
              void send('swap')
            }}
          />
        )}

        {view === 'summary' && (
          <SummaryView
            run={run}
            profile={profile}
            dateKey={dateKey}
            shareText={summaryShare}
            copied={copied}
            eloBefore={
              run?.mode === 'daily'
                ? (profile.dailyResults[dateKey]?.eloBefore ?? runEloBefore)
                : runEloBefore
            }
            eloAfter={
              run?.mode === 'daily'
                ? (profile.dailyResults[dateKey]?.eloAfter ?? profile.stats.elo)
                : profile.stats.elo
            }
            standingLabel={standing.label}
            rankName={rank.name}
            onCopy={handleCopy}
            onEndless={startEndless}
            onHome={() => {
              setRun(null)
              setView('home')
            }}
          />
        )}
      </main>

      {!playing && (
        <nav className="bottom-nav" aria-label="Primary">
          <div className="rail-identity">
            <Crest name={rank.name} />
            <b>{profile.displayName || 'Wandering imp'}</b>
            <span>
              {rank.name} · {profile.stats.elo} local Elo
            </span>
          </div>
          {[
            ['home', 'PLAY'],
            ['categories', 'TOPICS'],
            ['arena', 'ARENA'],
            ['profile', 'PROFILE'],
          ].map(([id, label]) => (
            <button
              key={id}
              className={`nav-btn ${view === id || (view === 'summary' && id === 'home') ? 'active' : ''}`}
              aria-current={view === id || (view === 'summary' && id === 'home') ? 'page' : undefined}
              onClick={() => navigate(id as View)}
            >
              <svg viewBox="0 0 16 14" fill="currentColor" aria-hidden="true" shapeRendering="crispEdges">
                <path
                  d={
                    id === 'home'
                      ? 'M1 1h3v2h8V1h3v12h-4V7H9V5H7v2H5v6H1z'
                      : id === 'categories'
                        ? 'M0 1h5v1h2v11H5v-1H0zM16 1h-5v1H9v11h2v-1h5z'
                        : id === 'arena'
                          ? 'M1 0h3l9 10 2-2v3l-3 3h-2l1-2L1 3zM15 0h-3L9 4l2 2 4-3zM5 7l-2 3-2-2v3l3 3h2l-1-2 2-3z'
                          : 'M4 0h8v2h1v4h-2v2H5V6H3V2h1zM3 9h10v2h2v3H1v-3h2z'
                  }
                />
              </svg>
              {label}
            </button>
          ))}
        </nav>
      )}

      <div className="toast-stack" role="status">
        {toasts.map((id) => {
          const badge = badgeById(id)
          return (
            <div className="toast" key={id}>
              <strong>{badge.name}</strong>
              <div className="muted">{badge.description}</div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function HomeView(props: {
  profile: Profile
  dailyDone: boolean
  dateKey: string
  waiting: boolean
  countdown: string
  rankName: string
  standingLabel: string
  onDaily: () => void
  onEndless: () => void
  onResume: () => void
  hasActive: boolean
}) {
  const result = props.profile.dailyResults[props.dateKey]
  const stats = props.profile.stats
  return (
    <div className="landing">
      <Gates />
      <section className="daily">
        <div className="daily-copy">
          <span className="eyebrow">{props.dateKey} UTC</span>
          <h1>Daily Descent</h1>
          <p>
            {result
              ? `${correctCount(result.answers)}/12 correct · ${result.score.toLocaleString()} points`
              : '12 bosses. 25 seconds per question.'}
          </p>
        </div>
        <div className="hero-actions">
          <button
            disabled={props.waiting}
            className="primary-btn"
            onClick={props.hasActive ? props.onResume : props.onDaily}
          >
            {props.hasActive ? 'RESUME RUN' : props.dailyDone ? 'VIEW RESULTS' : 'PLAY DAILY DESCENT'}
          </button>
          <span className="reset">Resets in {props.countdown}</span>
        </div>
      </section>
      <div className="run-record">
        <span>
          Streak{' '}
          <b>
            {stats.dailyStreak} {stats.dailyStreak === 1 ? 'day' : 'days'}
          </b>
        </span>
        <span>
          Accuracy{' '}
          <b>{stats.totalAnswered ? accuracyPercent(stats.totalCorrect, stats.totalAnswered) + '%' : '—'}</b>
        </span>
        <span>
          Career XP <b>{stats.xp.toLocaleString()}</b>
        </span>
      </div>
      <div className="home-extra">
        <button className="endless-link" disabled={props.waiting} onClick={props.onEndless}>
          <span aria-hidden="true">∞</span> Sudden Death Endless
        </button>
        <details>
          <summary>How to play</summary>
          <p>
            Choose one of four answers. The faster you answer correctly, the more points you earn. Daily
            Descent gets harder each round. A miss scores zero, but you keep playing.
          </p>
          <p>Use each Edge once per run.</p>
          {SOLO_EDGES.map((e) => (
            <p key={e.id}>
              <strong>{e.name}</strong> — {e.description}
            </p>
          ))}
          <p>
            In Sudden Death Endless, a wrong answer or timeout without a second chance ends the run. Use A–D
            or 1–4 to answer and Enter to continue.
          </p>
        </details>
      </div>
    </div>
  )
}

function impMood(run: RunState, descending: boolean): ImpMood {
  if (descending) return 'descend'
  if (run.phase === 'reveal' && run.lastOutcome === 'correct') return 'happy'
  if (run.phase === 'reveal' && (run.lastOutcome === 'wrong' || run.lastOutcome === 'timeout'))
    return 'singed'
  if (run.phase === 'answering' && run.remainingMs <= 6000) return 'tense'
  return 'idle'
}

function GameView(props: {
  run: RunState
  muted: boolean
  bgmMuted: boolean
  onMute: () => void
  onBgm: () => void
  onQuit: () => void
  onChoice: (index: number) => void
  onContinue: () => void
  onCorner: () => void
  onDouble: () => void
  onSwap: () => void
}) {
  const question = props.run.questions[props.run.index]
  const total = props.run.questions.length
  const level = descentLevel(props.run.mode, props.run.index, total)
  const [descending, setDescending] = useState(false)
  const lastIndex = useRef(props.run.index)

  useEffect(() => {
    if (props.run.index === lastIndex.current) return
    lastIndex.current = props.run.index
    setDescending(true)
    const id = window.setTimeout(() => setDescending(false), 540)
    return () => window.clearTimeout(id)
  }, [props.run.index])

  return (
    <div className="solo-stage">
      <div className="play-top">
        <button className="ghost-btn" onClick={props.onQuit}>
          LEAVE
        </button>
        <div className="audio-toggles">
          <button
            className={`icon-btn ${props.bgmMuted ? 'off' : ''}`}
            onClick={props.onBgm}
            aria-label={props.bgmMuted ? 'Unmute music' : 'Mute music'}
          >
            Music <span>{props.bgmMuted ? 'off' : 'on'}</span>
          </button>
          <button
            className={`icon-btn ${props.muted ? 'off' : ''}`}
            onClick={props.onMute}
            aria-label={props.muted ? 'Unmute sound' : 'Mute sound'}
          >
            Sound <span>{props.muted ? 'off' : 'on'}</span>
          </button>
        </div>
        <div className="brand-logo">
          HOTTER <span>THAN</span> HECK
        </div>
      </div>
      <div className="scene-side">
        <CavernScene
          level={level}
          mood={impMood(props.run, descending)}
          showHud
          score={props.run.score}
          maxPoints={maxPointsForTier(question.difficulty)}
        />
        <Descent run={props.run} />
      </div>
      <div className="answer-side">
        <section className="question-card" key={question.id} aria-live="polite">
          <div className="kicker">
            <span className="pill">
              Q {props.run.index + 1}
              {props.run.mode !== 'endless' && `/${total}`}
            </span>
            <span>{question.categoryPath.join(' · ')}</span>
          </div>
          <h2>{question.prompt}</h2>
        </section>
        <div
          className={`choice-grid ${props.run.cornerCutActive ? 'corner-cut' : ''}`}
          data-cut={props.run.cornerCutActive ? props.run.eliminated.join('-') : undefined}
        >
          {question.choices.map((choice, index) => {
            const eliminated = props.run.eliminated.includes(index)
            const missed = props.run.firstMissIndex === index
            const selected = props.run.selectedIndex === index
            const reveal = props.run.phase === 'reveal'
            const isCorrect = index === question.correctIndex
            const className = [
              'choice',
              `choice-${LETTERS[index].toLowerCase()}`,
              selected ? 'selected' : '',
              props.run.phase === 'locked' && selected ? 'locked' : '',
              reveal && isCorrect ? 'correct' : '',
              reveal && selected && !isCorrect ? 'wrong' : '',
              missed ? 'missed' : '',
              eliminated ? 'eliminated' : '',
              eliminated && props.run.cornerCutActive ? 'cut' : '',
            ].join(' ')
            return (
              <button
                key={`${question.id}-${index}`}
                className={className}
                disabled={eliminated || missed || props.run.phase !== 'answering'}
                onClick={() => props.onChoice(index)}
                aria-label={`${LETTERS[index]}. ${choice}${reveal && isCorrect ? ', correct' : eliminated ? ', removed' : missed || (reveal && selected) ? ', incorrect' : ''}`}
              >
                <span className="letter">
                  {reveal && isCorrect
                    ? '✓'
                    : missed || eliminated || (reveal && selected)
                      ? '×'
                      : LETTERS[index]}
                </span>
                <span>{choice}</span>
              </button>
            )
          })}
        </div>
        {props.run.cornerCutActive && props.run.phase === 'answering' && (
          <p className="cut-note">Corner Cutter removed the opposite diagonal.</p>
        )}

        {props.run.lastOutcome === 'dip' && props.run.phase === 'answering' && (
          <div className="panel reveal-card">
            <strong>DOUBLE DIP SAVED YOU.</strong>
            <p className="muted">One guess left on this question.</p>
          </div>
        )}

        {props.run.phase === 'reveal' && (
          <div
            role="status"
            className={`panel reveal-card ${props.run.lastOutcome === 'correct' ? 'good' : 'bad'}`}
          >
            <strong>
              {props.run.lastOutcome === 'correct'
                ? 'CORRECT'
                : props.run.lastOutcome === 'timeout'
                  ? 'TIME EXPIRED'
                  : 'SINGED'}
            </strong>
            {props.run.lastBreakdown && (
              <div className="score-pop">
                <span>{formatResponseTime(props.run.lastBreakdown.responseMs)}</span>
                <strong>{formatPoints(props.run.lastBreakdown.points, true)}</strong>
              </div>
            )}
            {props.run.lastBreakdown?.correct && (
              <p className="muted">
                Base {props.run.lastBreakdown.base.toLocaleString()} + speed{' '}
                {props.run.lastBreakdown.speedBonus.toLocaleString()}
                {' · '}max {maxPointsForTier(question.difficulty).toLocaleString()}
              </p>
            )}
            <p className="muted">{question.explanation}</p>
            <div style={{ marginTop: 12 }}>
              <button className="primary-btn" onClick={props.onContinue}>
                {props.run.endedReason ? 'SEE RESULTS' : 'DEEPER!'}
              </button>
            </div>
          </div>
        )}

        <div className="edges" role="group" aria-label="Edges · one use each">
          <button
            className={`edge ${props.run.edgesUsed.corner ? 'used' : ''}`}
            disabled={props.run.phase !== 'answering' || props.run.edgesUsed.corner}
            onClick={props.onCorner}
            title={SOLO_EDGES[0].description}
          >
            <CornerCutterIcon />
            <span>{SOLO_EDGES[0].name}</span>
            <small>{props.run.edgesUsed.corner ? 'Used' : 'Remove 2 wrong'}</small>
          </button>
          <button
            className={`edge ${props.run.edgesUsed.double ? 'used' : ''} ${props.run.doubleDipArmed ? 'armed' : ''}`}
            disabled={props.run.phase !== 'answering' || props.run.edgesUsed.double}
            onClick={props.onDouble}
            title={SOLO_EDGES[1].description}
          >
            <DoubleDipIcon />
            <span>{SOLO_EDGES[1].name}</span>
            <small>
              {props.run.doubleDipArmed ? 'Armed' : props.run.edgesUsed.double ? 'Used' : 'Get a second try'}
            </small>
          </button>
          <button
            className={`edge ${props.run.edgesUsed.swap ? 'used' : ''}`}
            disabled={props.run.phase !== 'answering' || props.run.edgesUsed.swap}
            onClick={props.onSwap}
            title={SOLO_EDGES[2].description}
          >
            <SwapIcon />
            <span>{SOLO_EDGES[2].name}</span>
            <small>{props.run.edgesUsed.swap ? 'Used' : 'Replace question'}</small>
          </button>
        </div>
      </div>
    </div>
  )
}

function SummaryView(props: {
  run: RunState | null
  profile: Profile
  dateKey: string
  shareText: string
  copied: boolean
  eloBefore: number
  eloAfter: number
  standingLabel: string
  rankName: string
  onCopy: () => void
  onEndless: () => void
  onHome: () => void
}) {
  const daily = props.profile.dailyResults[props.dateKey]
  const answers = props.run?.answers ?? daily?.answers ?? []
  const correct =
    answers.length > 0 ? correctCount(answers) : (props.run?.rungReached ?? daily?.rungReached ?? 0)
  const total = props.run?.questions.length ?? 12
  const score = props.run?.score ?? daily?.score ?? 0
  const mode = props.run?.mode ?? 'daily'
  const percentile = mode === 'daily' ? ladderPercentile(correct, 12) : null

  return (
    <div className="results">
      <CavernScene
        level={mode === 'daily' ? 12 : Math.max(1, Math.min(12, answers.length || 1))}
        compact
        mood={correct === total ? 'happy' : 'idle'}
      />
      <div className="summary-card">
        <p className="muted">{props.run?.title ?? 'Daily Descent'}</p>
        <div className="summary-score">
          <span>Total points</span>
          <strong>{score.toLocaleString()}</strong>
        </div>
        <h1 style={{ margin: '8px 0 12px' }}>
          {correct}/{total} CORRECT
        </h1>
        <p className="muted">
          {percentile !== null
            ? `Estimated descent rarity ${percentile}th percentile`
            : mode === 'category'
              ? 'Category daily complete'
              : 'Sudden Death Endless complete'}
        </p>
        <div className="rank-banner" style={{ marginTop: 12 }}>
          <strong>{props.rankName}</strong>
          <span className="standing-line">
            Estimated position · {props.standingLabel} in a simulated field of 10,000
          </span>
          <p className="standing-note">{formatStandingMove(props.eloBefore, props.eloAfter)}</p>
        </div>
        <div className="stat-grid" style={{ margin: '16px 0' }}>
          <div className="stat-card">
            <span>Streak</span>
            <strong>{props.profile.stats.dailyStreak}</strong>
          </div>
          <div className="stat-card">
            <span>Best streak</span>
            <strong>{props.profile.stats.bestStreak}</strong>
          </div>
          <div className="stat-card rank-card">
            <span>Local rank</span>
            <Crest name={props.rankName} />
            <strong>{props.rankName}</strong>
          </div>
          <div className="stat-card">
            <span>Career XP</span>
            <strong>{props.profile.stats.xp}</strong>
          </div>
        </div>
        <div className="share-box">{props.shareText}</div>
        {mode === 'daily' && <DailyReview answers={answers} report />}
        <div className="hero-actions" style={{ marginTop: 14 }}>
          <button className="primary-btn" onClick={props.onCopy}>
            {props.copied ? 'COPIED' : 'COPY SHARE GRID'}
          </button>
          <button className="secondary-btn" onClick={props.onEndless}>
            SUDDEN DEATH ENDLESS
          </button>
        </div>
        <button className="ghost-btn" style={{ marginTop: 10 }} onClick={props.onHome}>
          BACK TO HECK
        </button>
      </div>
    </div>
  )
}

function CategoriesView(props: {
  profile: Profile
  dateKey: string
  focusId: string | null
  onFocus: (id: string | null) => void
  onPlay: (id: string) => void
}) {
  const roots = childCategories(null)
  const focus = props.focusId ? getCategory(props.focusId) : null
  const children = focus ? childCategories(focus.id) : []
  const visible = focus ? [focus, ...children] : roots

  return (
    <div className="archives">
      <div className="hero" style={{ marginBottom: 14 }}>
        <h1>THE FORBIDDEN ARCHIVES</h1>
        <p>Five daily questions per topic. Pick a book to see its chapters.</p>
        {focus && (
          <button className="ghost-btn" onClick={() => props.onFocus(focus.parentId)}>
            {focus.parentId ? 'BACK' : 'ALL CATEGORIES'}
          </button>
        )}
      </div>
      <div className="category-grid">
        {visible.map((category) => {
          const done = props.profile.categoryResults[props.dateKey]?.[category.id]
          const mastery = props.profile.mastery[category.id]
          const childMastery = childCategories(category.id).reduce(
            (acc, child) => {
              const item = props.profile.mastery[child.id]
              return {
                answered: acc.answered + (item?.answered ?? 0),
                correct: acc.correct + (item?.correct ?? 0),
              }
            },
            { answered: mastery?.answered ?? 0, correct: mastery?.correct ?? 0 },
          )
          const pct =
            childMastery.answered === 0 ? 0 : Math.round((childMastery.correct / childMastery.answered) * 100)
          const nested = childCategories(category.id)
          return (
            <div className="category-card" key={category.id}>
              <Book id={category.parentId ?? category.id} />
              <div className="spine">
                <h3>
                  {nested.length && focus?.id !== category.id ? (
                    <button onClick={() => props.onFocus(category.id)}>{category.name} ›</button>
                  ) : (
                    category.name
                  )}
                </h3>
                <span>
                  {category.count} questions{childMastery.answered ? ` · ${pct}% correct` : ''}
                </span>
              </div>
              <button
                disabled={!!done}
                aria-label={done ? `${category.name} completed today` : `Play ${category.name}`}
                className="secondary-btn"
                onClick={() => props.onPlay(category.id)}
              >
                {done ? `✓ ${done.correctCount}/${done.total}` : 'PLAY'}
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function ProfileView(props: {
  profile: Profile
  rankName: string
  standingLabel: string
  nextRankName: string | null
  nextRankElo: number | null
  onSkin: (id: string) => void
  onName: (name: string) => void
}) {
  return (
    <div className="profile-room">
      <details className="daily-review">
        <summary>Daily history</summary>
        {!Object.keys(props.profile.dailyResults).length && <p>Finish a Daily Descent to review it here.</p>}
        {Object.keys(props.profile.dailyResults)
          .sort()
          .reverse()
          .map((day) => (
            <DailyReview key={day} title={day + ' UTC'} answers={props.profile.dailyResults[day].answers} />
          ))}
      </details>
      <CavernScene level={2} compact />
      <div className="hero" style={{ marginBottom: 14 }}>
        <p className="muted">Imp card · Choose your colors</p>
        <Wardrobe profile={props.profile} choose={props.onSkin} />
        <label htmlFor="local-name">Local display name</label>
        <input
          className="name-input"
          id="local-name"
          maxLength={24}
          placeholder="Wandering imp"
          value={props.profile.displayName}
          onChange={(event) => props.onName(event.target.value)}
        />
      </div>
      <div className="stat-grid">
        <div className="stat-card">
          <span>Daily streak</span>
          <strong>{props.profile.stats.dailyStreak}</strong>
        </div>
        <div className="stat-card">
          <span>Best streak</span>
          <strong>{props.profile.stats.bestStreak}</strong>
        </div>
        <div className="stat-card">
          <span>Answered</span>
          <strong>{props.profile.stats.totalAnswered}</strong>
        </div>
        <div className="stat-card">
          <span>Accuracy</span>
          <strong>
            {accuracyPercent(props.profile.stats.totalCorrect, props.profile.stats.totalAnswered)}%
          </strong>
        </div>
        <div className="stat-card">
          <span>Deepest level</span>
          <strong>{props.profile.stats.highestRung}</strong>
        </div>
        <div className="stat-card">
          <span>Career XP</span>
          <strong>{props.profile.stats.xp}</strong>
        </div>
        <div className="stat-card rank-card">
          <span>Local rank</span>
          <Crest name={props.rankName} />
          <strong>{props.rankName}</strong>
        </div>
        <div className="stat-card">
          <span>Local Elo</span>
          <strong>{props.profile.stats.elo}</strong>
        </div>
      </div>
      <p className="standing-note">
        These stats belong to this device. Arena ratings are calculated separately on the server.
      </p>
      {props.nextRankName && props.nextRankElo !== null && (
        <p className="muted" style={{ margin: '12px 0' }}>
          {props.nextRankElo - props.profile.stats.elo} Elo to {props.nextRankName}
        </p>
      )}
      <h2 style={{ margin: '18px 0 10px', fontFamily: '"Press Start 2P", monospace', fontSize: 12 }}>
        TROPHY SHELF · {props.profile.badges.length}/{BADGES.length}
      </h2>
      <div className="badge-grid">
        {BADGES.map((badge) => {
          const unlocked = props.profile.badges.includes(badge.id)
          return (
            <div className={`badge ${unlocked ? '' : 'locked'}`} key={badge.id}>
              <div className="icon">{badge.icon}</div>
              <strong>
                {badge.name} · {unlocked ? 'Earned' : 'Locked'}
              </strong>
              <p className="muted">{badge.description}</p>
            </div>
          )
        })}
      </div>
    </div>
  )
}
