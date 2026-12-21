export const SCENE_W = 192
export const SCENE_H = 120
export const COMPACT_H = 88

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

export function brickWall(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  brick: string,
  mortar: string,
  brickW = 10,
  brickH = 6,
  shade?: string,
) {
  rect(ctx, 0, 0, w, h, mortar)
  for (let row = 0, y = 0; y < h; row += 1, y += brickH) {
    const offset = row % 2 === 0 ? 0 : Math.floor(brickW / 2)
    for (let x = -brickW; x < w + brickW; x += brickW) {
      rect(ctx, x + offset + 1, y + 1, brickW - 2, brickH - 2, brick)
      if (shade) rect(ctx, x + offset + 1, y + 1, brickW - 2, 1, shade)
    }
  }
}

export function drawSprite(
  ctx: CanvasRenderingContext2D,
  pixels: string[],
  palette: Record<string, string>,
  x: number,
  y: number,
  scale = 1,
) {
  for (let sy = 0; sy < pixels.length; sy += 1) {
    const row = pixels[sy]
    for (let sx = 0; sx < row.length; sx += 1) {
      const color = palette[row[sx]]
      if (!color) continue
      ctx.fillStyle = color
      ctx.fillRect(x + sx * scale, y + sy * scale, scale, scale)
    }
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

export function textWidth(text: string, scale = 1) {
  return Math.max(0, text.length * 4 * scale - scale)
}

export function flame(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
  height = 7,
) {
  const flicker = Math.floor(t * 10 + x) % 3
  const h = height + (flicker === 0 ? 1 : 0)
  rect(ctx, x + 1, y - h, 3, h, '#ff7a1a')
  rect(ctx, x + 2, y - h + 1, 1, h - 2, '#ffe08a')
  rect(ctx, x + (flicker === 2 ? 0 : 1), y - h - 1, 2, 2, '#ffd24a')
  rect(ctx, x, y - 2, 5, 2, '#e23b2f')
}

export function lavaColumn(
  ctx: CanvasRenderingContext2D,
  x: number,
  top: number,
  width: number,
  bottom: number,
  t: number,
  hot = false,
) {
  const colors = hot
    ? ['#ffe08a', '#ffb347', '#ff7a1a', '#ff4d1a']
    : ['#ffb347', '#ff7a1a', '#e23b2f', '#9e1f1a']
  rect(ctx, x - 1, top, width + 2, bottom - top, '#1a0a08')
  for (let y = top; y < bottom; y += 1) {
    const band = Math.floor((y + t * 14) / 3) % colors.length
    rect(ctx, x, y, width, 1, colors[band])
    if ((y + Math.floor(t * 8)) % 7 === 0) rect(ctx, x + 1, y, Math.max(1, width - 2), 1, colors[0])
  }
}

export function risingBits(
  ctx: CanvasRenderingContext2D,
  t: number,
  w: number,
  h: number,
  count: number,
  color: string,
  speed: number,
  seed = 1,
) {
  for (let i = 0; i < count; i += 1) {
    const x = (i * 37 * seed + 11) % (w - 4) + 2
    const y = h - ((t * speed + i * 17 * seed) % (h + 8))
    rect(ctx, x, y, 1, 1, color)
    if (i % 3 === 0) rect(ctx, x + 1, y - 1, 1, 1, color)
  }
}

export function fallingBits(
  ctx: CanvasRenderingContext2D,
  t: number,
  w: number,
  h: number,
  count: number,
  color: string,
  speed: number,
  seed = 1,
) {
  for (let i = 0; i < count; i += 1) {
    const x = (i * 29 * seed + Math.floor(t * 6) + 5) % (w - 2)
    const y = (t * speed + i * 13 * seed) % (h + 6)
    rect(ctx, x, y, 1, 1, color)
  }
}

export function hash(n: number) {
  const x = Math.sin(n * 127.1) * 43758.5453
  return x - Math.floor(x)
}
