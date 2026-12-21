import {
  CAGE_PALETTE,
  CAGE_SPRITE,
  EMBER_PALETTE,
  EMBER_SPRITE,
  IMP_PALETTE,
  IMP_SPRITES,
} from '../pixel/sprites'
import {
  brickWall,
  drawSprite,
  drawText,
  fallingBits,
  fill,
  flame,
  lavaColumn,
  rect,
  risingBits,
  textWidth,
} from './pixel'

export type ImpMood = 'idle' | 'tense' | 'happy' | 'singed' | 'descend'

export type SceneDraw = {
  t: number
  w: number
  h: number
  mood: ImpMood
  drop: number
  reducedMotion: boolean
}

function floorBand(ctx: CanvasRenderingContext2D, w: number, h: number, color: string, edge: string) {
  rect(ctx, 0, h - 10, w, 10, color)
  rect(ctx, 0, h - 10, w, 2, edge)
}

function sconce(ctx: CanvasRenderingContext2D, x: number, y: number, t: number) {
  rect(ctx, x, y, 6, 8, '#5c3a1a')
  rect(ctx, x + 1, y + 1, 4, 3, '#c48a45')
  flame(ctx, x, y - 1, t, 6)
}

function spirit(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
  delay: number,
) {
  const bob = Math.round(Math.sin(t * 2.4 + delay) * 2)
  const flicker = Math.floor(t * 8 + delay) % 2
  drawSprite(ctx, EMBER_SPRITE, EMBER_PALETTE, x, y + bob)
  if (flicker) rect(ctx, x + 5, y + bob - 1, 2, 1, '#fff4c2')
}

function drawElevator(ctx: CanvasRenderingContext2D, scene: SceneDraw) {
  const { t, mood, drop } = scene
  const sway = Math.round(Math.sin(t * 1.8) * 1)
  const bob = mood === 'happy' ? -Math.abs(Math.round(Math.sin(t * 10) * 3)) : Math.round(Math.sin(t * 3) * 1)
  const x = 6 + sway
  const y = 10 + drop
  const chainLen = 8 + drop

  for (let i = 0; i < chainLen; i += 1) {
    const cy = i * 3
    rect(ctx, x + 10, cy, 4, 2, i % 2 === 0 ? '#d7dbe3' : '#8a8f99')
    rect(ctx, x + 11, cy, 2, 2, '#1a0a08')
  }

  drawSprite(ctx, CAGE_SPRITE, CAGE_PALETTE, x, y)

  const blink = mood === 'idle' && Math.floor(t * 1.4) % 7 === 0
  const sprite =
    mood === 'happy' ? IMP_SPRITES.happy
      : mood === 'singed' ? IMP_SPRITES.singed
        : mood === 'tense' ? IMP_SPRITES.tense
          : blink ? IMP_SPRITES.blink
            : IMP_SPRITES.idle
  drawSprite(ctx, sprite, IMP_PALETTE, x + 3, y + 6 + bob)

  if (mood === 'tense') {
    const sweatY = y + 4 + Math.floor((t * 8) % 6)
    rect(ctx, x + 18, sweatY, 2, 2, '#7ec8ff')
    rect(ctx, x + 18, sweatY + 2, 1, 1, '#7ec8ff')
  }
  if (mood === 'happy') {
    const spark = Math.floor(t * 12) % 4
    rect(ctx, x + 1, y + 4 + spark, 1, 1, '#fff4c2')
    rect(ctx, x + 20, y + 8 - spark, 1, 1, '#ffe08a')
    rect(ctx, x + 10, y + 2, 1, 1, '#ffffff')
  }
  if (mood === 'singed') {
    const puff = Math.floor(t * 6) % 5
    rect(ctx, x + 8, y + 2 - puff, 2, 2, '#c8c0b4')
    rect(ctx, x + 13, y - puff, 2, 2, '#9a9488')
    rect(ctx, x + 6, y + 4 - puff, 1, 1, '#efe8dc')
  }

  const sign = 'DEEPER!'
  const signW = textWidth(sign) + 6
  const signX = x + 11 - Math.floor(signW / 2)
  const signY = y + 22
  rect(ctx, signX, signY, signW, 9, '#1a0a08')
  rect(ctx, signX + 1, signY + 1, signW - 2, 7, '#8b5a2b')
  drawText(ctx, sign, signX + 3, signY + 2, '#f3e2b8')
}

function drawWaitingRoom(ctx: CanvasRenderingContext2D, scene: SceneDraw) {
  const { t, w, h } = scene
  brickWall(ctx, w, h, '#c4a06a', '#8a6840', 12, 8, '#d8b888')
  rect(ctx, 0, 0, w, 8, '#6b4a2a')
  floorBand(ctx, w, h, '#8b5a2b', '#5c3a1a')
  for (let x = 0; x < w; x += 12) rect(ctx, x, h - 8, 10, 6, x % 24 === 0 ? '#a06a32' : '#7a4a22')

  sconce(ctx, 48, 18, t)
  sconce(ctx, 168, 18, t + 0.4)

  rect(ctx, 70, 28, 78, 22, '#1a0a08')
  rect(ctx, 72, 30, 74, 18, '#f3e2b8')
  drawText(ctx, 'NOW SERVING', 78, 33, '#9a3412')
  drawText(ctx, '#666', 96, 40, '#c2410c')

  rect(ctx, 78, 78, 46, 18, '#5c3a1a')
  rect(ctx, 80, 80, 42, 8, '#c48a45')
  rect(ctx, 82, 90, 4, 8, '#3a2418')
  rect(ctx, 116, 90, 4, 8, '#3a2418')
  rect(ctx, 132, 70, 18, 26, '#6b4423')
  rect(ctx, 134, 72, 14, 10, '#f3e2b8')

  risingBits(ctx, t, w, h, 8, '#ffb347', 10, 2)
}

function drawLimbo(ctx: CanvasRenderingContext2D, scene: SceneDraw) {
  const { t, w, h } = scene
  fill(ctx, '#4a2c32', w, h)
  brickWall(ctx, w, h, '#7a4540', '#3a2228', 10, 7, '#8a5550')
  floorBand(ctx, w, h, '#3a2228', '#2a1618')

  for (const ax of [52, 108, 164]) {
    rect(ctx, ax, 28, 8, h - 38, '#6b3a32')
    rect(ctx, ax + 28, 28, 8, h - 38, '#6b3a32')
    for (let i = 0; i < 16; i += 1) {
      const y = 28 - Math.round(Math.sin((i / 15) * Math.PI) * 14)
      rect(ctx, ax + i * 2, y, 3, 4, '#8a4a3a')
    }
  }

  for (let i = 0; i < 3; i += 1) {
    const swing = Math.round(Math.sin(t * 1.6 + i) * 3)
    const cx = 70 + i * 36 + swing
    for (let y = 0; y < 34; y += 3) rect(ctx, cx, y, 3, 2, '#9aa0aa')
    rect(ctx, cx - 1, 34, 5, 4, '#6b7280')
  }

  for (let i = 0; i < 5; i += 1) {
    const x = 50 + ((t * 8 + i * 28) % 130)
    const y = 24 + Math.round(Math.sin(t + i) * 6) + i * 8
    rect(ctx, x, y, 6, 2, '#d8c8c0')
    rect(ctx, x + 2, y - 1, 3, 1, '#efe8dc')
  }
}

function drawPaperwork(ctx: CanvasRenderingContext2D, scene: SceneDraw) {
  const { t, w, h } = scene
  brickWall(ctx, w, h, '#8a5a28', '#4a3018', 10, 6, '#a06a32')
  floorBand(ctx, w, h, '#5c3a1a', '#3a2410')

  for (const px of [58, 108, 158]) {
    rect(ctx, px, 16, 14, h - 26, '#6b4423')
    rect(ctx, px + 2, 16, 3, h - 26, '#c48a45')
    rect(ctx, px - 2, 14, 18, 4, '#8b5a2b')
  }

  for (let i = 0; i < 5; i += 1) {
    const on = Math.floor(t * 3 + i) % 5 === 0
    rect(ctx, 64 + i * 22, 10, 8, 6, '#1a0a08')
    rect(ctx, 66 + i * 22, 12, 4, 3, on ? '#ff4d4d' : '#5a1818')
  }

  for (let i = 0; i < 4; i += 1) {
    rect(ctx, 70 + i * 3, 86 - i * 3, 22, 4, '#f3e2b8')
    rect(ctx, 72 + i * 3, 87 - i * 3, 16, 1, '#c4a06a')
  }
  rect(ctx, 140, 78, 28, 18, '#efe0b4')
  rect(ctx, 142, 80, 24, 2, '#c4a06a')
  rect(ctx, 142, 84, 20, 2, '#c4a06a')

  risingBits(ctx, t, w, h, 14, '#ffb347', 16, 3)
}

function drawAshwood(ctx: CanvasRenderingContext2D, scene: SceneDraw) {
  const { t, w, h } = scene
  fill(ctx, '#16100e', w, h)
  brickWall(ctx, w, h, '#2a2018', '#120c0a', 8, 6, '#3a2c22')
  floorBand(ctx, w, h, '#1a120e', '#0c0806')

  for (let i = 0; i < 9; i += 1) {
    const x = 40 + i * 16
    const len = 10 + (i % 4) * 5
    rect(ctx, x, 0, 5, len, '#1a1410')
    rect(ctx, x + 1, len, 3, 3, '#2a2018')
  }

  for (const cx of [70, 118, 160]) {
    const pulse = Math.floor(t * 4 + cx) % 2
    rect(ctx, cx, h - 16, 18, 6, '#3a2010')
    rect(ctx, cx + 2, h - 14, 14, 3, pulse ? '#ff7a1a' : '#c2410c')
    rect(ctx, cx + 6, h - 15, 4, 2, '#ffe08a')
  }

  fallingBits(ctx, t, w, h, 22, '#8a8078', 14, 4)
  fallingBits(ctx, t + 1, w, h, 10, '#c8c0b4', 10, 7)
}

function drawMines(ctx: CanvasRenderingContext2D, scene: SceneDraw) {
  const { t, w, h } = scene
  brickWall(ctx, w, h, '#3a2a1c', '#1c140e', 8, 6, '#4a3828')
  floorBand(ctx, w, h, '#2a1c12', '#140e0a')

  rect(ctx, 40, 8, w - 40, 6, '#6b4423')
  rect(ctx, 48, 8, 6, h - 18, '#5c3a1a')
  rect(ctx, 100, 8, 6, h - 18, '#5c3a1a')
  rect(ctx, 156, 8, 6, h - 18, '#5c3a1a')
  rect(ctx, 48, 40, 114, 5, '#6b4423')

  for (let i = 0; i < 3; i += 1) {
    const swing = Math.round(Math.sin(t * 2 + i) * 2)
    const x = 70 + i * 40 + swing
    for (let y = 14; y < 28; y += 3) rect(ctx, x + 2, y, 2, 2, '#9aa0aa')
    rect(ctx, x, 28, 6, 8, '#c48a45')
    flame(ctx, x, 28, t + i, 5)
  }

  for (let i = 0; i < 8; i += 1) {
    const glow = Math.floor(t * 5 + i) % 2
    rect(ctx, 56 + (i * 15) % 120, 52 + (i * 9) % 40, 3, 2, glow ? '#ff9a1a' : '#c2410c')
  }

  rect(ctx, 0, h - 14, w, 2, '#6b7280')
  rect(ctx, 0, h - 10, w, 2, '#6b7280')
  for (let x = 8; x < w; x += 10) rect(ctx, x, h - 14, 2, 6, '#4b5563')
}

function drawEmberCaverns(ctx: CanvasRenderingContext2D, scene: SceneDraw) {
  const { t, w, h } = scene
  brickWall(ctx, w, h, '#2a1c24', '#120c12', 8, 8, '#3a2830')
  floorBand(ctx, w, h, '#1a1014', '#0c080a')

  lavaColumn(ctx, 58, 48, 12, h - 10, t)
  lavaColumn(ctx, 86, 28, 14, h - 10, t + 0.3)
  lavaColumn(ctx, 122, 18, 16, h - 10, t + 0.6)
  lavaColumn(ctx, 162, 36, 14, h - 10, t + 0.2)

  spirit(ctx, 78, 22, t, 0)
  spirit(ctx, 140, 34, t, 1.2)
  spirit(ctx, 108, 58, t, 2.1)

  risingBits(ctx, t, w, h, 10, '#ffb347', 18, 5)
}

function drawSauna(ctx: CanvasRenderingContext2D, scene: SceneDraw) {
  const { t, w, h } = scene
  brickWall(ctx, w, h, '#6a6428', '#2e2c12', 10, 6, '#8a8438')
  floorBand(ctx, w, h, '#3a3818', '#222010')

  for (const vx of [64, 112, 158]) {
    rect(ctx, vx, h - 28, 16, 18, '#3a3818')
    rect(ctx, vx + 3, h - 26, 10, 6, '#1a1808')
    for (let i = 0; i < 5; i += 1) {
      const y = h - 32 - ((t * 18 + i * 8 + vx) % 36)
      const x = vx + 4 + Math.round(Math.sin(t * 3 + i) * 3)
      rect(ctx, x, y, 5, 3, '#d8e8a0')
      rect(ctx, x + 1, y - 2, 3, 2, '#eef6c8')
    }
  }

  for (const px of [78, 130]) {
    const bubble = Math.floor(t * 5 + px) % 3
    rect(ctx, px, h - 18, 28, 8, '#8a9a28')
    rect(ctx, px + 2, h - 16, 24, 4, '#c4d44a')
    rect(ctx, px + 8 + bubble * 4, h - 20, 3, 3, '#eef6c8')
  }
}

function drawBrimstone(ctx: CanvasRenderingContext2D, scene: SceneDraw) {
  const { t, w, h } = scene
  fill(ctx, '#2a0c10', w, h)
  brickWall(ctx, w, h, '#4a1820', '#1a080c', 8, 6, '#5a2028')
  rect(ctx, 40, 0, 18, h, '#3a1016')
  rect(ctx, w - 22, 0, 22, h, '#3a1016')
  floorBand(ctx, w, h, '#1a080c', '#0c0406')

  lavaColumn(ctx, 70, 8, 22, h - 10, t, true)
  lavaColumn(ctx, 118, 4, 26, h - 10, t + 0.4, true)
  lavaColumn(ctx, 164, 12, 18, h - 10, t + 0.8, true)

  risingBits(ctx, t, w, h, 18, '#ffb347', 26, 6)
  risingBits(ctx, t, w, h, 8, '#ffe08a', 32, 9)
  spirit(ctx, 96, 40, t, 0.6)
}

function drawBoiler(ctx: CanvasRenderingContext2D, scene: SceneDraw) {
  const { t, w, h } = scene
  fill(ctx, '#1a1c20', w, h)
  brickWall(ctx, w, h, '#2a2e34', '#101214', 8, 6, '#3a4048')
  floorBand(ctx, w, h, '#141618', '#0a0c0e')

  rect(ctx, 44, 20, w - 48, 8, '#6b7280')
  rect(ctx, 44, 48, w - 48, 8, '#6b7280')
  rect(ctx, 60, 20, 8, 70, '#4b5563')
  rect(ctx, 110, 20, 8, 70, '#4b5563')
  rect(ctx, 160, 20, 8, 70, '#4b5563')
  for (let x = 48; x < w; x += 12) {
    rect(ctx, x, 22, 3, 3, '#d7dbe3')
    rect(ctx, x, 50, 3, 3, '#d7dbe3')
  }

  for (const fx of [78, 128, 172]) {
    const pulse = 6 + Math.floor((Math.sin(t * 8 + fx) + 1) * 4)
    rect(ctx, fx, h - 28, 16, 18, '#1a0a08')
    rect(ctx, fx + 2, h - 26, 12, 14, '#3a2010')
    for (let i = 0; i < 3; i += 1) rect(ctx, fx + 3, h - 24 + i * 4, 10, 1, '#6b4423')
    flame(ctx, fx + 5, h - 26, t + fx, pulse)
  }

  const jet = Math.floor(t * 6) % 2
  if (jet) {
    rect(ctx, 68, 28, 4, 10, '#ff7a1a')
    rect(ctx, 118, 56, 4, 12, '#ffb347')
  }
}

function drawObsidian(ctx: CanvasRenderingContext2D, scene: SceneDraw) {
  const { t, w, h } = scene
  fill(ctx, '#120818', w, h)
  brickWall(ctx, w, h, '#221428', '#0c0610', 8, 8, '#2e1c38')
  floorBand(ctx, w, h, '#160c1c', '#0a0610')

  const crystals = [
    [56, 40, 10, 70],
    [82, 22, 12, 88],
    [118, 30, 14, 80],
    [150, 18, 11, 92],
    [176, 36, 10, 74],
  ] as const
  for (const [x, top, cw, ch] of crystals) {
    const shimmer = Math.floor(t * 7 + x) % 3 === 0 ? 1 : 0
    rect(ctx, x + shimmer, top, cw, ch, '#2a1840')
    rect(ctx, x + 2 + shimmer, top + 4, 3, ch - 10, '#6b4a9a')
    rect(ctx, x + cw - 3 + shimmer, top + 8, 2, ch - 16, '#c084e8')
    rect(ctx, x + 3, top - 6, cw - 4, 8, '#3a2458')
  }

  risingBits(ctx, t, w, h, 20, '#ff9a4a', 34, 8)
  risingBits(ctx, t, w, h, 8, '#ffe08a', 40, 11)
}

function drawFoundry(ctx: CanvasRenderingContext2D, scene: SceneDraw) {
  const { t, w, h } = scene
  brickWall(ctx, w, h, '#3a2418', '#1a0c08', 8, 6, '#4a3020')
  floorBand(ctx, w, h, '#2a140c', '#140804')

  for (const vx of [62, 118, 164]) {
    rect(ctx, vx, 36, 24, 28, '#2a2018')
    rect(ctx, vx + 2, 38, 20, 8, '#1a0a08')
    lavaColumn(ctx, vx + 8, 46, 8, h - 10, t + vx, true)
    const pour = Math.floor(t * 8 + vx) % 2
    rect(ctx, vx + 10, 44, 4, 6 + pour, '#ffe08a')
  }

  rect(ctx, 50, h - 16, w - 50, 6, '#ff7a1a')
  rect(ctx, 50, h - 14, w - 50, 2, '#ffe08a')

  for (let i = 0; i < 12; i += 1) {
    const x = 54 + ((t * 28 + i * 17) % 130)
    const y = 20 + ((t * 22 + i * 11) % 70)
    rect(ctx, x, y, 1, 1, i % 2 ? '#ffe08a' : '#ffb347')
  }
}

function drawCore(ctx: CanvasRenderingContext2D, scene: SceneDraw) {
  const { t, w, h } = scene
  fill(ctx, '#2a0808', w, h)
  brickWall(ctx, w, h, '#3a1010', '#140404', 8, 6, '#5a1810')
  floorBand(ctx, w, h, '#ff4d1a', '#9e1f1a')

  const pulse = 18 + Math.round(Math.sin(t * 3) * 3)
  const cx = 118
  const cy = 62
  rect(ctx, cx - pulse, cy - pulse + 4, pulse * 2, pulse * 2 - 8, '#ff7a1a')
  rect(ctx, cx - pulse + 6, cy - pulse, pulse * 2 - 12, pulse * 2, '#ff7a1a')
  rect(ctx, cx - 10, cy - 10, 20, 20, '#ffe08a')
  rect(ctx, cx - 6, cy - 6, 12, 12, '#fff4c2')

  lavaColumn(ctx, 58, 20, 10, h - 10, t, true)
  lavaColumn(ctx, 168, 16, 12, h - 10, t + 0.5, true)

  const geyser = Math.floor(t * 4) % 3
  lavaColumn(ctx, 86, 40 - geyser * 8, 8, h - 10, t + 1, true)
  lavaColumn(ctx, 148, 36 - ((geyser + 1) % 3) * 8, 8, h - 10, t + 1.4, true)

  for (let i = 0; i < 4; i += 1) {
    const ang = t * 1.6 + i * 1.6
    const sx = 118 + Math.round(Math.cos(ang) * 36)
    const sy = 58 + Math.round(Math.sin(ang) * 22)
    spirit(ctx, sx, sy, t, i)
  }

  risingBits(ctx, t, w, h, 24, '#ffe08a', 38, 12)
}

const DRAWERS = [
  drawWaitingRoom,
  drawLimbo,
  drawPaperwork,
  drawAshwood,
  drawMines,
  drawEmberCaverns,
  drawSauna,
  drawBrimstone,
  drawBoiler,
  drawObsidian,
  drawFoundry,
  drawCore,
]

export function drawHellBackdrop(
  ctx: CanvasRenderingContext2D,
  level: number,
  scene: SceneDraw,
) {
  const drawer = DRAWERS[Math.min(12, Math.max(1, level)) - 1]
  drawer(ctx, scene)
  if (!scene.reducedMotion && level >= 10) {
    const shift = Math.floor(scene.t * 8) % 2
    rect(ctx, 50 + shift, 0, 1, scene.h, 'rgba(255, 200, 80, 0.18)')
  }
}

export function drawHellElevator(ctx: CanvasRenderingContext2D, scene: SceneDraw) {
  drawElevator(ctx, scene)
}

export function drawHellLevel(
  ctx: CanvasRenderingContext2D,
  level: number,
  scene: SceneDraw,
) {
  drawHellBackdrop(ctx, level, scene)
  drawHellElevator(ctx, scene)
}
