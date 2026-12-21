import {
  ditherBand,
  flame,
  fogBank,
  gothicArch,
  haze,
  lavaFall,
  particles,
  pillar,
  radialLight,
  rect,
  skyGradient,
} from './pixel'

export type ImpMood = 'idle' | 'tense' | 'happy' | 'singed' | 'descend'

export type SceneDraw = {
  t: number
  w: number
  h: number
  level: number
  mood: ImpMood
  drop: number
  reducedMotion: boolean
}

function ground(ctx: CanvasRenderingContext2D, w: number, h: number, top: string, bottom: string) {
  const gradient = ctx.createLinearGradient(0, h - 36, 0, h)
  gradient.addColorStop(0, top)
  gradient.addColorStop(1, bottom)
  ctx.fillStyle = gradient
  ctx.fillRect(0, h - 36, w, 36)
}

function brazier(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, scale = 1) {
  radialLight(ctx, x + 8, y - 6, 46 * scale, 'rgba(255, 154, 58, 0.38)')
  rect(ctx, x + 5, y + 10, 6, 18 * scale, '#3a2418')
  rect(ctx, x, y + 6, 16, 8, '#6b4423')
  rect(ctx, x + 1, y + 6, 14, 2, '#c4a06a')
  flame(ctx, x + 4, y + 6, t + x, 16 * scale, true)
}

function chain(ctx: CanvasRenderingContext2D, x: number, length: number, t: number, swing = 0) {
  const sway = Math.sin(t * 1.4 + swing) * 3
  for (let y = 0; y < length; y += 7) {
    ctx.strokeStyle = y % 14 === 0 ? '#c5cdd8' : '#6b7280'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.ellipse(x + sway, y + 4, 4, 5, 0, 0, Math.PI * 2)
    ctx.stroke()
  }
}

function bannerCloth(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, color: string) {
  const wave = Math.sin(t * 3 + x) * 6
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.quadraticCurveTo(x + 10 + wave, y + 18, x + 4, y + 42)
  ctx.lineTo(x + 22, y + 38)
  ctx.quadraticCurveTo(x + 28 + wave, y + 16, x + 24, y)
  ctx.closePath()
  ctx.fill()
  rect(ctx, x - 2, y - 4, 28, 4, '#3a2418')
}

function wyvern(ctx: CanvasRenderingContext2D, t: number, w: number, y: number, speed: number, offset: number) {
  const x = ((t * speed + offset) % (w + 60)) - 30
  const flap = Math.sin(t * 8 + offset) * 8
  ctx.fillStyle = '#12080c'
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.quadraticCurveTo(x + 16, y - 10 - flap, x + 28, y)
  ctx.quadraticCurveTo(x + 16, y + 4, x, y)
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(x + 10, y)
  ctx.lineTo(x + 22, y + 3)
  ctx.lineTo(x + 12, y + 6)
  ctx.fill()
}

function drawReliquary(ctx: CanvasRenderingContext2D, scene: SceneDraw) {
  const { t, mood, drop, level } = scene
  const heat = (level - 1) / 11
  const shake = mood === 'tense' || mood === 'descend' ? 1.6 + heat * 2.4 : 0.6 + heat * 1.4
  const sway = Math.sin(t * (2.2 + heat * 3)) * shake
  const x = 18 + sway
  const y = 28 + drop
  const glow = mood === 'happy' ? '#ffe08a' : mood === 'singed' ? '#ff3b3b' : `rgba(255, ${160 - heat * 40}, 70, ${0.28 + heat * 0.35})`

  chain(ctx, x + 22, 26 + drop, t * (1 + heat), 0.2)
  radialLight(ctx, x + 22, y + 28, 34 + heat * 28 + (mood === 'happy' ? 16 : 0), glow)

  ctx.fillStyle = '#2a241c'
  ctx.beginPath()
  ctx.moveTo(x + 8, y + 18)
  ctx.lineTo(x + 8, y + 46)
  ctx.lineTo(x + 36, y + 46)
  ctx.lineTo(x + 36, y + 18)
  ctx.quadraticCurveTo(x + 36, y + 4, x + 22, y + 2)
  ctx.quadraticCurveTo(x + 8, y + 4, x + 8, y + 18)
  ctx.fill()
  ctx.strokeStyle = '#c4a06a'
  ctx.lineWidth = 2
  ctx.stroke()

  ctx.strokeStyle = '#8a7040'
  ctx.lineWidth = 1.5
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath()
    ctx.moveTo(x + 12 + i * 6, y + 16)
    ctx.lineTo(x + 12 + i * 6, y + 44)
    ctx.stroke()
  }

  const soulH = 16 + heat * 10 + Math.sin(t * 7) * 2
  const soul = mood === 'happy' ? '#fff4c2' : mood === 'singed' ? '#ff6b6b' : '#ffd27a'
  ctx.fillStyle = soul
  ctx.beginPath()
  ctx.moveTo(x + 22, y + 40)
  ctx.quadraticCurveTo(x + 14, y + 40 - soulH * 0.5, x + 22, y + 40 - soulH)
  ctx.quadraticCurveTo(x + 30, y + 40 - soulH * 0.5, x + 22, y + 40)
  ctx.fill()
  ctx.fillStyle = '#fff8e0'
  ctx.beginPath()
  ctx.ellipse(x + 22, y + 34, 3, 5, 0, 0, Math.PI * 2)
  ctx.fill()

  if (mood === 'singed') {
    ctx.strokeStyle = '#ff4d4d'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(x + 14, y + 20)
    ctx.lineTo(x + 20, y + 30)
    ctx.lineTo(x + 16, y + 40)
    ctx.stroke()
    radialLight(ctx, x + 22, y + 28, 40, 'rgba(255, 40, 40, 0.35)')
  }
  if (mood === 'happy') {
    radialLight(ctx, x + 22, y + 24, 48, 'rgba(255, 220, 120, 0.45)')
  }

  rect(ctx, x + 6, y + 46, 32, 6, '#1a120c')
  rect(ctx, x + 8, y + 47, 28, 2, '#c4a06a')
}

function drawAshenThreshold(ctx: CanvasRenderingContext2D, scene: SceneDraw) {
  const { t, w, h } = scene
  skyGradient(ctx, w, h, [[0, '#1a1420'], [0.45, '#3a2a28'], [1, '#1a100c']])
  radialLight(ctx, 240, 70, 160, 'rgba(180, 140, 90, 0.12)')

  gothicArch(ctx, 150, 28, 180, 170, '#2a2420', '#0c0a10')
  gothicArch(ctx, 168, 42, 144, 156, '#3a322c', '#141018')
  ctx.fillStyle = 'rgba(180, 210, 190, 0.18)'
  ctx.fillRect(186, 70, 108, 130)
  haze(ctx, w, 90, 70, 'rgba(190, 200, 190, 0.16)')

  pillar(ctx, 118, 70, 22, 140, '#3a322c', '#6a5a4a', '#1a1410')
  pillar(ctx, 340, 70, 22, 140, '#3a322c', '#6a5a4a', '#1a1410')
  brazier(ctx, 128, 150, t)
  brazier(ctx, 348, 150, t + 0.7)

  fogBank(ctx, t, w, 168, 'rgba(180, 186, 180, 0.12)', 8)
  fogBank(ctx, t * 0.7, w, 190, 'rgba(140, 130, 120, 0.16)', 6)
  ground(ctx, w, h, '#2a221c', '#100c0a')
  particles(ctx, t, w, h, 42, '#c8b8a0', 14, false, 3)
}

function drawBridge(ctx: CanvasRenderingContext2D, scene: SceneDraw) {
  const { t, w, h } = scene
  skyGradient(ctx, w, h, [[0, '#1a0c14'], [0.5, '#3a1420'], [1, '#6a1810']])
  radialLight(ctx, 240, 210, 180, 'rgba(255, 70, 30, 0.28)')

  ctx.fillStyle = '#1a1014'
  ctx.beginPath()
  ctx.moveTo(0, 150)
  ctx.lineTo(70, 138)
  ctx.lineTo(120, 156)
  ctx.lineTo(200, 132)
  ctx.lineTo(250, 150)
  ctx.lineTo(330, 128)
  ctx.lineTo(400, 148)
  ctx.lineTo(480, 136)
  ctx.lineTo(480, 188)
  ctx.lineTo(0, 188)
  ctx.fill()
  rect(ctx, 0, 148, w, 6, '#4a3030')

  for (const x of [40, 150, 280, 400]) {
    ctx.fillStyle = '#2a1c1c'
    ctx.fillRect(x, 150, 16, 50)
    ctx.fillStyle = '#5a3830'
    ctx.fillRect(x + 2, 150, 3, 50)
  }

  bannerCloth(ctx, 86, 70, t, '#8a1820')
  bannerCloth(ctx, 210, 62, t + 1, '#6a1018')
  bannerCloth(ctx, 340, 74, t + 2, '#8a1820')
  chain(ctx, 120, 90, t, 0)
  chain(ctx, 300, 100, t, 1.4)
  chain(ctx, 430, 80, t, 0.7)

  wyvern(ctx, t, w, 48, 26, 10)
  wyvern(ctx, t, w, 70, 18, 160)
  haze(ctx, w, 150, 50, 'rgba(255, 80, 40, 0.12)')
  ground(ctx, w, h, '#2a1410', '#120808')
  particles(ctx, t, w, h, 28, '#ffb347', 18, true, 4)
}

function drawCatacombs(ctx: CanvasRenderingContext2D, scene: SceneDraw) {
  const { t, w, h } = scene
  skyGradient(ctx, w, h, [[0, '#0c1018'], [0.55, '#161820'], [1, '#0a0c10']])
  for (const x of [70, 170, 270, 370]) gothicArch(ctx, x, 24, 70, 170, '#2a2c34', '#0c0e14')
  gothicArch(ctx, 40, 48, 400, 180, '#1c1e26')

  for (const [x, y] of [[110, 70], [210, 58], [310, 74], [400, 66]] as const) {
    const pulse = 0.35 + Math.sin(t * 2 + x) * 0.1
    radialLight(ctx, x, y, 36, `rgba(140, 190, 255, ${pulse})`)
    rect(ctx, x - 3, y, 6, 16, '#8aa0b8')
    ctx.fillStyle = '#dce8ff'
    ctx.beginPath()
    ctx.ellipse(x, y - 2, 4, 6, 0, 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.fillStyle = 'rgba(8, 8, 12, 0.72)'
  ctx.beginPath()
  ctx.moveTo(390, 200)
  ctx.lineTo(404, 92)
  ctx.quadraticCurveTo(418, 70, 430, 96)
  ctx.lineTo(448, 200)
  ctx.fill()
  ctx.fillStyle = '#0a0a10'
  ctx.beginPath()
  ctx.ellipse(418, 88, 12, 14, 0, 0, Math.PI * 2)
  ctx.fill()

  for (let i = 0; i < 8; i += 1) {
    const x = 80 + i * 42
    const y = 150 - ((t * 16 + i * 20) % 90)
    ctx.fillStyle = 'rgba(180, 210, 255, 0.35)'
    ctx.beginPath()
    ctx.ellipse(x, y, 4, 8, 0, 0, Math.PI * 2)
    ctx.fill()
  }

  fogBank(ctx, t, w, 176, 'rgba(80, 90, 120, 0.16)', 7)
  ground(ctx, w, h, '#16181e', '#08090c')
}

function drawBelltower(ctx: CanvasRenderingContext2D, scene: SceneDraw) {
  const { t, w, h } = scene
  skyGradient(ctx, w, h, [[0, '#140810'], [0.4, '#3a1018'], [1, '#1a0c10']])
  ctx.fillStyle = '#6a1820'
  ctx.beginPath()
  ctx.arc(360, 48, 22, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#140810'
  ctx.beginPath()
  ctx.arc(370, 44, 18, 0, Math.PI * 2)
  ctx.fill()

  if (Math.floor(t * 1.7) % 11 === 0) {
    ctx.fillStyle = 'rgba(220, 210, 255, 0.18)'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = '#efe8ff'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(90, 0)
    ctx.lineTo(110, 40)
    ctx.lineTo(96, 40)
    ctx.lineTo(124, 88)
    ctx.stroke()
  }

  ctx.fillStyle = '#1a1218'
  ctx.beginPath()
  ctx.moveTo(200, 210)
  ctx.lineTo(214, 40)
  ctx.lineTo(266, 40)
  ctx.lineTo(286, 210)
  ctx.fill()
  gothicArch(ctx, 214, 48, 52, 70, '#2a1c22', '#0c080c')

  const swing = Math.sin(t * 1.8) * 10
  ctx.fillStyle = '#8a6a28'
  ctx.beginPath()
  ctx.ellipse(240 + swing, 78, 16, 20, swing * 0.02, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#c4a04a'
  ctx.beginPath()
  ctx.ellipse(240 + swing, 74, 10, 12, 0, 0, Math.PI * 2)
  ctx.fill()
  rect(ctx, 238 + swing, 96, 4, 10, '#5a4018')

  for (let i = 0; i < 14; i += 1) {
    const x = 80 + ((t * 30 + i * 28) % 340)
    const y = 40 + Math.sin(t * 2 + i) * 16 + (i % 5) * 10
    ctx.fillStyle = '#12080c'
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo(x + 8, y - 6, x + 14, y)
    ctx.quadraticCurveTo(x + 8, y + 3, x, y)
    ctx.fill()
  }

  ground(ctx, w, h, '#1a1014', '#0c080a')
  particles(ctx, t, w, h, 24, '#8a7060', 12, false, 5)
}

function drawCaldera(ctx: CanvasRenderingContext2D, scene: SceneDraw) {
  const { t, w, h } = scene
  skyGradient(ctx, w, h, [[0, '#1a0c08'], [0.45, '#4a180c'], [1, '#7a2208']])
  radialLight(ctx, 250, 190, 200, 'rgba(255, 90, 20, 0.3)')

  ctx.fillStyle = '#1a0c0a'
  ctx.beginPath()
  ctx.moveTo(0, 170)
  ctx.lineTo(60, 120)
  ctx.lineTo(110, 158)
  ctx.lineTo(170, 108)
  ctx.lineTo(230, 150)
  ctx.lineTo(300, 100)
  ctx.lineTo(360, 146)
  ctx.lineTo(430, 112)
  ctx.lineTo(480, 160)
  ctx.lineTo(480, 210)
  ctx.lineTo(0, 210)
  ctx.fill()

  ctx.fillStyle = '#12080a'
  ctx.beginPath()
  ctx.moveTo(150, 200)
  ctx.lineTo(168, 78)
  ctx.lineTo(210, 62)
  ctx.lineTo(248, 86)
  ctx.lineTo(270, 70)
  ctx.lineTo(292, 200)
  ctx.fill()
  ctx.fillStyle = '#2a1410'
  ctx.fillRect(188, 96, 54, 40)
  const eye = 0.55 + Math.sin(t * 3) * 0.25
  radialLight(ctx, 204, 112, 16, `rgba(255, 160, 40, ${eye})`)
  radialLight(ctx, 230, 112, 16, `rgba(255, 160, 40, ${eye})`)
  rect(ctx, 200, 110, 8, 4, '#ffe08a')
  rect(ctx, 226, 110, 8, 4, '#ffe08a')

  for (let i = 0; i < 5; i += 1) {
    const x = 90 + i * 70
    const y = 150 - ((t * 18 + i * 16) % 80)
    ctx.fillStyle = 'rgba(80, 60, 50, 0.28)'
    ctx.beginPath()
    ctx.ellipse(x, y, 16, 28, 0, 0, Math.PI * 2)
    ctx.fill()
  }

  haze(ctx, w, 140, 50, 'rgba(255, 90, 30, 0.12)')
  ground(ctx, w, h, '#3a140c', '#1a0806')
  particles(ctx, t, w, h, 40, '#ffb347', 22, true, 6)
}

function drawBasilica(ctx: CanvasRenderingContext2D, scene: SceneDraw) {
  const { t, w, h } = scene
  skyGradient(ctx, w, h, [[0, '#1a080c'], [0.5, '#3a1014'], [1, '#1a0808']])
  gothicArch(ctx, 70, 18, 340, 200, '#2a1818', '#12080c')
  gothicArch(ctx, 150, 28, 180, 150, '#3a2020', '#1a0c10')

  const roseX = 240
  const roseY = 78
  radialLight(ctx, roseX, roseY, 70, 'rgba(255, 80, 30, 0.45)')
  ctx.strokeStyle = '#c4a06a'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(roseX, roseY, 34, 0, Math.PI * 2)
  ctx.stroke()
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + t * 0.05
    ctx.fillStyle = i % 2 ? '#8a1820' : '#c2410c'
    ctx.beginPath()
    ctx.moveTo(roseX, roseY)
    ctx.arc(roseX, roseY, 30, a, a + 0.4)
    ctx.fill()
  }
  ctx.fillStyle = '#ffe08a'
  ctx.beginPath()
  ctx.arc(roseX, roseY, 8, 0, Math.PI * 2)
  ctx.fill()

  pillar(ctx, 96, 70, 18, 140, '#3a2420', '#6a4038', '#1a0c0c')
  pillar(ctx, 366, 70, 18, 140, '#3a2420', '#6a4038', '#1a0c0c')
  lavaFall(ctx, 128, 90, 16, h - 28, t)
  lavaFall(ctx, 336, 84, 16, h - 28, t + 0.4)

  const seraphY = 128 + Math.sin(t * 1.4) * 6
  radialLight(ctx, 240, seraphY, 42, 'rgba(255, 140, 40, 0.38)')
  ctx.fillStyle = '#1a0808'
  ctx.beginPath()
  ctx.moveTo(240, seraphY + 40)
  ctx.lineTo(226, seraphY + 4)
  ctx.lineTo(240, seraphY - 18)
  ctx.lineTo(254, seraphY + 4)
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(240, seraphY + 2)
  ctx.quadraticCurveTo(196, seraphY - 16, 176, seraphY + 18)
  ctx.quadraticCurveTo(210, seraphY + 6, 240, seraphY + 12)
  ctx.quadraticCurveTo(270, seraphY + 6, 304, seraphY + 18)
  ctx.quadraticCurveTo(284, seraphY - 16, 240, seraphY + 2)
  ctx.fill()
  flame(ctx, 232, seraphY - 8, t, 14, true)
  flame(ctx, 244, seraphY - 10, t + 0.4, 16, true)

  ground(ctx, w, h, '#2a1010', '#100808')
  particles(ctx, t, w, h, 32, '#ffb347', 16, true, 7)
}

function drawMire(ctx: CanvasRenderingContext2D, scene: SceneDraw) {
  const { t, w, h } = scene
  skyGradient(ctx, w, h, [[0, '#1a1420'], [0.4, '#3a2830'], [0.7, '#4a3020'], [1, '#1a1810']])

  ctx.strokeStyle = '#2a2420'
  ctx.lineWidth = 8
  ctx.beginPath()
  ctx.moveTo(40, 120)
  ctx.quadraticCurveTo(160, 40, 280, 88)
  ctx.quadraticCurveTo(380, 120, 460, 70)
  ctx.stroke()
  for (let i = 0; i < 9; i += 1) {
    const x = 70 + i * 40
    ctx.beginPath()
    ctx.moveTo(x, 78 + Math.sin(i) * 10)
    ctx.quadraticCurveTo(x + 8, 120, x + 4, 168)
    ctx.stroke()
  }

  for (const x of [90, 180, 310, 400]) {
    ctx.fillStyle = '#1a1610'
    ctx.fillRect(x, 90, 8, 110)
    ctx.beginPath()
    ctx.moveTo(x + 4, 96)
    ctx.lineTo(x - 18, 120)
    ctx.lineTo(x + 4, 112)
    ctx.lineTo(x + 22, 124)
    ctx.fill()
  }

  for (const x of [120, 230, 340]) {
    const burst = (Math.sin(t * 2 + x) + 1) / 2
    lavaFall(ctx, x, 150 - burst * 30, 10, h - 30, t + x)
    radialLight(ctx, x + 5, 160, 28, 'rgba(180, 220, 80, 0.22)')
  }

  fogBank(ctx, t, w, 170, 'rgba(90, 100, 60, 0.16)', 8)
  ground(ctx, w, h, '#1c1a10', '#0c0c08')
  particles(ctx, t, w, h, 26, '#c4d46a', 12, true, 8)
}

function drawColosseum(ctx: CanvasRenderingContext2D, scene: SceneDraw) {
  const { t, w, h } = scene
  skyGradient(ctx, w, h, [[0, '#1a0c10'], [0.5, '#3a1410'], [1, '#5a180c']])
  ctx.strokeStyle = '#3a2420'
  ctx.lineWidth = 18
  ctx.beginPath()
  ctx.ellipse(240, 150, 190, 70, 0, Math.PI, 0)
  ctx.stroke()
  for (let i = 0; i < 9; i += 1) gothicArch(ctx, 70 + i * 40, 78, 28, 50, '#2a1c18', '#140c0c')

  lavaFall(ctx, 48, 70, 22, h - 24, t)
  lavaFall(ctx, 410, 64, 24, h - 24, t + 0.5)
  radialLight(ctx, 60, 180, 50, 'rgba(255, 100, 30, 0.25)')
  radialLight(ctx, 422, 180, 50, 'rgba(255, 100, 30, 0.25)')

  for (const x of [130, 330]) {
    ctx.fillStyle = '#1a1210'
    ctx.fillRect(x, 100, 28, 90)
    ctx.beginPath()
    ctx.moveTo(x - 8, 108)
    ctx.lineTo(x + 14, 78)
    ctx.lineTo(x + 36, 108)
    ctx.fill()
    rect(ctx, x + 10, 118, 8, 8, '#6a2018')
  }

  for (let i = 0; i < 6; i += 1) {
    const pulse = 0.3 + Math.sin(t * 3 + i) * 0.2
    ctx.strokeStyle = `rgba(255, 180, 70, ${pulse})`
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(240, 176, 18 + i * 10, 0, Math.PI * 2)
    ctx.stroke()
  }

  ground(ctx, w, h, '#2a1410', '#120808')
  particles(ctx, t, w, h, 36, '#ffb347', 24, true, 9)
}

function drawForge(ctx: CanvasRenderingContext2D, scene: SceneDraw) {
  const { t, w, h } = scene
  skyGradient(ctx, w, h, [[0, '#100c0c'], [0.5, '#241410'], [1, '#1a0c08']])

  for (const x of [80, 180, 300, 400]) {
    chain(ctx, x, 110 + Math.sin(t * 1.5 + x) * 8, t, x)
  }

  const gear = t * 1.4
  for (const [gx, gy, r] of [[120, 70, 28], [360, 64, 34]] as const) {
    ctx.save()
    ctx.translate(gx, gy)
    ctx.rotate(gear * (gx > 200 ? -1 : 1))
    ctx.fillStyle = '#4b5563'
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#1a120c'
    ctx.beginPath()
    ctx.arc(0, 0, r * 0.4, 0, Math.PI * 2)
    ctx.fill()
    for (let i = 0; i < 8; i += 1) {
      ctx.rotate(Math.PI / 4)
      rect(ctx, -4, -r - 6, 8, 10, '#6b7280')
    }
    ctx.restore()
  }

  for (const x of [150, 250, 340]) {
    gothicArch(ctx, x, 120, 50, 70, '#2a1c14', '#0c0806')
    radialLight(ctx, x + 25, 160, 36, 'rgba(255, 120, 30, 0.35)')
    flame(ctx, x + 18, 168, t + x, 18, true)
  }

  const river = ctx.createLinearGradient(0, 190, 0, 230)
  river.addColorStop(0, '#ffe08a')
  river.addColorStop(0.4, '#ff9a1a')
  river.addColorStop(1, '#7a2208')
  ctx.fillStyle = river
  ctx.fillRect(70, 196, 340, 28)
  ditherBand(ctx, 70, 196, 340, 6, '#fff4c2', '#ffb347')

  ground(ctx, w, h, '#24140c', '#100804')
  particles(ctx, t, w, h, 30, '#ffe08a', 20, true, 10)
}

function drawEclipse(ctx: CanvasRenderingContext2D, scene: SceneDraw) {
  const { t, w, h } = scene
  skyGradient(ctx, w, h, [[0, '#0c0814'], [0.45, '#1a1028'], [1, '#120814']])

  radialLight(ctx, 196, 62, 96, 'rgba(255, 180, 70, 0.42)')
  ctx.strokeStyle = 'rgba(255, 200, 90, 0.7)'
  ctx.lineWidth = 7
  ctx.beginPath()
  ctx.arc(196, 62, 44, 0, Math.PI * 2)
  ctx.stroke()
  ctx.fillStyle = '#08060c'
  ctx.beginPath()
  ctx.arc(196, 62, 31, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = 'rgba(180, 120, 255, 0.45)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.ellipse(196, 62, 62, 18, -0.3, 0, Math.PI * 2)
  ctx.stroke()

  ctx.fillStyle = '#120c18'
  ctx.beginPath()
  ctx.moveTo(0, 200)
  ctx.lineTo(70, 110)
  ctx.lineTo(120, 160)
  ctx.lineTo(180, 70)
  ctx.lineTo(230, 150)
  ctx.lineTo(290, 58)
  ctx.lineTo(350, 140)
  ctx.lineTo(410, 80)
  ctx.lineTo(480, 170)
  ctx.lineTo(480, 220)
  ctx.lineTo(0, 220)
  ctx.fill()
  ctx.fillStyle = '#2a1840'
  ctx.beginPath()
  ctx.moveTo(180, 70)
  ctx.lineTo(196, 150)
  ctx.lineTo(168, 150)
  ctx.fill()

  if (Math.floor(t * 4) % 5 === 0) {
    ctx.strokeStyle = '#f0d0ff'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(160, 50)
    ctx.lineTo(190, 78)
    ctx.lineTo(176, 78)
    ctx.lineTo(210, 112)
    ctx.stroke()
    ctx.strokeStyle = '#ffe08a'
    ctx.beginPath()
    ctx.moveTo(320, 40)
    ctx.lineTo(300, 74)
    ctx.lineTo(314, 74)
    ctx.lineTo(286, 108)
    ctx.stroke()
  }

  for (let i = 0; i < 6; i += 1) {
    const x = 90 + i * 55
    const y = 90 + Math.sin(t + i) * 10
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(0.4 + i)
    ctx.fillStyle = '#2a2038'
    ctx.fillRect(-6, -14, 12, 28)
    ctx.fillStyle = '#8a62c4'
    ctx.fillRect(-2, -10, 3, 18)
    ctx.restore()
  }

  ground(ctx, w, h, '#16101c', '#08060c')
  particles(ctx, t, w, h, 34, '#e0b0ff', 18, true, 11)
}

function drawThrone(ctx: CanvasRenderingContext2D, scene: SceneDraw) {
  const { t, w, h } = scene
  skyGradient(ctx, w, h, [[0, '#14080c'], [0.5, '#2a1010'], [1, '#1a0c08']])
  radialLight(ctx, 250, 70, 120, 'rgba(255, 220, 140, 0.2)')

  ctx.fillStyle = '#1a1210'
  ctx.beginPath()
  ctx.moveTo(80, 220)
  ctx.lineTo(160, 150)
  ctx.lineTo(200, 150)
  ctx.lineTo(200, 168)
  ctx.lineTo(280, 168)
  ctx.lineTo(280, 150)
  ctx.lineTo(320, 150)
  ctx.lineTo(400, 220)
  ctx.fill()
  for (let i = 0; i < 6; i += 1) {
    rect(ctx, 168 - i * 10, 150 + i * 12, 144 + i * 20, 8, i % 2 ? '#2a1c18' : '#3a2820')
  }

  ctx.fillStyle = '#120c10'
  ctx.beginPath()
  ctx.moveTo(196, 150)
  ctx.lineTo(196, 70)
  ctx.lineTo(214, 48)
  ctx.lineTo(266, 48)
  ctx.lineTo(284, 70)
  ctx.lineTo(284, 150)
  ctx.fill()
  ctx.fillStyle = '#2a1c18'
  ctx.fillRect(210, 78, 60, 50)
  radialLight(ctx, 240, 70, 50, 'rgba(255, 236, 180, 0.4)')
  flame(ctx, 228, 78, t, 22, true)
  flame(ctx, 244, 76, t + 0.5, 26, true)

  for (const x of [150, 318]) {
    ctx.save()
    ctx.translate(x, 168)
    ctx.rotate(x < 200 ? -0.2 : 0.2)
    ctx.fillStyle = '#c4a06a'
    ctx.fillRect(-3, -70, 6, 70)
    ctx.fillStyle = '#ffe08a'
    ctx.fillRect(-2, -78, 4, 12)
    flame(ctx, -4, -70, t + x, 16, true)
    ctx.restore()
  }

  fogBank(ctx, t, w, 120, 'rgba(255, 120, 40, 0.08)', 6)
  ground(ctx, w, h, '#241410', '#100808')
  particles(ctx, t, w, h, 48, '#ffe08a', 28, true, 12)
}

function drawAbyss(ctx: CanvasRenderingContext2D, scene: SceneDraw) {
  const { t, w, h } = scene
  skyGradient(ctx, w, h, [[0, '#140608'], [0.4, '#3a0c0c'], [1, '#6a1808']])

  const pulse = 28 + Math.sin(t * 2.4) * 6
  radialLight(ctx, 188, 58, 100, 'rgba(255, 140, 40, 0.45)')
  ctx.strokeStyle = 'rgba(255, 200, 90, 0.65)'
  ctx.lineWidth = 5
  ctx.beginPath()
  ctx.arc(188, 58, pulse + 16, 0, Math.PI * 2)
  ctx.stroke()
  ctx.fillStyle = '#1a0808'
  ctx.beginPath()
  ctx.arc(188, 58, pulse, 0, Math.PI * 2)
  ctx.fill()
  radialLight(ctx, 188, 58, 18, 'rgba(255, 244, 200, 0.7)')

  const ocean = ctx.createLinearGradient(0, 150, 0, h)
  ocean.addColorStop(0, '#ff7a1a')
  ocean.addColorStop(0.4, '#c2410c')
  ocean.addColorStop(1, '#4a1008')
  ctx.fillStyle = ocean
  ctx.fillRect(0, 168, w, h - 168)
  for (let x = 0; x < w; x += 16) {
    const y = 168 + Math.sin(t * 3 + x * 0.05) * 4
    rect(ctx, x, y, 12, 3, 'rgba(255, 220, 140, 0.35)')
  }

  const rise = 150 - Math.sin(t * 0.8) * 8
  ctx.fillStyle = '#0c0608'
  ctx.beginPath()
  ctx.moveTo(250, rise + 70)
  ctx.lineTo(214, rise + 20)
  ctx.lineTo(230, rise)
  ctx.lineTo(250, rise - 18)
  ctx.lineTo(270, rise)
  ctx.lineTo(286, rise + 20)
  ctx.closePath()
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(230, rise + 16)
  ctx.quadraticCurveTo(170, rise - 10, 140, rise + 30)
  ctx.quadraticCurveTo(190, rise + 10, 230, rise + 24)
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(270, rise + 16)
  ctx.quadraticCurveTo(330, rise - 10, 360, rise + 30)
  ctx.quadraticCurveTo(310, rise + 10, 270, rise + 24)
  ctx.fill()
  radialLight(ctx, 240, rise + 8, 10, 'rgba(255, 80, 30, 0.9)')
  radialLight(ctx, 260, rise + 8, 10, 'rgba(255, 80, 30, 0.9)')

  for (let i = 0; i < 5; i += 1) {
    const x = 70 + i * 80
    const y = 150 + Math.sin(t * 1.3 + i) * 8
    ctx.fillStyle = '#1a1014'
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + 36, y - 8)
    ctx.lineTo(x + 48, y + 10)
    ctx.lineTo(x + 8, y + 16)
    ctx.fill()
  }

  particles(ctx, t, w, h, 70, '#ffe08a', 36, true, 13)
  particles(ctx, t, w, h, 30, '#ff7a1a', 22, false, 15)
}

const DRAWERS = [
  drawAshenThreshold,
  drawBridge,
  drawCatacombs,
  drawBelltower,
  drawCaldera,
  drawBasilica,
  drawMire,
  drawColosseum,
  drawForge,
  drawEclipse,
  drawThrone,
  drawAbyss,
]

export function drawHellBackdrop(
  ctx: CanvasRenderingContext2D,
  level: number,
  scene: SceneDraw,
) {
  const drawer = DRAWERS[Math.min(12, Math.max(1, level)) - 1]
  drawer(ctx, scene)
  if (!scene.reducedMotion) particles(ctx, scene.t, scene.w, scene.h, 16, level >= 8 ? '#ffe08a' : '#e8d0a8', 18, true, 2)
  haze(ctx, scene.w, scene.h - 50, 40, 'rgba(10, 6, 8, 0.18)')
}

export function drawHellElevator(ctx: CanvasRenderingContext2D, scene: SceneDraw) {
  drawReliquary(ctx, scene)
}

export function drawHellLevel(
  ctx: CanvasRenderingContext2D,
  level: number,
  scene: SceneDraw,
) {
  drawHellBackdrop(ctx, level, scene)
  drawHellElevator(ctx, scene)
}
