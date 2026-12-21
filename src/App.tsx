import { useEffect, useMemo, useRef, useState } from 'react'
import { playSound, unlockAudio } from './lib/audio'
import { BADGES, badgeById } from './lib/badges'
import { QUESTION_BANK, childCategories, getCategory, questionsForCategory } from './lib/bank'
import { ONE_VS_X_EDGES, SOLO_EDGES } from './lib/edges'
import { commitFinishedRun } from './lib/progress'
import { formatCountdown, msUntilUtcMidnight, utcDateKey } from './lib/rng'
import {
  accuracyPercent,
  ladderPercentile,
  nextRank,
  rankForXp,
} from './lib/scoring'
import { formatPoints, formatResponseTime, maxPointsForTier } from './lib/score'
import {
  buildCategoryDaily,
  buildDailyLadder,
  buildEndlessLadder,
  categorySwapReserve,
  dailySwapReserve,
} from './lib/select'
import { buildShareText, copyText, correctCount } from './lib/share'
import { loadProfile, saveProfile } from './lib/storage'
import type { BadgeId, Profile, RunState } from './lib/types'
import {
  advanceAfterReveal,
  createRun,
  currentQuestion,
  revealLocked,
  selectChoice,
  tickRun,
  applyCornerCutter,
  applyDouble,
  applySwap,
} from './game/engine'
import { LowPolyBackdrop } from './ui/LowPolyBackdrop'

type View = 'home' | 'categories' | 'arena' | 'profile' | 'play' | 'summary'

const LETTERS = ['A', 'B', 'C', 'D']

export default function App() {
  const [profile, setProfile] = useState<Profile>(() => loadProfile())
  const [view, setView] = useState<View>(() => (loadProfile().activeRun ? 'play' : 'home'))
  const [run, setRun] = useState<RunState | null>(() => loadProfile().activeRun)
  const [reserve, setReserve] = useState(() => {
    const active = loadProfile().activeRun
    if (!active) return []
    if (active.mode === 'daily') return dailySwapReserve(active.dateKey, active.questions)
    if (active.mode === 'category' && active.categoryId) {
      return categorySwapReserve(active.categoryId, active.dateKey, active.questions)
    }
    return QUESTION_BANK.questions.filter((question) => !active.questions.some((item) => item.id === question.id))
  })
  const [toasts, setToasts] = useState<BadgeId[]>([])
  const [copied, setCopied] = useState(false)
  const [now, setNow] = useState(() => Date.now())
  const [categoryFocus, setCategoryFocus] = useState<string | null>(null)
  const lockTimer = useRef<number | null>(null)
  const committed = useRef(false)

  const dateKey = utcDateKey(new Date(now))
  const dailyDone = Boolean(profile.dailyResults[dateKey])
  const rank = rankForXp(profile.stats.xp)
  const upcoming = nextRank(profile.stats.xp)

  useEffect(() => {
    saveProfile({ ...profile, activeRun: run && run.phase !== 'ended' ? run : null })
  }, [profile, run])

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(id)
  }, [])

  useEffect(() => {
    if (!run || run.phase !== 'answering') return
    const id = window.setInterval(() => {
      setRun((current) => (current ? tickRun(current) : current))
    }, 100)
    return () => window.clearInterval(id)
  }, [run?.phase, run?.index])

  useEffect(() => {
    if (!run || run.phase !== 'locked') return
    playSound('lock', profile.muted)
    lockTimer.current = window.setTimeout(() => {
      setRun((current) => (current ? revealLocked(current) : current))
    }, 650)
    return () => {
      if (lockTimer.current) window.clearTimeout(lockTimer.current)
    }
  }, [run, profile.muted])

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

  const intensity = run ? (run.index + (run.phase === 'reveal' ? 1 : 0)) / Math.max(1, run.questions.length) : dailyDone ? 0.4 : 0.15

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
    const questions = buildDailyLadder(dateKey)
    const created = createRun({
      mode: 'daily',
      title: "Today's Daily Ladder",
      dateKey,
      questions,
      reserve: dailySwapReserve(dateKey, questions),
    })
    committed.current = false
    setReserve(created.reserve)
    setRun(created.run)
    setView('play')
  }

  function startEndless() {
    void unlockAudio()
    const built = buildEndlessLadder()
    const created = createRun({
      mode: 'endless',
      title: 'Sudden Death Endless',
      dateKey,
      questions: built.questions,
      reserve: built.reserve,
    })
    committed.current = false
    setReserve(created.reserve)
    setRun(created.run)
    setView('play')
  }

  function startCategory(categoryId: string) {
    void unlockAudio()
    const existing = profile.categoryResults[dateKey]?.[categoryId]
    if (existing) {
      const parentId = getCategory(categoryId)?.parentId ?? categoryId
      setCategoryFocus(parentId)
      setView('categories')
      return
    }
    const category = getCategory(categoryId)
    const questions = buildCategoryDaily(categoryId, dateKey)
    if (questions.length === 0) return
    const created = createRun({
      mode: 'category',
      title: category?.name ?? 'Category Daily',
      dateKey,
      categoryId,
      questions,
      reserve: categorySwapReserve(categoryId, dateKey, questions),
    })
    committed.current = false
    setReserve(created.reserve)
    setRun(created.run)
    setView('play')
  }

  function handleChoice(index: number) {
    if (!run) return
    playSound('select', profile.muted)
    setRun(selectChoice(run, index))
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
    const next = advanceAfterReveal(run)
    if (next.phase === 'ended') settleRun(next)
    else setRun(next)
  }

  function quitRun() {
    if (!run) return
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

  return (
    <div className="app-shell">
      <LowPolyBackdrop intensity={intensity} />
      <div className={`app-content ${playing ? 'playing' : ''}`}>
        {!playing && (
          <header className="topbar">
            <div className="brand">
              <div className="brand-mark">99<span>%</span></div>
              <div className="brand-sub">Percent</div>
            </div>
            <button
              className="icon-btn"
              aria-label={profile.muted ? 'Unmute sounds' : 'Mute sounds'}
              onClick={() => persistProfile({ ...profile, muted: !profile.muted })}
            >
              {profile.muted ? '🔇' : '🔊'}
            </button>
          </header>
        )}

        {view === 'home' && (
          <HomeView
            profile={profile}
            dailyDone={dailyDone}
            dateKey={dateKey}
            countdown={formatCountdown(msUntilUtcMidnight(new Date(now)))}
            rankName={rank.name}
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

        {view === 'arena' && <ArenaView elo={profile.stats.elo} rankName={rank.name} />}

        {view === 'profile' && (
          <ProfileView
            profile={profile}
            rankName={rank.name}
            nextRankName={upcoming?.name ?? null}
            nextRankXp={upcoming?.minXp ?? null}
            onName={(displayName) => persistProfile({ ...profile, displayName })}
          />
        )}

        {playing && run && (
          <GameView
            run={run}
            muted={profile.muted}
            onMute={() => persistProfile({ ...profile, muted: !profile.muted })}
            onQuit={quitRun}
            onChoice={handleChoice}
            onContinue={handleContinue}
            onCorner={() => {
              playSound('edge', profile.muted)
              setRun(applyCornerCutter(run))
            }}
            onDouble={() => {
              playSound('edge', profile.muted)
              setRun(applyDouble(run))
            }}
            onSwap={() => {
              playSound('edge', profile.muted)
              const swapped = applySwap(run, reserve)
              setReserve(swapped.reserve)
              setRun(swapped.run)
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
            onCopy={handleCopy}
            onEndless={startEndless}
            onHome={() => {
              setRun(null)
              setView('home')
            }}
          />
        )}
      </div>

      {!playing && (
        <nav className="bottom-nav" aria-label="Primary">
          {[
            ['home', 'Play'],
            ['categories', 'Categories'],
            ['arena', 'Arena'],
            ['profile', 'You'],
          ].map(([id, label]) => (
            <button
              key={id}
              className={`nav-btn ${view === id || (view === 'summary' && id === 'home') ? 'active' : ''}`}
              onClick={() => setView(id as View)}
            >
              {label}
            </button>
          ))}
        </nav>
      )}

      <div className="toast-stack">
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
  countdown: string
  rankName: string
  onDaily: () => void
  onEndless: () => void
  onResume: () => void
  hasActive: boolean
}) {
  const result = props.profile.dailyResults[props.dateKey]
  return (
    <div className="hero">
      <p className="muted">Daily ladder · {props.dateKey} UTC</p>
      <h1>Climb today&apos;s 12. See how rare you are.</h1>
      <p>
        Same questions for everyone until midnight UTC. Play all 12 even after a miss. Edges once per run.
      </p>
      <div className="hero-actions">
        {props.hasActive ? (
          <button className="primary-btn" onClick={props.onResume}>Resume run</button>
        ) : (
          <button className="primary-btn" onClick={props.onDaily}>
            {props.dailyDone ? "View today's result" : "Play Today's Daily Ladder"}
          </button>
        )}
        <button className="secondary-btn" onClick={props.onEndless}>Sudden Death Endless</button>
      </div>
      {result && (
        <div className="panel">
          <strong>Today: {result.score.toLocaleString()} pts · {correctCount(result.answers)}/12 correct</strong>
          <p className="muted">Next ladder in {props.countdown}</p>
        </div>
      )}
      {!result && <p className="muted">Resets in {props.countdown}</p>}
      <div className="stat-grid">
        <div className="stat-card"><span>Streak</span><strong>{props.profile.stats.dailyStreak}</strong></div>
        <div className="stat-card"><span>Best correct</span><strong>{props.profile.stats.highestRung}</strong></div>
        <div className="stat-card"><span>Rank</span><strong>{props.rankName}</strong></div>
        <div className="stat-card"><span>Accuracy</span><strong>{accuracyPercent(props.profile.stats.totalCorrect, props.profile.stats.totalAnswered)}%</strong></div>
      </div>
    </div>
  )
}

function GameView(props: {
  run: RunState
  muted: boolean
  onMute: () => void
  onQuit: () => void
  onChoice: (index: number) => void
  onContinue: () => void
  onCorner: () => void
  onDouble: () => void
  onSwap: () => void
}) {
  const corner = SOLO_EDGES.find((edge) => edge.id === 'corner')!
  const double = SOLO_EDGES.find((edge) => edge.id === 'double')!
  const swap = SOLO_EDGES.find((edge) => edge.id === 'swap')!
  const question = currentQuestion(props.run)
  const total = props.run.questions.length
  const seconds = Math.ceil(props.run.remainingMs / 1000)
  const width = `${(props.run.remainingMs / props.run.questionDurationMs) * 100}%`

  return (
    <div>
      <div className="game-header">
        <button className="ghost-btn" onClick={props.onQuit}>Leave</button>
        <div className="hud-center">
          <strong>{props.run.title}</strong>
          <div className="muted">Rung {props.run.index + 1}/{total} · {seconds}s</div>
          <div className="hud-stake">Max {maxPointsForTier(question.difficulty).toLocaleString()} pts</div>
        </div>
        <div className="hud-score" aria-live="polite">
          <span>Score</span>
          <strong>{props.run.score.toLocaleString()}</strong>
        </div>
        <button className="icon-btn" onClick={props.onMute} aria-label="Toggle sound">{props.muted ? '🔇' : '🔊'}</button>
      </div>
      <div className="timer-wrap">
        <div className={`timer-bar ${seconds <= 8 ? 'warn' : ''}`} style={{ width }} />
      </div>
      <div className="game-layout">
        <div className="ladder" aria-label="Ladder progress">
          {props.run.questions.map((item, index) => {
            const answer = props.run.answers[index]
            const state = answer ? (answer.correct ? 'done' : 'fail') : index === props.run.index ? 'current' : ''
            return <div key={`${item.id}-${index}`} className={`rung ${state}`} title={`Rung ${index + 1}`} />
          })}
        </div>
        <div>
          <section className="panel question-card">
            <div className="kicker">
              <span className="pill">Tier {question.difficulty}</span>
              <span className="pill worth-pill">Worth {maxPointsForTier(question.difficulty).toLocaleString()}</span>
              <span className="pill">{question.categoryPath.join(' · ')}</span>
              <span className="pill">{props.run.score.toLocaleString()} pts</span>
            </div>
            <h2>{question.prompt}</h2>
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
                    aria-label={`${LETTERS[index]}. ${choice}`}
                  >
                    <span className="letter">{LETTERS[index]}</span>
                    <span>{choice}</span>
                  </button>
                )
              })}
            </div>
            {props.run.cornerCutActive && props.run.phase === 'answering' && (
              <p className="cut-note">Corner Cutter removed the opposite diagonal.</p>
            )}
          </section>

          {props.run.lastOutcome === 'dip' && props.run.phase === 'answering' && (
            <div className="panel reveal-card">
              <strong>Double Dip saved you.</strong>
              <p className="muted">One guess left on this question.</p>
            </div>
          )}

          {props.run.phase === 'reveal' && (
            <div className={`panel reveal-card ${props.run.lastOutcome === 'correct' ? 'good' : 'bad'}`}>
              <strong>
                {props.run.lastOutcome === 'correct' ? 'Correct' : props.run.lastOutcome === 'timeout' ? 'Time expired' : 'Not this time'}
              </strong>
              {props.run.lastBreakdown && (
                <div className="score-pop">
                  <span>{formatResponseTime(props.run.lastBreakdown.responseMs)}</span>
                  <strong>{formatPoints(props.run.lastBreakdown.points, true)}</strong>
                </div>
              )}
              {props.run.lastBreakdown?.correct && (
                <p className="muted">
                  Base {props.run.lastBreakdown.base.toLocaleString()} + speed {props.run.lastBreakdown.speedBonus.toLocaleString()}
                  {' · '}tier max {maxPointsForTier(question.difficulty).toLocaleString()}
                </p>
              )}
              <p className="muted">{question.explanation}</p>
              <div style={{ marginTop: 12 }}>
                <button className="primary-btn" onClick={props.onContinue}>
                  {props.run.endedReason ? 'See results' : 'Next rung'}
                </button>
              </div>
            </div>
          )}

          <div className="edges" aria-label="Edges">
            <button
              className={`edge ${props.run.edgesUsed.corner ? 'used' : ''}`}
              disabled={props.run.phase !== 'answering' || props.run.edgesUsed.corner}
              onClick={props.onCorner}
              title={corner.description}
            >
              {corner.name}
              <small>Cut opposite diagonal</small>
            </button>
            <button
              className={`edge ${props.run.edgesUsed.double ? 'used' : ''} ${props.run.doubleDipArmed ? 'armed' : ''}`}
              disabled={props.run.phase !== 'answering' || props.run.edgesUsed.double}
              onClick={props.onDouble}
              title={double.description}
            >
              {double.name}
              <small>Two guesses</small>
            </button>
            <button
              className={`edge ${props.run.edgesUsed.swap ? 'used' : ''}`}
              disabled={props.run.phase !== 'answering' || props.run.edgesUsed.swap}
              onClick={props.onSwap}
              title={swap.description}
            >
              {swap.name}
              <small>Same tier</small>
            </button>
          </div>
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
  onCopy: () => void
  onEndless: () => void
  onHome: () => void
}) {
  const daily = props.profile.dailyResults[props.dateKey]
  const answers = props.run?.answers ?? daily?.answers ?? []
  const correct = answers.length > 0 ? correctCount(answers) : (props.run?.rungReached ?? daily?.rungReached ?? 0)
  const total = props.run?.questions.length ?? 12
  const score = props.run?.score ?? daily?.score ?? 0
  const mode = props.run?.mode ?? 'daily'
  const percentile = mode === 'daily' ? ladderPercentile(correct, 12) : null

  return (
    <div className="summary-card">
      <p className="muted">{props.run?.title ?? "Today's Daily Ladder"}</p>
      <div className="summary-score">
        <span>Total points</span>
        <strong>{score.toLocaleString()}</strong>
      </div>
      <h1 style={{ fontSize: 32, letterSpacing: '-0.05em', margin: '8px 0 12px' }}>
        {correct}/{total} correct
      </h1>
      <p className="muted">
        {percentile !== null
          ? `Estimated ladder rarity ${percentile}th percentile`
          : mode === 'category'
            ? 'Category daily complete'
            : 'Sudden Death Endless complete'}
      </p>
      <div className="stat-grid" style={{ margin: '16px 0' }}>
        <div className="stat-card"><span>Streak</span><strong>{props.profile.stats.dailyStreak}</strong></div>
        <div className="stat-card"><span>Best streak</span><strong>{props.profile.stats.bestStreak}</strong></div>
        <div className="stat-card"><span>Rank</span><strong>{rankForXp(props.profile.stats.xp).name}</strong></div>
        <div className="stat-card"><span>Career XP</span><strong>{props.profile.stats.xp}</strong></div>
      </div>
      <div className="share-box">{props.shareText}</div>
      <div className="hero-actions" style={{ marginTop: 14 }}>
        <button className="primary-btn" onClick={props.onCopy}>{props.copied ? 'Copied' : 'Copy shareable result'}</button>
        <button className="secondary-btn" onClick={props.onEndless}>Keep climbing in Sudden Death Endless</button>
      </div>
      <button className="ghost-btn" style={{ marginTop: 10 }} onClick={props.onHome}>Back to home</button>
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
    <div>
      <div className="hero" style={{ marginBottom: 14 }}>
        <p className="muted">Category dailies</p>
        <h1>Pick a branch. Climb five.</h1>
        <p>Parent categories draw from every question underneath. Sub-categories stay niche.</p>
        {focus && (
          <button className="ghost-btn" onClick={() => props.onFocus(focus.parentId)}>
            {focus.parentId ? 'Back' : 'All categories'}
          </button>
        )}
      </div>
      <div className="category-grid">
        {visible.map((category) => {
          const pool = questionsForCategory(category.id)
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
          const pct = childMastery.answered === 0 ? 0 : Math.round((childMastery.correct / childMastery.answered) * 100)
          const nested = childCategories(category.id)
          return (
            <div className="category-card" key={category.id} style={{ borderColor: `${category.accentColor}55` }}>
              <div className="kicker">
                <span className="pill" style={{ color: category.accentColor }}>{pool.length} questions</span>
                {done && <span className="pill">Done today · {done.correctCount}/{done.total}</span>}
              </div>
              <h3>{category.name}</h3>
              <p className="muted">{category.description}</p>
              <div className="progress-line"><i style={{ width: `${pct}%`, background: category.accentColor }} /></div>
              <p className="muted" style={{ marginTop: 8 }}>Mastery {pct}%</p>
              <div className="hero-actions" style={{ marginTop: 12 }}>
                <button className="primary-btn" onClick={() => props.onPlay(category.id)}>
                  {done ? 'Completed today' : 'Play daily'}
                </button>
                {nested.length > 0 && (
                  <button className="secondary-btn" onClick={() => props.onFocus(category.id)}>Open branch</button>
                )}
              </div>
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
  nextRankName: string | null
  nextRankXp: number | null
  onName: (name: string) => void
}) {
  return (
    <div>
      <div className="hero" style={{ marginBottom: 14 }}>
        <p className="muted">Profile</p>
        <h1>{props.profile.displayName || 'Anonymous climber'}</h1>
        <input
          className="name-input"
          placeholder="Optional display name"
          value={props.profile.displayName}
          onChange={(event) => props.onName(event.target.value)}
        />
      </div>
      <div className="stat-grid">
        <div className="stat-card"><span>Daily streak</span><strong>{props.profile.stats.dailyStreak}</strong></div>
        <div className="stat-card"><span>Best streak</span><strong>{props.profile.stats.bestStreak}</strong></div>
        <div className="stat-card"><span>Answered</span><strong>{props.profile.stats.totalAnswered}</strong></div>
        <div className="stat-card"><span>Accuracy</span><strong>{accuracyPercent(props.profile.stats.totalCorrect, props.profile.stats.totalAnswered)}%</strong></div>
        <div className="stat-card"><span>Best correct</span><strong>{props.profile.stats.highestRung}</strong></div>
        <div className="stat-card"><span>Career XP</span><strong>{props.profile.stats.xp}</strong></div>
        <div className="stat-card"><span>Rank</span><strong>{props.rankName}</strong></div>
        <div className="stat-card"><span>Elo preview</span><strong>{props.profile.stats.elo}</strong></div>
      </div>
      {props.nextRankName && props.nextRankXp !== null && (
        <p className="muted" style={{ margin: '12px 0' }}>
          {props.nextRankXp - props.profile.stats.xp} XP to {props.nextRankName}
        </p>
      )}
      <h2 style={{ margin: '18px 0 10px' }}>Badges</h2>
      <div className="badge-grid">
        {BADGES.map((badge) => {
          const unlocked = props.profile.badges.includes(badge.id)
          return (
            <div className={`badge ${unlocked ? '' : 'locked'}`} key={badge.id}>
              <div className="icon">{badge.icon}</div>
              <strong>{badge.name}</strong>
              <p className="muted">{badge.description}</p>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function ArenaView({ elo, rankName }: { elo: number; rankName: string }) {
  return (
    <div className="hero">
      <p className="muted">Coming in v2</p>
      <h1>Real players only.</h1>
      <p>
        Head-to-Head and 1 vs 100 Live will use your career Elo. Lobbies stay empty until real people sit down.
        No bots, no filler opponents.
      </p>
      <div className="preview-card">
        <h3>Head-to-Head</h3>
        <p className="muted">Two players, same ladder slice, Elo updates after the match. Your preview rating is {elo} · {rankName}.</p>
        <p className="muted" style={{ marginTop: 8 }}>Solo Edges stay available: Corner Cutter, Double Dip, and Swap Question.</p>
      </div>
      <div className="preview-card">
        <h3>1 vs 100 Live</h3>
        <p className="muted">Scheduled elimination lobbies with a full field of real players. If a seat is empty, it stays empty. 1 vs X adds three signature Edges.</p>
        <div className="edge-preview-grid">
          {ONE_VS_X_EDGES.map((edge) => (
            <div className="edge-preview" key={edge.id}>
              <strong>{edge.name}</strong>
              <p className="muted">{edge.description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
