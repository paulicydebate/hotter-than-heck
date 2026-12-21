import { useEffect, useRef, useState } from 'react'
import { formatTemperature, hellLevelFor } from '../lib/heck'
import { SCENE_H, SCENE_W } from './hell/pixel'
import { drawHellBackdrop, drawHellElevator, type ImpMood } from './hell/scenes'

export type { ImpMood }

type Props = {
  level: number
  mood?: ImpMood
  compact?: boolean
  showHud?: boolean
  score?: number
  maxPoints?: number
}

type Transition = {
  from: number
  to: number
  start: number
  active: boolean
}

const TRANSITION_MS = 980

export function HellScene({
  level,
  mood = 'idle',
  compact = false,
  showHud = false,
  score,
  maxPoints,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const levelRef = useRef(level)
  const moodRef = useRef(mood)
  const compactRef = useRef(compact)
  const transitionRef = useRef<Transition>({ from: level, to: level, start: 0, active: false })
  const [banner, setBanner] = useState(false)
  const info = hellLevelFor(level)

  useEffect(() => {
    levelRef.current = level
    moodRef.current = mood
    compactRef.current = compact
  }, [level, mood, compact])

  useEffect(() => {
    const current = transitionRef.current
    if (level === current.to) return
    transitionRef.current = {
      from: current.to,
      to: level,
      start: performance.now(),
      active: true,
    }
    setBanner(true)
    const id = window.setTimeout(() => setBanner(false), 1600)
    return () => window.clearTimeout(id)
  }, [level])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let raf = 0
    let running = true

    const resize = () => {
      canvas.width = SCENE_W
      canvas.height = SCENE_H
    }
    resize()

    const frame = (now: number) => {
      if (!running) return
      if (canvas.height !== SCENE_H) resize()
      ctx.imageSmoothingEnabled = false

      const transition = transitionRef.current
      let progress = 1
      if (transition.active) {
        progress = reducedMotion ? 1 : Math.min(1, (now - transition.start) / TRANSITION_MS)
        if (progress >= 1) transition.active = false
      }

      const drop = transition.active
        ? Math.round(Math.sin(progress * Math.PI) * 28)
        : 0
      const drawMood = transition.active ? 'descend' : moodRef.current
      const t = now / 1000
      const drawLevel = transition.active ? transition.to : levelRef.current

      ctx.clearRect(0, 0, SCENE_W, SCENE_H)

      const sceneBase = {
        t,
        w: SCENE_W,
        h: SCENE_H,
        drop: 0,
        reducedMotion,
      }

      if (transition.active && progress < 1) {
        const shift = Math.round(progress * SCENE_H)
        ctx.save()
        ctx.beginPath()
        ctx.rect(0, 0, SCENE_W, SCENE_H)
        ctx.clip()
        ctx.translate(0, -shift)
        drawHellBackdrop(ctx, transition.from, { ...sceneBase, level: transition.from, mood: 'descend' })
        ctx.restore()
        ctx.save()
        ctx.beginPath()
        ctx.rect(0, 0, SCENE_W, SCENE_H)
        ctx.clip()
        ctx.translate(0, SCENE_H - shift)
        drawHellBackdrop(ctx, transition.to, { ...sceneBase, level: transition.to, mood: drawMood })
        ctx.restore()
      } else {
        drawHellBackdrop(ctx, levelRef.current, {
          ...sceneBase,
          level: levelRef.current,
          mood: moodRef.current,
        })
      }

      drawHellElevator(ctx, {
        ...sceneBase,
        skin: canvas.closest<HTMLElement>('[data-skin]')?.dataset.skin,
        level: drawLevel,
        mood: drawMood,
        drop,
      })

      raf = window.requestAnimationFrame(frame)
    }

    raf = window.requestAnimationFrame(frame)
    return () => {
      running = false
      window.cancelAnimationFrame(raf)
    }
  }, [])

  return (
    <div
      className={`hell-scene ${compact ? 'compact' : ''} mood-${mood}`}
      data-level={level}
      aria-hidden={!showHud}
    >
      <canvas ref={canvasRef} className="hell-canvas" width={SCENE_W} height={SCENE_H} />
      {showHud && (
        <div className="cavern-hud">
          <div className="hud-chip temp-chip">{formatTemperature(level)}</div>
          <div className="hud-chip lvl-chip">LVL {level}/12</div>
          {typeof score === 'number' && <div className="hud-chip pts-chip">{score.toLocaleString()} PTS</div>}
          {typeof maxPoints === 'number' && <div className="hud-chip max-chip">MAX {maxPoints.toLocaleString()}</div>}
        </div>
      )}
      <div className="zone-label">{info.shortName} · {info.boss}</div>
      {banner && (
        <div className="area-banner">
          <span>{info.name} · {info.boss}</span>
        </div>
      )}
    </div>
  )
}

