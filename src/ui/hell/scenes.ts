import {
  BAT_SPRITE,
  BAT_SPRITE_B,
  CAGE16_PALETTE,
  CAGE16_SPRITE,
  EMBER16_PALETTE,
  EMBER16_SPRITE,
  GHOST_SPRITE,
  IMP16_PALETTE,
  IMP16_SPRITES,
  MINI_IMP,
  MINI_IMP_B,
  MINI_IMP_TOWEL,
  NPC_PALETTE,
  RAVEN_SPRITE,
} from '../pixel/sprites16'
import {
  ditherBand,
  ditherFill,
  drawSprite,
  drawText,
  fallingBits,
  fill,
  flame,
  glow,
  lavaColumn,
  rect,
  risingBits,
  shadedBox,
  shadedBricks,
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

function floorBand(ctx: CanvasRenderingContext2D, w: number, h: number, color: string, edge: string, dark: string) {
  rect(ctx, 0, h - 16, w, 16, color)
  rect(ctx, 0, h - 16, w, 2, edge)
  rect(ctx, 0, h - 4, w, 4, dark)
}

function torch(ctx: CanvasRenderingContext2D, x: number, y: number, t: number) {
  glow(ctx, x + 3, y + 2, 16, '#ff9a3a')
  rect(ctx, x + 2, y + 6, 3, 12, '#5c3a1a')
  rect(ctx, x, y + 4, 7, 4, '#c48a45')
  rect(ctx, x + 1, y + 5, 5, 1, '#f0c14a')
  flame(ctx, x + 1, y + 4, t, 9)
}

function spirit(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, delay: number) {
  const bob = Math.round(Math.sin(t * 2.4 + delay) * 3)
  drawSprite(ctx, EMBER16_SPRITE, EMBER16_PALETTE, x, y + bob)
  if (Math.floor(t * 8 + delay) % 2) rect(ctx, x + 6, y + bob - 1, 2, 1, '#fff4c2')
}

function walkImp(
  ctx: CanvasRenderingContext2D,
  t: number,
  y: number,
  w: number,
  speed: number,
  offset: number,
  towel = false,
) {
  const x = ((t * speed + offset) % (w + 24)) - 12
  const frame = Math.floor(t * 6 + offset) % 2
  const sprite = towel ? MINI_IMP_TOWEL : frame ? MINI_IMP_B : MINI_IMP
  drawSprite(ctx, sprite, NPC_PALETTE, Math.round(x), y)
}

function bat(ctx: CanvasRenderingContext2D, t: number, w: number, y: number, speed: number, offset: number) {
  const x = ((t * speed + offset) % (w + 20)) - 10
  const flap = Math.floor(t * 8 + offset) % 2
  drawSprite(ctx, flap ? BAT_SPRITE_B : BAT_SPRITE, NPC_PALETTE, Math.round(x), y + Math.round(Math.sin(t * 3 + offset) * 2))
}

function ghost(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, delay: number) {
  ctx.globalAlpha = 0.78
  drawSprite(ctx, GHOST_SPRITE, NPC_PALETTE, x, y + Math.round(Math.sin(t * 1.8 + delay) * 3))
  ctx.globalAlpha = 1
}

function chainHang(ctx: CanvasRenderingContext2D, x: number, length: number, t: number, swing = 0) {
  const sway = Math.round(Math.sin(t * 1.5 + swing) * 2)
  for (let y = 0; y < length; y += 4) {
    rect(ctx, x + sway, y, 4, 3, y % 8 === 0 ? '#d7dbe3' : '#6b7280')
    rect(ctx, x + 1 + sway, y + 1, 2, 1, '#1a0a08')
    rect(ctx, x + sway, y, 1, 3, '#9aa3b2')
  }
}

function stalactite(ctx: CanvasRenderingContext2D, x: number, len: number, color: string, tip: string) {
  rect(ctx, x, 0, 6, len, color)
  rect(ctx, x + 1, 0, 2, len, tip)
  rect(ctx, x + 1, len, 4, 4, color)
  rect(ctx, x + 2, len + 3, 2, 3, tip)
}

function chair(ctx: CanvasRenderingContext2D, x: number, y: number) {
  shadedBox(ctx, x, y, 22, 8, '#6b4423', '#c48a45', '#3a2418')
  rect(ctx, x + 2, y - 12, 4, 12, '#5c3a1a')
  rect(ctx, x + 16, y - 12, 4, 12, '#5c3a1a')
  rect(ctx, x + 2, y - 14, 18, 4, '#8b5a2b')
  rect(ctx, x + 3, y + 8, 3, 8, '#3a2418')
  rect(ctx, x + 16, y + 8, 3, 8, '#3a2418')
}

function foregroundSparks(ctx: CanvasRenderingContext2D, t: number, w: number, h: number, color: string) {
  risingBits(ctx, t, w, h, 18, color, 22, 3)
}

function drawElevator(ctx: CanvasRenderingContext2D, scene: SceneDraw) {
  const { t, mood, drop } = scene
  const sway = Math.round(Math.sin(t * 1.8) * 1)
  const bob = mood === 'happy'
    ? -Math.abs(Math.round(Math.sin(t * 10) * 4))
    : mood === 'tense'
      ? Math.round(Math.sin(t * 9) * 1)
      : Math.round(Math.sin(t * 3) * 1)
  const x = 8 + sway
  const y = 14 + drop
  const chainLen = 12 + drop

  for (let i = 0; i < chainLen; i += 1) {
    const cy = i * 3
    rect(ctx, x + 14, cy, 5, 3, i % 2 === 0 ? '#d7dbe3' : '#6b7280')
    rect(ctx, x + 15, cy + 1, 3, 1, '#1a0a08')
    rect(ctx, x + 14, cy, 1, 3, '#e8edf4')
  }

  drawSprite(ctx, CAGE16_SPRITE, CAGE16_PALETTE, x, y)

  const blink = mood === 'idle' && Math.floor(t * 1.4) % 7 === 0
  const sprite =
    mood === 'happy' ? IMP16_SPRITES.happy
      : mood === 'singed' ? IMP16_SPRITES.singed
        : mood === 'tense' ? IMP16_SPRITES.tense
          : blink ? IMP16_SPRITES.blink
            : IMP16_SPRITES.idle
  drawSprite(ctx, sprite, IMP16_PALETTE, x + 4, y + 7 + bob)

  if (mood === 'tense') {
    const sweatY = y + 6 + Math.floor((t * 8) % 7)
    rect(ctx, x + 26, sweatY, 2, 3, '#7ec8ff')
    rect(ctx, x + 26, sweatY + 3, 1, 1, '#b9e3ff')
  }
  if (mood === 'happy') {
    const spark = Math.floor(t * 12) % 4
    rect(ctx, x + 1, y + 6 + spark, 2, 2, '#fff4c2')
    rect(ctx, x + 30, y + 10 - spark, 2, 2, '#ffe08a')
    rect(ctx, x + 16, y + 2, 1, 1, '#ffffff')
  }
  if (mood === 'singed') {
    const puff = Math.floor(t * 6) % 6
    rect(ctx, x + 10, y + 2 - puff, 3, 3, '#c8c0b4')
    rect(ctx, x + 18, y - puff, 3, 2, '#9a9488')
    rect(ctx, x + 8, y + 5 - puff, 2, 2, '#efe8dc')
  }

  const sign = 'DEEPER!'
  const signW = textWidth(sign) + 8
  const signX = x + 16 - Math.floor(signW / 2)
  const signY = y + 25
  rect(ctx, signX, signY, signW, 10, '#1a0a08')
  rect(ctx, signX + 1, signY + 1, signW - 2, 8, '#8b5a2b')
  rect(ctx, signX + 1, signY + 1, signW - 2, 1, '#c48a45')
  drawText(ctx, sign, signX + 4, signY + 3, '#f3e2b8')
}

function drawWaitingRoom(ctx: CanvasRenderingContext2D, scene: SceneDraw) {
  const { t, w, h } = scene
  shadedBricks(ctx, w, h, { mortar: '#7a5a38', mid: '#c4a06a', light: '#e0c48a', dark: '#8a6840', soot: '#6b4a2a', brickW: 12, brickH: 8 })
  rect(ctx, 0, 0, w, 12, '#5c3a1a')
  ditherBand(ctx, 0, 12, w, 5, '#6b4a2a', '#8a6840')
  for (let x = 48; x < w; x += 36) {
    rect(ctx, x, 0, 8, 14, '#3a2418')
    rect(ctx, x + 2, 0, 2, 14, '#8b5a2b')
  }

  for (let y = h - 36; y < h; y += 8) {
    for (let x = 0; x < w; x += 8) {
      const light = ((x + y) / 8) % 2 === 0
      rect(ctx, x, y, 8, 8, light ? '#c4a06a' : '#8b5a2b')
      rect(ctx, x, y, 8, 1, light ? '#e0c48a' : '#c4a06a')
      rect(ctx, x, y + 7, 8, 1, '#5c3a1a')
    }
  }

  torch(ctx, 54, 20, t)
  torch(ctx, 248, 20, t + 0.5)
  torch(ctx, 150, 18, t + 1.1)

  const blink = Math.floor(t * 2) % 2
  shadedBox(ctx, 78, 58, 100, 32, '#1a0a08', '#3a2418', '#0c0604')
  rect(ctx, 82, 62, 92, 24, blink ? '#f3e2b8' : '#efe0b4')
  drawText(ctx, 'NOW SERVING', 92, 66, '#9a3412')
  drawText(ctx, '#666', 112, 75, '#c2410c', 2)

  chair(ctx, 78, 104)
  chair(ctx, 108, 104)
  chair(ctx, 138, 104)
  ghost(ctx, 82, 86, t, 0.2)
  ghost(ctx, 112, 88, t, 1.1)
  ghost(ctx, 142, 84, t, 2.0)

  shadedBox(ctx, 186, 96, 52, 22, '#6b4423', '#c48a45', '#3a2418')
  rect(ctx, 190, 90, 20, 10, '#8b5a2b')
  rect(ctx, 214, 92, 16, 6, '#f3e2b8')
  rect(ctx, 216, 94, 10, 1, '#9a3412')
  drawSprite(ctx, MINI_IMP, NPC_PALETTE, 198, 78)
  rect(ctx, 228, 100, 6, 4, '#c2410c')

  rect(ctx, 252, 108, 12, 18, '#5c3a1a')
  rect(ctx, 250, 100, 16, 10, '#3d6b32')
  rect(ctx, 254, 92, 4, 10, '#2a4a22')
  rect(ctx, 256, 88, 8, 5, '#6b8a3a')
  rect(ctx, 258, 90, 2, 2, '#c4a06a')

  rect(ctx, 58, 112, 10, 14, '#5c3a1a')
  rect(ctx, 56, 106, 14, 8, '#3d6b32')
  rect(ctx, 60, 100, 4, 8, '#2a4a22')

  walkImp(ctx, t * 0.35, 118, w, 7, 80)
  chainHang(ctx, 44, 36, t, 0.4)
  chainHang(ctx, 272, 28, t, 1.3)
  risingBits(ctx, t, w, h, 12, '#ffb347', 12, 2)
}

function drawLimbo(ctx: CanvasRenderingContext2D, scene: SceneDraw) {
  const { t, w, h } = scene
  fill(ctx, '#3a2228', w, h)
  shadedBricks(ctx, w, h, { mortar: '#3a2228', mid: '#7a4540', light: '#9a5a52', dark: '#5a322e', soot: '#2a1618', brickW: 12, brickH: 8 })
  ditherBand(ctx, 0, 0, w, 22, '#4a2c32', '#6b3a40')
  floorBand(ctx, w, h, '#3a2228', '#2a1618', '#1a0c10')

  for (const ax of [62, 128, 194]) {
    rect(ctx, ax, 40, 12, h - 56, '#6b3a32')
    rect(ctx, ax + 2, 40, 3, h - 56, '#8a4a3a')
    rect(ctx, ax + 40, 40, 12, h - 56, '#5a322e')
    rect(ctx, ax + 42, 40, 2, h - 56, '#8a4a3a')
    for (let i = 0; i < 22; i += 1) {
      const y = 40 - Math.round(Math.sin((i / 21) * Math.PI) * 18)
      rect(ctx, ax + i * 2, y, 4, 6, '#8a4a3a')
      rect(ctx, ax + i * 2, y, 4, 1, '#a06050')
    }
  }

  rect(ctx, 248, 52, 10, 70, '#5a322e')
  rect(ctx, 250, 52, 3, 70, '#8a4a3a')
  rect(ctx, 246, 48, 16, 6, '#6b3a32')
  rect(ctx, 252, 70, 8, 4, '#3a2228')

  chainHang(ctx, 92, 52, t, 0)
  chainHang(ctx, 160, 46, t, 1.2)
  chainHang(ctx, 226, 50, t, 0.6)
  torch(ctx, 88, 50, t)
  torch(ctx, 156, 44, t + 0.7)
  torch(ctx, 222, 48, t + 1.3)

  ghost(ctx, 108, 54, t, 0)
  ghost(ctx, 176, 66, t, 1.4)
  ghost(ctx, 230, 48, t, 2.2)
  ghost(ctx, 78, 78, t, 0.8)
  bat(ctx, t, w, 22, 28, 10)
  bat(ctx, t, w, 34, 22, 80)
  bat(ctx, t, w, 18, 18, 140)

  for (let i = 0; i < 10; i += 1) {
    const x = 56 + ((t * 10 + i * 28) % 220)
    const y = 26 + Math.round(Math.sin(t + i) * 6) + (i % 5) * 8
    ctx.globalAlpha = 0.5
    rect(ctx, x, y, 10, 3, '#d8c8c0')
    rect(ctx, x + 2, y - 1, 6, 1, '#efe8dc')
    ctx.globalAlpha = 1
  }

  rect(ctx, 0, h - 28, 18, 28, '#2a1618')
  rect(ctx, w - 16, h - 34, 16, 34, '#2a1618')
}

function drawPaperwork(ctx: CanvasRenderingContext2D, scene: SceneDraw) {
  const { t, w, h } = scene
  shadedBricks(ctx, w, h, { mortar: '#4a3018', mid: '#8a5a28', light: '#b07838', dark: '#6b4423', soot: '#3a2410', brickW: 12, brickH: 8 })
  floorBand(ctx, w, h, '#5c3a1a', '#3a2410', '#2a180c')

  for (const px of [70, 132, 194, 250]) {
    rect(ctx, px, 16, 8, 28, '#6b4423')
    rect(ctx, px + 2, 16, 2, 28, '#c48a45')
    rect(ctx, px - 4, 42, 16, 4, '#c2410c')
    rect(ctx, px + 8, 28, 28, 2, '#9a3412')
  }

  for (let stack = 0; stack < 4; stack += 1) {
    const sx = 78 + stack * 46
    for (let i = 0; i < 10; i += 1) {
      rect(ctx, sx, 118 - i * 4, 30, 4, i % 2 ? '#f3e2b8' : '#efe0b4')
      rect(ctx, sx + 2, 119 - i * 4, 22, 1, '#c4a06a')
      if (i === 9) rect(ctx, sx + 8, 116 - i * 4, 8, 2, '#c2410c')
    }
  }

  for (let i = 0; i < 7; i += 1) {
    const on = Math.floor(t * 3 + i) % 7 === 0
    rect(ctx, 78 + i * 28, 10, 12, 8, '#1a0a08')
    rect(ctx, 80 + i * 28, 12, 8, 4, on ? '#ff4d4d' : '#5a1818')
    glow(ctx, 84 + i * 28, 14, 8, on ? '#ff4d4d' : '#3a1010')
  }

  shadedBox(ctx, 246, 20, 26, 26, '#1a0a08', '#3a2418', '#0c0604')
  rect(ctx, 249, 23, 20, 20, '#f3e2b8')
  const hand = Math.floor(t * 2) % 12
  rect(ctx, 258, 32, 1, 7, '#1a0a08')
  rect(ctx, 258, 32, hand > 6 ? 6 : 4, 1, '#9a3412')

  walkImp(ctx, t, 118, w, 18, 20)
  walkImp(ctx, t, 118, w, 14, 90)
  walkImp(ctx, t, 118, w, 11, 160)
  rect(ctx, 168, 108, 12, 6, '#c2410c')
  rect(ctx, 170, 106, 8, 2, '#f0c14a')

  for (let i = 0; i < 6; i += 1) {
    const x = 80 + ((t * 16 + i * 34) % 190)
    const y = 36 + ((t * 10 + i * 11) % 50)
    rect(ctx, x, y, 8, 5, '#f3e2b8')
    rect(ctx, x + 1, y + 1, 5, 1, '#c4a06a')
  }
  risingBits(ctx, t, w, h, 18, '#ffb347', 18, 3)
}

function drawAshwood(ctx: CanvasRenderingContext2D, scene: SceneDraw) {
  const { t, w, h } = scene
  fill(ctx, '#120c0a', w, h)
  shadedBricks(ctx, w, h, { mortar: '#120c0a', mid: '#2a2018', light: '#3a2c22', dark: '#1a1410', soot: '#0c0806', brickW: 10, brickH: 7 })
  ditherBand(ctx, 0, 0, w, 20, '#1a100c', '#2a1810')
  floorBand(ctx, w, h, '#1a120e', '#0c0806', '#080604')

  for (let i = 0; i < 16; i += 1) {
    stalactite(ctx, 50 + i * 14, 10 + (i % 5) * 5, '#1a1410', '#2a2018')
  }

  for (const tx of [70, 128, 186, 240]) {
    rect(ctx, tx + 8, 52, 8, 74, '#2a1c14')
    rect(ctx, tx + 10, 52, 2, 74, '#3a281c')
    rect(ctx, tx, 42, 26, 12, '#1a120e')
    rect(ctx, tx - 8, 54, 18, 6, '#241810')
    rect(ctx, tx + 16, 60, 20, 5, '#241810')
    rect(ctx, tx + 4, 36, 16, 8, '#1a120e')
    drawSprite(ctx, RAVEN_SPRITE, NPC_PALETTE, tx + 12, 30)
  }

  for (const cx of [88, 146, 204, 252]) {
    const pulse = Math.floor(t * 4 + cx) % 2
    glow(ctx, cx + 10, h - 20, 14, '#ff7a1a')
    rect(ctx, cx, h - 22, 24, 10, '#3a2010')
    rect(ctx, cx + 2, h - 20, 20, 5, pulse ? '#ff7a1a' : '#c2410c')
    rect(ctx, cx + 8, h - 21, 6, 2, '#ffe08a')
  }

  fallingBits(ctx, t, w, h, 36, '#8a8078', 16, 4)
  fallingBits(ctx, t + 1, w, h, 18, '#c8c0b4', 11, 7)
  risingBits(ctx, t, w, h, 14, '#ff9a4a', 14, 5)
  rect(ctx, 0, h - 30, 16, 30, '#0c0806')
  rect(ctx, w - 14, h - 26, 14, 26, '#0c0806')
}

function drawMines(ctx: CanvasRenderingContext2D, scene: SceneDraw) {
  const { t, w, h } = scene
  shadedBricks(ctx, w, h, { mortar: '#1c140e', mid: '#3a2a1c', light: '#5a4030', dark: '#241810', soot: '#140e0a', brickW: 10, brickH: 7 })
  floorBand(ctx, w, h, '#2a1c12', '#140e0a', '#0c0806')

  rect(ctx, 48, 8, w - 48, 10, '#6b4423')
  rect(ctx, 48, 8, w - 48, 2, '#c48a45')
  for (const sx of [60, 116, 172, 228, 268]) {
    rect(ctx, sx, 8, 10, h - 26, '#5c3a1a')
    rect(ctx, sx + 2, 8, 3, h - 26, '#8b5a2b')
    rect(ctx, sx - 8, 46, 26, 6, '#6b4423')
  }

  for (let i = 0; i < 5; i += 1) {
    const swing = Math.round(Math.sin(t * 2 + i) * 3)
    const x = 78 + i * 40 + swing
    chainHang(ctx, x + 2, 24, t, i)
    rect(ctx, x, 34, 8, 10, '#c48a45')
    flame(ctx, x + 1, 34, t + i, 6)
  }

  for (let i = 0; i < 18; i += 1) {
    const glowOn = Math.floor(t * 5 + i) % 2
    const ox = 68 + (i * 17) % 200
    const oy = 56 + (i * 11) % 52
    rect(ctx, ox, oy, 5, 3, glowOn ? '#ff9a1a' : '#c2410c')
    if (i % 3 === 0) rect(ctx, ox + 2, oy + 1, 1, 1, '#ffe08a')
    if (i % 4 === 0) rect(ctx, ox + 1, oy - 1, 2, 2, '#9e1f1a')
  }

  rect(ctx, 0, h - 20, w, 2, '#6b7280')
  rect(ctx, 0, h - 14, w, 2, '#6b7280')
  for (let x = 8; x < w; x += 12) rect(ctx, x, h - 20, 2, 8, '#4b5563')

  const cartX = 56 + ((t * 22) % 200)
  shadedBox(ctx, cartX, h - 34, 32, 14, '#4b5563', '#9aa3b2', '#1a0a08')
  rect(ctx, cartX + 3, h - 31, 26, 6, '#6b7280')
  rect(ctx, cartX + 6, h - 36, 8, 5, '#ff7a1a')
  rect(ctx, cartX + 16, h - 35, 6, 4, '#c2410c')
  rect(ctx, cartX + 4, h - 20, 6, 6, '#1a0a08')
  rect(ctx, cartX + 22, h - 20, 6, 6, '#1a0a08')
  rect(ctx, cartX + 5, h - 19, 4, 4, '#6b7280')
  rect(ctx, cartX + 23, h - 19, 4, 4, '#6b7280')

  walkImp(ctx, t, 118, w, 12, 30)
  walkImp(ctx, t, 118, w, 10, 140)
  rect(ctx, 92, 120, 10, 3, '#c48a45')
  rect(ctx, 188, 122, 8, 2, '#9aa3b2')
}

function drawEmberCaverns(ctx: CanvasRenderingContext2D, scene: SceneDraw) {
  const { t, w, h } = scene
  shadedBricks(ctx, w, h, { mortar: '#120c12', mid: '#2a1c24', light: '#3e2c36', dark: '#1a1218', soot: '#0c080c', brickW: 10, brickH: 10 })
  ditherBand(ctx, 0, 0, w, 18, '#1a1018', '#2a1820')
  floorBand(ctx, w, h, '#1a1014', '#0c080a', '#080608')

  for (let i = 0; i < 10; i += 1) stalactite(ctx, 64 + i * 20, 12 + (i % 4) * 6, '#1a1218', '#3e2c36')

  lavaColumn(ctx, 74, 48, 16, h - 16, t)
  lavaColumn(ctx, 112, 26, 18, h - 16, t + 0.3)
  lavaColumn(ctx, 158, 14, 22, h - 16, t + 0.6)
  lavaColumn(ctx, 208, 34, 18, h - 16, t + 0.2)
  lavaColumn(ctx, 250, 42, 16, h - 16, t + 0.9)

  for (const sx of [92, 140, 188, 232, 268]) {
    rect(ctx, sx, h - 32, 8, 16, '#3a2830')
    rect(ctx, sx + 2, h - 36, 4, 6, '#ff7a1a')
    rect(ctx, sx + 1, h - 28, 6, 2, '#5a3840')
    glow(ctx, sx + 4, h - 28, 10, '#ff7a1a')
  }

  spirit(ctx, 96, 22, t, 0)
  spirit(ctx, 184, 34, t, 1.2)
  spirit(ctx, 138, 62, t, 2.1)
  spirit(ctx, 232, 26, t, 0.7)
  spirit(ctx, 78, 70, t, 1.8)

  risingBits(ctx, t, w, h, 22, '#ffb347', 20, 5)
  risingBits(ctx, t, w, h, 10, '#ffe08a', 26, 8)
}

function drawSauna(ctx: CanvasRenderingContext2D, scene: SceneDraw) {
  const { t, w, h } = scene
  shadedBricks(ctx, w, h, { mortar: '#2e2c12', mid: '#6a6428', light: '#8a8438', dark: '#4a4818', soot: '#222010', brickW: 12, brickH: 8 })
  floorBand(ctx, w, h, '#3a3818', '#222010', '#161408')

  rect(ctx, 52, 16, w - 60, 6, '#6b7280')
  rect(ctx, 52, 16, w - 60, 2, '#d7dbe3')
  for (const px of [80, 140, 200, 250]) {
    rect(ctx, px, 16, 8, 18, '#6b7280')
    rect(ctx, px + 2, 16, 2, 18, '#d7dbe3')
  }

  for (const vx of [78, 148, 218]) {
    shadedBox(ctx, vx, h - 40, 22, 24, '#3a3818', '#8a8438', '#161408')
    rect(ctx, vx + 5, h - 36, 12, 8, '#1a1808')
    for (let i = 0; i < 9; i += 1) {
      const y = h - 44 - ((t * 20 + i * 9 + vx) % 56)
      const x = vx + 4 + Math.round(Math.sin(t * 3 + i) * 5)
      ctx.globalAlpha = 0.72
      rect(ctx, x, y, 10, 5, '#d8e8a0')
      rect(ctx, x + 2, y - 3, 6, 3, '#eef6c8')
      ctx.globalAlpha = 1
    }
  }

  for (const px of [100, 176]) {
    const bubble = Math.floor(t * 5 + px) % 4
    ditherFill(ctx, px, h - 28, 42, 14, '#6a7a20', '#8a9a28')
    rect(ctx, px + 2, h - 26, 38, 8, '#c4d44a')
    rect(ctx, px + 4, h - 24, 34, 2, '#eef6c8')
    rect(ctx, px + 10 + bubble * 5, h - 30, 5, 5, '#eef6c8')
    rect(ctx, px + 24, h - 32, 3, 3, '#d8e8a0')
  }

  shadedBox(ctx, 64, 100, 54, 8, '#8b5a2b', '#c48a45', '#5c3a1a')
  rect(ctx, 68, 108, 6, 14, '#5c3a1a')
  rect(ctx, 108, 108, 6, 14, '#5c3a1a')
  shadedBox(ctx, 198, 100, 54, 8, '#8b5a2b', '#c48a45', '#5c3a1a')
  rect(ctx, 202, 108, 6, 14, '#5c3a1a')
  rect(ctx, 242, 108, 6, 14, '#5c3a1a')
  walkImp(ctx, t * 0.5, 108, w, 7, 50, true)
  walkImp(ctx, t * 0.4, 108, w, 6, 160, true)
  rect(ctx, 128, 112, 10, 4, '#efe8dc')
  rect(ctx, 168, 114, 8, 3, '#efe8dc')

  const drip = Math.floor(t * 6) % 12
  rect(ctx, 118, 24 + drip, 2, 4, '#9ad0e8')
  rect(ctx, 188, 24 + ((drip + 5) % 12), 2, 4, '#9ad0e8')
  rect(ctx, 236, 24 + ((drip + 8) % 12), 2, 3, '#9ad0e8')
}

function drawBrimstone(ctx: CanvasRenderingContext2D, scene: SceneDraw) {
  const { t, w, h } = scene
  fill(ctx, '#2a0c10', w, h)
  shadedBricks(ctx, w, h, { mortar: '#1a080c', mid: '#4a1820', light: '#6a2830', dark: '#2a0c12', soot: '#120608', brickW: 10, brickH: 8 })
  rect(ctx, 46, 0, 26, h, '#3a1016')
  rect(ctx, 50, 0, 5, h, '#5a1820')
  rect(ctx, 48, 20, 8, 18, '#2a0c12')
  rect(ctx, w - 32, 0, 32, h, '#3a1016')
  rect(ctx, w - 28, 0, 5, h, '#5a1820')
  floorBand(ctx, w, h, '#1a080c', '#0c0406', '#080204')

  lavaColumn(ctx, 84, 8, 28, h - 16, t, true)
  lavaColumn(ctx, 136, 2, 34, h - 16, t + 0.4, true)
  lavaColumn(ctx, 196, 12, 30, h - 16, t + 0.8, true)
  lavaColumn(ctx, 246, 6, 24, h - 16, t + 0.2, true)

  for (let i = 0; i < 8; i += 1) {
    const foam = Math.floor(t * 10 + i) % 3
    rect(ctx, 88 + i * 22, h - 22 - foam, 6, 3, '#ffe08a')
    rect(ctx, 92 + i * 22, h - 26, 2, 2, '#fff4c2')
  }

  rect(ctx, 68, 76, 196, 10, '#3a1016')
  rect(ctx, 68, 76, 196, 2, '#6a2830')
  rect(ctx, 84, 86, 10, 32, '#2a0c10')
  rect(ctx, 232, 86, 10, 32, '#2a0c10')
  rect(ctx, 150, 86, 8, 28, '#2a0c10')

  risingBits(ctx, t, w, h, 26, '#ffb347', 28, 6)
  risingBits(ctx, t, w, h, 12, '#ffe08a', 34, 9)
  spirit(ctx, 118, 42, t, 0.6)
  spirit(ctx, 210, 50, t, 1.7)
  bat(ctx, t, w, 20, 30, 20)
  bat(ctx, t, w, 32, 22, 90)
}

function drawBoiler(ctx: CanvasRenderingContext2D, scene: SceneDraw) {
  const { t, w, h } = scene
  fill(ctx, '#1a1c20', w, h)
  shadedBricks(ctx, w, h, { mortar: '#101214', mid: '#2a2e34', light: '#3e444c', dark: '#1c2026', soot: '#0a0c0e', brickW: 10, brickH: 7 })
  floorBand(ctx, w, h, '#141618', '#0a0c0e', '#060708')

  rect(ctx, 52, 18, w - 58, 12, '#8a7040')
  rect(ctx, 52, 20, w - 58, 2, '#d4b46a')
  rect(ctx, 52, 54, w - 58, 12, '#8a7040')
  rect(ctx, 52, 56, w - 58, 2, '#d4b46a')
  rect(ctx, 52, 88, w - 58, 10, '#6b5a30')
  for (const px of [72, 124, 176, 228, 264]) {
    rect(ctx, px, 18, 12, 96, '#6b7280')
    rect(ctx, px + 2, 18, 3, 96, '#d7dbe3')
    rect(ctx, px + 8, 18, 2, 96, '#4b5563')
  }
  for (let x = 56; x < w; x += 12) {
    rect(ctx, x, 22, 3, 3, '#f0c14a')
    rect(ctx, x, 58, 3, 3, '#f0c14a')
    rect(ctx, x, 91, 3, 3, '#c48a45')
  }

  shadedBox(ctx, 246, 32, 22, 22, '#1a0a08', '#4b5563', '#0c0604')
  rect(ctx, 249, 35, 16, 16, '#d7dbe3')
  const needle = Math.floor(t * 3) % 8
  rect(ctx, 256, 42, 1, 6, '#c2410c')
  rect(ctx, 256, 42, needle - 3, 1, '#c2410c')
  shadedBox(ctx, 70, 34, 18, 18, '#1a0a08', '#4b5563', '#0c0604')
  rect(ctx, 73, 37, 12, 12, '#d7dbe3')
  rect(ctx, 78, 42, 1, 5, '#c2410c')

  for (const fx of [92, 148, 204]) {
    const pulse = 8 + Math.floor((Math.sin(t * 8 + fx) + 1) * 5)
    glow(ctx, fx + 12, h - 24, 18, '#ff7a1a')
    rect(ctx, fx, h - 38, 24, 24, '#1a0a08')
    rect(ctx, fx + 2, h - 36, 20, 20, '#3a2010')
    for (let i = 0; i < 5; i += 1) rect(ctx, fx + 3, h - 34 + i * 4, 18, 1, '#6b4423')
    flame(ctx, fx + 8, h - 36, t + fx, pulse)
  }

  const jet = Math.floor(t * 6) % 2
  if (jet) {
    rect(ctx, 86, 30, 6, 14, '#ff7a1a')
    rect(ctx, 146, 66, 6, 16, '#ffb347')
    ctx.globalAlpha = 0.65
    rect(ctx, 198, 30, 12, 7, '#d8e8a0')
    rect(ctx, 230, 66, 10, 6, '#eef6c8')
    ctx.globalAlpha = 1
  }

  walkImp(ctx, t, 118, w, 11, 40)
  walkImp(ctx, t, 118, w, 9, 150)
  rect(ctx, 168, 116, 12, 3, '#c48a45')
  rect(ctx, 176, 112, 3, 8, '#9aa3b2')
}

function drawObsidian(ctx: CanvasRenderingContext2D, scene: SceneDraw) {
  const { t, w, h } = scene
  fill(ctx, '#120818', w, h)
  shadedBricks(ctx, w, h, { mortar: '#0c0610', mid: '#221428', light: '#342040', dark: '#160c1c', soot: '#08040c', brickW: 10, brickH: 9 })
  ditherBand(ctx, 0, 0, w, 18, '#1a0c22', '#2a1438')
  floorBand(ctx, w, h, '#160c1c', '#0a0610', '#06040a')

  const crystals = [
    [64, 50, 12, 80],
    [96, 26, 16, 104],
    [136, 36, 18, 94],
    [178, 16, 16, 114],
    [216, 32, 14, 98],
    [248, 22, 14, 108],
    [272, 42, 12, 88],
  ] as const
  for (const [x, top, cw, ch] of crystals) {
    const shimmer = Math.floor(t * 7 + x) % 3 === 0 ? 1 : 0
    rect(ctx, x + shimmer, top, cw, ch, '#2a1840')
    rect(ctx, x + 2 + shimmer, top + 4, 3, ch - 12, '#6b4a9a')
    rect(ctx, x + cw - 4 + shimmer, top + 8, 2, ch - 18, '#c084e8')
    rect(ctx, x + 3, top - 8, cw - 4, 10, '#3a2458')
    rect(ctx, x + 5, top - 10, cw - 8, 3, '#8a62c4')
    rect(ctx, x + 1, top + 2, cw - 2, 1, '#f0a0ff')
  }

  if (Math.floor(t * 5) % 3 === 0) {
    rect(ctx, 112, 26, 20, 2, '#f0a0ff')
    rect(ctx, 128, 28, 2, 16, '#ff9a4a')
    rect(ctx, 130, 42, 18, 2, '#f0a0ff')
    rect(ctx, 190, 20, 16, 2, '#ffe08a')
    rect(ctx, 204, 22, 2, 12, '#f0a0ff')
  }

  for (let i = 0; i < 6; i += 1) {
    const y = 38 + i * 14 + Math.round(Math.sin(t + i) * 3)
    rect(ctx, 78 + i * 32, y, 12, 12, '#3a2458')
    rect(ctx, 80 + i * 32, y + 2, 8, 8, '#c084e8')
    rect(ctx, 82 + i * 32, y + 4, 3, 3, '#f0a0ff')
  }

  risingBits(ctx, t, w, h, 28, '#ff9a4a', 36, 8)
  risingBits(ctx, t, w, h, 12, '#ffe08a', 42, 11)
}

function drawFoundry(ctx: CanvasRenderingContext2D, scene: SceneDraw) {
  const { t, w, h } = scene
  shadedBricks(ctx, w, h, { mortar: '#1a0c08', mid: '#3a2418', light: '#5a3824', dark: '#24140c', soot: '#100804', brickW: 10, brickH: 7 })
  floorBand(ctx, w, h, '#2a140c', '#140804', '#0c0604')

  for (const vx of [78, 140, 202]) {
    const tip = Math.round(Math.sin(t * 1.6 + vx) * 3)
    shadedBox(ctx, vx, 36 + tip, 34, 36, '#2a2018', '#6b4423', '#1a0a08')
    rect(ctx, vx + 3, 40 + tip, 28, 8, '#1a0a08')
    rect(ctx, vx + 5, 42 + tip, 24, 3, '#ffb347')
    lavaColumn(ctx, vx + 12, 52 + tip, 10, h - 16, t + vx, true)
    const pour = Math.floor(t * 8 + vx) % 2
    rect(ctx, vx + 13, 48 + tip, 8, 8 + pour, '#ffe08a')
    glow(ctx, vx + 17, 56, 14, '#ffb347')
  }

  rect(ctx, 56, h - 22, w - 56, 10, '#ff7a1a')
  rect(ctx, 56, h - 20, w - 56, 3, '#ffe08a')

  const gear = Math.floor(t * 4) % 4
  rect(ctx, 248, 24, 26, 26, '#6b7280')
  rect(ctx, 254, 30, 14, 14, '#1a0a08')
  rect(ctx, 256 + (gear % 2), 20, 6, 8, '#9aa3b2')
  rect(ctx, 244, 32 + (gear % 2), 6, 6, '#9aa3b2')
  rect(ctx, 268, 34, 8, 6, '#4b5563')
  chainHang(ctx, 242, 40, t, 0.8)
  chainHang(ctx, 64, 34, t, 1.4)

  shadedBox(ctx, 92, 112, 32, 12, '#4b5563', '#9aa3b2', '#1a0a08')
  rect(ctx, 98, 106, 22, 8, '#6b7280')
  glow(ctx, 108, 110, 12, '#ffb347')
  shadedBox(ctx, 168, 114, 28, 10, '#4b5563', '#9aa3b2', '#1a0a08')
  rect(ctx, 174, 108, 18, 8, '#6b7280')

  for (let i = 0; i < 20; i += 1) {
    const x = 64 + ((t * 32 + i * 17) % 210)
    const y = 22 + ((t * 24 + i * 11) % 86)
    rect(ctx, x, y, 1, 1, i % 2 ? '#ffe08a' : '#ffb347')
    if (i % 4 === 0) rect(ctx, x + 1, y - 1, 1, 1, '#fff4c2')
  }
  walkImp(ctx, t, 118, w, 10, 70)
}

function drawCore(ctx: CanvasRenderingContext2D, scene: SceneDraw) {
  const { t, w, h } = scene
  fill(ctx, '#2a0808', w, h)
  shadedBricks(ctx, w, h, { mortar: '#140404', mid: '#3a1010', light: '#5a1810', dark: '#220808', soot: '#0c0202', brickW: 10, brickH: 8 })
  floorBand(ctx, w, h, '#ff4d1a', '#9e1f1a', '#6a1810')

  const pulse = 26 + Math.round(Math.sin(t * 3) * 5)
  const cx = 168
  const cy = 70
  glow(ctx, cx, cy, 42, '#ff9a3a')
  rect(ctx, cx - pulse - 6, cy - pulse + 10, pulse * 2 + 12, pulse * 2 - 20, '#9e1f1a')
  rect(ctx, cx - pulse, cy - pulse + 6, pulse * 2, pulse * 2 - 12, '#ff7a1a')
  rect(ctx, cx - pulse + 8, cy - pulse, pulse * 2 - 16, pulse * 2, '#ff7a1a')
  rect(ctx, cx - 16, cy - 16, 32, 32, '#ffe08a')
  rect(ctx, cx - 10, cy - 10, 20, 20, '#fff4c2')
  rect(ctx, cx - 5, cy - 5, 10, 10, '#ffffff')

  lavaColumn(ctx, 74, 18, 14, h - 16, t, true)
  lavaColumn(ctx, 252, 14, 16, h - 16, t + 0.5, true)

  const geyser = Math.floor(t * 4) % 3
  lavaColumn(ctx, 108, 42 - geyser * 12, 12, h - 16, t + 1, true)
  lavaColumn(ctx, 216, 38 - ((geyser + 1) % 3) * 12, 12, h - 16, t + 1.4, true)
  lavaColumn(ctx, 160, 88 - ((geyser + 2) % 3) * 8, 10, h - 16, t + 0.7, true)

  for (const px of [88, 128, 188, 228, 258]) {
    rect(ctx, px, 110, 30, 10, '#2a1010')
    rect(ctx, px + 2, 108, 26, 3, '#5a1810')
    rect(ctx, px + 4, 118, 22, 2, '#1a0808')
  }

  for (let i = 0; i < 7; i += 1) {
    const ang = t * 1.6 + i * 0.9
    const sx = 168 + Math.round(Math.cos(ang) * 52)
    const sy = 66 + Math.round(Math.sin(ang) * 28)
    spirit(ctx, sx, sy, t, i)
  }

  risingBits(ctx, t, w, h, 36, '#ffe08a', 40, 12)
  risingBits(ctx, t, w, h, 20, '#ffb347', 34, 15)
  fallingBits(ctx, t, w, h, 12, '#ff7a1a', 18, 9)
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
  if (!scene.reducedMotion) foregroundSparks(ctx, scene.t, scene.w, scene.h, level >= 8 ? '#ffe08a' : '#ffb347')
  if (!scene.reducedMotion && level >= 10) {
    const shift = Math.floor(scene.t * 8) % 2
    rect(ctx, 70 + shift, 0, 1, scene.h, 'rgba(255, 200, 80, 0.18)')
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
