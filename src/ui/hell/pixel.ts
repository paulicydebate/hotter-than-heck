export const SCENE_W = 480
export const SCENE_H = 240

export function fill(ctx: CanvasRenderingContext2D, color: string, w: number, h: number) {
  ctx.fillStyle = color
  ctx.fillRect(0, 0, w, h)
}

export function rect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
) {
  ctx.fillStyle = color
  ctx.fillRect(Math.round(x), Math.round(y), w, h)
}

export function skyGradient(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  stops: Array<[number, string]>,
) {
  const gradient = ctx.createLinearGradient(0, 0, 0, h)
  for (const [stop, color] of stops) gradient.addColorStop(stop, color)
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, w, h)
}

export function radialLight(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  inner: string,
  outer = 'rgba(0,0,0,0)',
) {
  const gradient = ctx.createRadialGradient(x, y, 2, x, y, radius)
  gradient.addColorStop(0, inner)
  gradient.addColorStop(1, outer)
  ctx.fillStyle = gradient
  ctx.beginPath()
  ctx.arc(x, y, radius, 0, Math.PI * 2)
  ctx.fill()
}

export function haze(
  ctx: CanvasRenderingContext2D,
  w: number,
  y: number,
  h: number,
  color: string,
) {
  const gradient = ctx.createLinearGradient(0, y, 0, y + h)
  gradient.addColorStop(0, 'rgba(0,0,0,0)')
  gradient.addColorStop(0.45, color)
  gradient.addColorStop(1, 'rgba(0,0,0,0)')
  ctx.fillStyle = gradient
  ctx.fillRect(0, y, w, h)
}

export function gothicArch(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  inner?: string,
) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(x, y + h)
  ctx.lineTo(x, y + w * 0.42)
  ctx.quadraticCurveTo(x, y, x + w / 2, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + w * 0.42)
  ctx.lineTo(x + w, y + h)
  ctx.closePath()
  ctx.fill()
  if (inner) {
    ctx.fillStyle = inner
    ctx.beginPath()
    ctx.moveTo(x + 6, y + h)
    ctx.lineTo(x + 6, y + w * 0.42)
    ctx.quadraticCurveTo(x + 6, y + 8, x + w / 2, y + 8)
    ctx.quadraticCurveTo(x + w - 6, y + 8, x + w - 6, y + w * 0.42)
    ctx.lineTo(x + w - 6, y + h)
    ctx.closePath()
    ctx.fill()
  }
}

export function pillar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  mid: string,
  light: string,
  dark: string,
) {
  rect(ctx, x, y, w, h, mid)
  rect(ctx, x, y, 2, h, light)
  rect(ctx, x + w - 2, y, 2, h, dark)
  rect(ctx, x - 3, y, w + 6, 6, mid)
  rect(ctx, x - 3, y, w + 6, 2, light)
  rect(ctx, x - 4, y + h - 8, w + 8, 8, dark)
}

export function ditherBand(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  a: string,
  b: string,
) {
  for (let py = 0; py < h; py += 1) {
    for (let px = 0; px < w; px += 2) {
      rect(ctx, x + px + ((py + px) % 4 === 0 ? 1 : 0), y + py, 1, 1, (px + py) % 4 < 2 ? a : b)
    }
  }
}

export function drawText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  scale = 1,
) {
  let cursor = x
  for (const raw of text.toUpperCase()) {
    const glyph = FONT[raw] ?? FONT[' ']
    for (let row = 0; row < 5; row += 1) {
      for (let col = 0; col < 3; col += 1) {
        if (glyph[row] & (1 << (2 - col))) {
          rect(ctx, cursor + col * scale, y + row * scale, scale, scale, color)
        }
      }
    }
    cursor += 4 * scale
  }
}

const FONT: Record<string, number[]> = {
  ' ': [0, 0, 0, 0, 0],
  A: [0b010, 0b101, 0b111, 0b101, 0b101],
  B: [0b110, 0b101, 0b110, 0b101, 0b110],
  C: [0b011, 0b100, 0b100, 0b100, 0b011],
  D: [0b110, 0b101, 0b101, 0b101, 0b110],
  E: [0b111, 0b100, 0b110, 0b100, 0b111],
  F: [0b111, 0b100, 0b110, 0b100, 0b100],
  G: [0b011, 0b100, 0b101, 0b101, 0b011],
  H: [0b101, 0b101, 0b111, 0b101, 0b101],
  I: [0b111, 0b010, 0b010, 0b010, 0b111],
  J: [0b001, 0b001, 0b001, 0b101, 0b010],
  K: [0b101, 0b101, 0b110, 0b101, 0b101],
  L: [0b100, 0b100, 0b100, 0b100, 0b111],
  M: [0b101, 0b111, 0b111, 0b101, 0b101],
  N: [0b101, 0b111, 0b111, 0b111, 0b101],
  O: [0b010, 0b101, 0b101, 0b101, 0b010],
  P: [0b110, 0b101, 0b110, 0b100, 0b100],
  Q: [0b010, 0b101, 0b101, 0b111, 0b011],
  R: [0b110, 0b101, 0b110, 0b101, 0b101],
  S: [0b011, 0b100, 0b010, 0b001, 0b110],
  T: [0b111, 0b010, 0b010, 0b010, 0b010],
  U: [0b101, 0b101, 0b101, 0b101, 0b111],
  V: [0b101, 0b101, 0b101, 0b101, 0b010],
  W: [0b101, 0b101, 0b111, 0b111, 0b101],
  X: [0b101, 0b101, 0b010, 0b101, 0b101],
  Y: [0b101, 0b101, 0b010, 0b010, 0b010],
  Z: [0b111, 0b001, 0b010, 0b100, 0b111],
  '0': [0b111, 0b101, 0b101, 0b101, 0b111],
  '1': [0b010, 0b110, 0b010, 0b010, 0b111],
  '2': [0b110, 0b001, 0b010, 0b100, 0b111],
  '3': [0b110, 0b001, 0b010, 0b001, 0b110],
  '4': [0b101, 0b101, 0b111, 0b001, 0b001],
  '5': [0b111, 0b100, 0b110, 0b001, 0b110],
  '6': [0b011, 0b100, 0b111, 0b101, 0b111],
  '7': [0b111, 0b001, 0b010, 0b010, 0b010],
  '8': [0b111, 0b101, 0b111, 0b101, 0b111],
  '9': [0b111, 0b101, 0b111, 0b001, 0b110],
  '#': [0b101, 0b111, 0b101, 0b111, 0b101],
  '!': [0b010, 0b010, 0b010, 0b000, 0b010],
  '°': [0b010, 0b101, 0b010, 0b000, 0b000],
  '-': [0b000, 0b000, 0b111, 0b000, 0b000],
  '.': [0b000, 0b000, 0b000, 0b000, 0b010],
}

export function flame(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
  height = 12,
  hot = false,
) {
  const flicker = Math.sin(t * 11 + x) * 2
  const h = height + flicker
  const outer = hot ? '#ffe08a' : '#ff7a1a'
  const mid = hot ? '#fff4c2' : '#ffb347'
  ctx.fillStyle = outer
  ctx.beginPath()
  ctx.moveTo(x, y)
  ctx.quadraticCurveTo(x - 5, y - h * 0.45, x, y - h)
  ctx.quadraticCurveTo(x + 6, y - h * 0.4, x + 8, y)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = mid
  ctx.beginPath()
  ctx.moveTo(x + 2, y)
  ctx.quadraticCurveTo(x + 1, y - h * 0.4, x + 3, y - h * 0.7)
  ctx.quadraticCurveTo(x + 6, y - h * 0.35, x + 6, y)
  ctx.closePath()
  ctx.fill()
}

export function lavaFall(
  ctx: CanvasRenderingContext2D,
  x: number,
  top: number,
  width: number,
  bottom: number,
  t: number,
) {
  const gradient = ctx.createLinearGradient(x, top, x + width, top)
  gradient.addColorStop(0, '#7a1408')
  gradient.addColorStop(0.35, '#ff4d1a')
  gradient.addColorStop(0.55, '#ffe08a')
  gradient.addColorStop(0.75, '#ff7a1a')
  gradient.addColorStop(1, '#9e1f1a')
  ctx.fillStyle = gradient
  ctx.fillRect(x, top, width, bottom - top)
  for (let y = top; y < bottom; y += 6) {
    const shift = Math.sin((y + t * 40) * 0.08) * 2
    rect(ctx, x + 2 + shift, y, Math.max(2, width - 6), 2, 'rgba(255, 228, 160, 0.35)')
  }
  const foam = Math.sin(t * 8) * 2
  ctx.fillStyle = 'rgba(255, 236, 180, 0.7)'
  ctx.beginPath()
  ctx.ellipse(x + width / 2, bottom - 2, width * 0.7, 4 + foam, 0, 0, Math.PI * 2)
  ctx.fill()
}

export function particles(
  ctx: CanvasRenderingContext2D,
  t: number,
  w: number,
  h: number,
  count: number,
  color: string,
  speed: number,
  rise = true,
  seed = 1,
) {
  ctx.fillStyle = color
  for (let i = 0; i < count; i += 1) {
    const x = (i * 47 * seed + 13) % (w - 4) + 2
    const travel = (t * speed + i * 19 * seed) % (h + 12)
    const y = rise ? h - travel : travel - 6
    const size = i % 5 === 0 ? 2 : 1
    ctx.globalAlpha = 0.35 + (i % 4) * 0.15
    ctx.fillRect(x, y, size, size)
  }
  ctx.globalAlpha = 1
}

export function fogBank(
  ctx: CanvasRenderingContext2D,
  t: number,
  w: number,
  y: number,
  color: string,
  count = 7,
) {
  for (let i = 0; i < count; i += 1) {
    const x = ((t * (8 + i) + i * 70) % (w + 80)) - 40
    const yy = y + Math.sin(t * 0.7 + i) * 6
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.ellipse(x, yy, 46 + (i % 3) * 10, 12 + (i % 2) * 4, 0, 0, Math.PI * 2)
    ctx.fill()
  }
}

export function hash(n: number) {
  const x = Math.sin(n * 127.1) * 43758.5453
  return x - Math.floor(x)
}
