import { Gates } from './ui/Gates'
import { Descent } from './ui/Descent'
import { useEffect, useMemo, useRef, useState } from 'react'
import { playSound, unlockAudio } from './lib/audio'
import { setBgmLevel, setBgmMuted, startBgm } from './lib/bgm'
import { BADGES, badgeById } from './lib/badges'
import { QUESTION_BANK, childCategories, getCategory, questionsForCategory } from './lib/bank'
import { MULTIPLAYER_V2 } from './multiplayer/protocol'
import { SOLO_EDGES } from './lib/edges'
import { descentLevel } from './lib/heck'
import { formatStandingMove, standingForElo } from './lib/standing'
import { commitFinishedRun } from './lib/progress'
import { formatCountdown, msUntilUtcMidnight, utcDateKey } from './lib/rng'
import {
  accuracyPercent,
  ladderPercentile,
  nextRank,
  rankForElo,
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
import { CavernScene, type ImpMood } from './ui/CavernScene'
import { CornerCutterIcon, DoubleDipIcon, SwapIcon } from './ui/pixel/EdgeIcons'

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

  useEffect(() => {
    if (run?.phase !== 'answering') return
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
      title: 'Daily Descent',
      dateKey,
      questions,
      reserve: dailySwapReserve(dateKey, questions),
    })
    committed.current = false
    setRunEloBefore(profile.stats.elo)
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
    setRunEloBefore(profile.stats.elo)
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
    setRunEloBefore(profile.stats.elo)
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
    playSound('clank', profile.muted)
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
  const sceneLevel = playing && run
    ? descentLevel(run.mode, run.index, run.questions.length)
    : view === 'summary'
      ? 12
      : 1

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
    <div className="app-shell">
      <div className={`app-content ${playing ? 'playing' : ''}`}>
        {!playing && (
          <header className={view === 'home' ? 'topbar gate-tools' : 'topbar'}>
            <div className="brand-logo">HOTTER <span>THAN</span> HECK</div>
            <div className="audio-toggles">
              <button
                className={`icon-btn ${profile.bgmMuted ? 'off' : ''}`}
                aria-label={profile.bgmMuted ? 'Unmute music' : 'Mute music'}
                onClick={() => persistProfile({ ...profile, bgmMuted: !profile.bgmMuted })}
              >
                {profile.bgmMuted ? 'OFF' : 'BGM'}
              </button>
              <button
                className={`icon-btn ${profile.muted ? 'off' : ''}`}
                aria-label={profile.muted ? 'Unmute sounds' : 'Mute sounds'}
                onClick={() => persistProfile({ ...profile, muted: !profile.muted })}
              >
                {profile.muted ? 'OFF' : 'SFX'}
              </button>
            </div>
          </header>
        )}

        {view === 'home' && (
          <HomeView
            profile={profile}
            dailyDone={dailyDone}
            dateKey={dateKey}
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

        {view === 'arena' && <ArenaView elo={profile.stats.elo} rankName={rank.name} standingLabel={standing.label} />}

        {view === 'profile' && (
          <ProfileView
            profile={profile}
            rankName={rank.name}
            standingLabel={standing.label}
            nextRankName={upcoming?.name ?? null}
            nextRankElo={upcoming?.minElo ?? null}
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
            eloBefore={run?.mode === 'daily' ? (profile.dailyResults[dateKey]?.eloBefore ?? runEloBefore) : runEloBefore}
            eloAfter={run?.mode === 'daily' ? (profile.dailyResults[dateKey]?.eloAfter ?? profile.stats.elo) : profile.stats.elo}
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
      </div>

      {!playing && (
        <nav className="bottom-nav" aria-label="Primary">
          {[
            ['home', 'PLAY'],
            ['categories', 'CATS'],
            ['arena', 'ARENA'],
            ['profile', 'YOU'],
          ].map(([id, label]) => (
            <button
              key={id}
              className={`nav-btn ${view === id || (view === 'summary' && id === 'home') ? 'active' : ''}`}
              onClick={() => setView(id as View)}
            >
              <svg viewBox="0 0 16 14" fill="currentColor" aria-hidden="true" shapeRendering="crispEdges">
                <path d={id === 'home' ? 'M1 1h3v2h8V1h3v12h-4V7H9V5H7v2H5v6H1z'
                  : id === 'categories' ? 'M0 1h5v1h2v11H5v-1H0zM16 1h-5v1H9v11h2v-1h5z'
                  : id === 'arena' ? 'M1 0h3l9 10 2-2v3l-3 3h-2l1-2L1 3zM15 0h-3L9 4l2 2 4-3zM5 7l-2 3-2-2v3l3 3h2l-1-2 2-3z'
                  : 'M4 0h8v2h1v4h-2v2H5V6H3V2h1zM3 9h10v2h2v3H1v-3h2z'}/>
              </svg>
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
  standingLabel: string
  onDaily: () => void
  onEndless: () => void
  onResume: () => void
  hasActive: boolean
}) {
  const result = props.profile.dailyResults[props.dateKey]
  return (
    <div>
      <Gates />
      <div className="hero">
        <p className="muted">12 LEVELS · {props.dateKey} UTC</p>
        <h1>DAILY DESCENT</h1>
        <p>
          Everyone faces the same 12 questions. A miss won’t end your run. Use each Edge once.
        </p>
        <div className="hero-actions">
          {props.hasActive ? (
            <button className="primary-btn" onClick={props.onResume}>RESUME RUN</button>
          ) : (
            <button className="primary-btn" onClick={props.onDaily}>
              {props.dailyDone ? "VIEW TODAY'S DESCENT" : "PLAY DAILY DESCENT"}
            </button>
          )}
          <button className="secondary-btn" onClick={props.onEndless}>SUDDEN DEATH ENDLESS</button>
        </div>
        {result && (
          <div className="panel">
            <strong>Today: {result.score.toLocaleString()} pts · {correctCount(result.answers)}/12 correct</strong>
            <p className="muted">Next descent in {props.countdown}</p>
          </div>
        )}
        {!result && <p className="muted">Resets in {props.countdown}</p>}
        <div className="stat-grid">
          <div className="stat-card"><span>Streak</span><strong>{props.profile.stats.dailyStreak}</strong></div>
          <div className="stat-card"><span>Best correct</span><strong>{props.profile.stats.highestRung}</strong></div>
          <div className="stat-card rank-card"><span>Rank</span><strong>{props.rankName}</strong><span className="standing-line">{props.standingLabel}</span></div>
          <div className="stat-card"><span>Accuracy</span><strong>{accuracyPercent(props.profile.stats.totalCorrect, props.profile.stats.totalAnswered)}%</strong></div>
        </div>
      </div>
    </div>
  )
}

function impMood(run: RunState, descending: boolean): ImpMood {
  if (descending) return 'descend'
  if (run.phase === 'reveal' && run.lastOutcome === 'correct') return 'happy'
  if (run.phase === 'reveal' && (run.lastOutcome === 'wrong' || run.lastOutcome === 'timeout')) return 'singed'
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
  const question = currentQuestion(props.run)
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
    <div>
      <div className="play-top">
        <button className="ghost-btn" onClick={props.onQuit}>LEAVE</button>
        <div className="audio-toggles">
          <button className={`icon-btn ${props.bgmMuted ? 'off' : ''}`} onClick={props.onBgm} aria-label="Toggle music">{props.bgmMuted ? 'OFF' : 'BGM'}</button>
          <button className={`icon-btn ${props.muted ? 'off' : ''}`} onClick={props.onMute} aria-label="Toggle sound">{props.muted ? 'OFF' : 'SFX'}</button>
        </div>
        <div className="brand-logo">HOTTER <span>THAN</span> HECK</div>
      </div>
      <CavernScene
        level={level}
        mood={impMood(props.run, descending)}
        showHud
        score={props.run.score}
        maxPoints={maxPointsForTier(question.difficulty)}
      />
      <Descent run={props.run} />
      <section className="question-card" key={question.id}>
        <div className="kicker">
          <span className="pill">Q {props.run.index + 1}{props.run.mode !== 'endless' && `/${total}`}</span>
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
              aria-label={`${LETTERS[index]}. ${choice}${reveal && isCorrect ? ", correct" : eliminated ? ", removed" : missed || (reveal && selected) ? ", incorrect" : ""}`}
            >
              <span className="letter">{reveal && isCorrect ? '✓' : missed || eliminated || (reveal && selected) ? '×' : LETTERS[index]}</span>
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
        <div className={`panel reveal-card ${props.run.lastOutcome === 'correct' ? 'good' : 'bad'}`}>
          <strong>
            {props.run.lastOutcome === 'correct' ? 'CORRECT' : props.run.lastOutcome === 'timeout' ? 'TIME EXPIRED' : 'SINGED'}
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
          <small>{props.run.doubleDipArmed ? 'Armed' : props.run.edgesUsed.double ? 'Used' : 'Get a second try'}</small>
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
  const correct = answers.length > 0 ? correctCount(answers) : (props.run?.rungReached ?? daily?.rungReached ?? 0)
  const total = props.run?.questions.length ?? 12
  const score = props.run?.score ?? daily?.score ?? 0
  const mode = props.run?.mode ?? 'daily'
  const percentile = mode === 'daily' ? ladderPercentile(correct, 12) : null

  return (
    <div>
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
          <span className="standing-line">{props.standingLabel} of 10,000</span>
          <p className="standing-note">{formatStandingMove(props.eloBefore, props.eloAfter)}</p>
        </div>
        <div className="stat-grid" style={{ margin: '16px 0' }}>
          <div className="stat-card"><span>Streak</span><strong>{props.profile.stats.dailyStreak}</strong></div>
          <div className="stat-card"><span>Best streak</span><strong>{props.profile.stats.bestStreak}</strong></div>
          <div className="stat-card rank-card"><span>Rank</span><strong>{props.rankName}</strong><span className="standing-line">{props.standingLabel}</span></div>
          <div className="stat-card"><span>Career XP</span><strong>{props.profile.stats.xp}</strong></div>
        </div>
        <div className="share-box">{props.shareText}</div>
        <div className="hero-actions" style={{ marginTop: 14 }}>
          <button className="primary-btn" onClick={props.onCopy}>{props.copied ? 'COPIED' : 'COPY SHARE GRID'}</button>
          <button className="secondary-btn" onClick={props.onEndless}>SUDDEN DEATH ENDLESS</button>
        </div>
        <button className="ghost-btn" style={{ marginTop: 10 }} onClick={props.onHome}>BACK TO HECK</button>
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
    <div>
      <CavernScene level={3} compact />
      <div className="hero" style={{ marginBottom: 14 }}>
        <p className="muted">Category descents</p>
        <h1>PICK A BRANCH. DROP FIVE.</h1>
        <p>Parent categories draw from every question underneath. Sub-categories stay niche.</p>
        {focus && (
          <button className="ghost-btn" onClick={() => props.onFocus(focus.parentId)}>
            {focus.parentId ? 'BACK' : 'ALL CATEGORIES'}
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
            <div className="category-card" key={category.id}>
              <div className="kicker">
                <span className="pill">{pool.length} questions</span>
                {done && <span className="pill">Done today · {done.correctCount}/{done.total}</span>}
              </div>
              <h3>{category.name}</h3>
              <p className="muted">{category.description}</p>
              <div className="progress-line"><i style={{ width: `${pct}%` }} /></div>
              <p className="muted" style={{ marginTop: 8 }}>Mastery {pct}%</p>
              <div className="hero-actions" style={{ marginTop: 12 }}>
                <button className="primary-btn" onClick={() => props.onPlay(category.id)}>
                  {done ? 'COMPLETED TODAY' : 'PLAY DAILY'}
                </button>
                {nested.length > 0 && (
                  <button className="secondary-btn" onClick={() => props.onFocus(category.id)}>OPEN BRANCH</button>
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
  standingLabel: string
  nextRankName: string | null
  nextRankElo: number | null
  onName: (name: string) => void
}) {
  return (
    <div>
      <CavernScene level={2} compact />
      <div className="hero" style={{ marginBottom: 14 }}>
        <p className="muted">Imp card</p>
        <h1>{props.profile.displayName || 'ANONYMOUS IMP'}</h1>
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
        <div className="stat-card rank-card"><span>Rank</span><strong>{props.rankName}</strong><span className="standing-line">{props.standingLabel}</span></div>
        <div className="stat-card"><span>Elo preview</span><strong>{props.profile.stats.elo}</strong></div>
      </div>
      <p className="standing-note">Global standings use a 10,000-player benchmark curve until live multiplayer launches.</p>
      {props.nextRankName && props.nextRankElo !== null && (
        <p className="muted" style={{ margin: '12px 0' }}>
          {props.nextRankElo - props.profile.stats.elo} Elo to {props.nextRankName}
        </p>
      )}
      <h2 style={{ margin: '18px 0 10px', fontFamily: '"Press Start 2P", monospace', fontSize: 12 }}>BADGES</h2>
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

function ArenaView({ elo, rankName, standingLabel }: { elo: number; rankName: string; standingLabel: string }) {
  return (
    <div>
      <CavernScene level={9} compact />
      <div className="hero">
        <p className="muted">Preview only · Live matches unavailable</p>
        <h1>REAL PLAYERS ONLY.</h1>
        <div className="rank-banner">
          <strong>{rankName}</strong>
          <span className="standing-line">{standingLabel} of 10,000</span>
        </div>
        <p>
          Both modes will use your career Elo.
          No bots, no filler opponents.
        </p>
        <div className="preview-card">
          <h3>{MULTIPLAYER_V2.headToHead.title}</h3>
          <p className="muted">Everyone answers the same questions. Highest total score wins. Your preview rating is {elo} · {rankName}.</p>
          <p className="muted" style={{ marginTop: 8 }}>Solo Edges stay available: Corner Cutter, Double Dip, and Swap Question.</p>
        </div>
        <div className="preview-card">
          <h3>{MULTIPLAYER_V2.oneVsX.title}</h3>
          <p className="muted">Scheduled matches only. One randomly chosen player faces 99 opponents.</p>
          <p className="muted" style={{ marginTop: 8 }}>If the featured player misses, they’re out. The top crowd scorer takes their place. Each round also cuts the lowest scorers from the crowd. Last player standing wins.</p>
          <div className="edge-preview-grid">
            {MULTIPLAYER_V2.oneVsX.edges.map((edge) => (
              <div className="edge-preview" key={edge.id}>
                {edge.id === 'corner' && <CornerCutterIcon />}
                {edge.id === 'crowd-call' && <svg viewBox="0 0 24 18" aria-hidden="true"><path fill="#ad98fa" d="M1 4h5v5H1zm17 0h5v5h-5zM0 11h7v5H0zm17 0h7v5h-7z"/><path fill="#ffda87" d="M9 1h6v7H9zM8 10h8v7H8z"/></svg>}
                {edge.id === 'quick-draw' && <svg viewBox="0 0 24 18" aria-hidden="true"><path fill="#ffda87" d="M12 0h7l-5 7h5L7 18l3-8H5z"/></svg>}
                <strong>{edge.name}</strong>
                <p className="muted">{edge.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

