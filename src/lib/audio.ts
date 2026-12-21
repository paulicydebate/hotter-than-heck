let context: AudioContext | null = null
let unlocked = false

export type SoundKind =
  | 'select'
  | 'lock'
  | 'correct'
  | 'wrong'
  | 'edge'
  | 'slash'
  | 'clank'
  | 'win'
  | 'tick'

export function getAudioContext(): AudioContext | null {
  return getContext()
}

function getContext(): AudioContext | null {
  if (typeof window === 'undefined' || !unlocked) return null
  if (!context) {
    const Ctor = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return null
    context = new Ctor()
  }
  return context
}

function blip(
  frequency: number,
  duration: number,
  type: OscillatorType,
  gainValue: number,
  delay = 0,
  slideTo?: number,
) {
  const ctx = getContext()
  if (!ctx) return
  const start = ctx.currentTime + delay
  const oscillator = ctx.createOscillator()
  const gain = ctx.createGain()
  oscillator.type = type
  oscillator.frequency.setValueAtTime(frequency, start)
  if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), start + duration)
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.008)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  oscillator.connect(gain)
  gain.connect(ctx.destination)
  oscillator.start(start)
  oscillator.stop(start + duration + 0.02)
}

export async function unlockAudio(): Promise<void> {
  unlocked = true
  const ctx = getContext()
  if (ctx && ctx.state === 'suspended') await ctx.resume()
}

export function playSound(kind: SoundKind, muted: boolean): void {
  if (muted) return
  void unlockAudio()
  switch (kind) {
    case 'select':
      blip(660, 0.05, 'square', 0.05)
      break
    case 'lock':
      blip(220, 0.07, 'square', 0.04)
      break
    case 'correct':
      blip(523, 0.07, 'square', 0.05)
      blip(659, 0.07, 'square', 0.05, 0.07)
      blip(784, 0.1, 'square', 0.055, 0.14)
      blip(1046, 0.12, 'triangle', 0.04, 0.22)
      break
    case 'wrong':
      blip(196, 0.12, 'square', 0.05, 0, 110)
      blip(98, 0.16, 'square', 0.04, 0.1, 70)
      break
    case 'edge':
      blip(392, 0.05, 'square', 0.045)
      blip(523, 0.08, 'square', 0.045, 0.05)
      break
    case 'slash':
      blip(880, 0.05, 'square', 0.05, 0, 220)
      blip(440, 0.08, 'square', 0.04, 0.05, 140)
      break
    case 'clank':
      blip(140, 0.06, 'square', 0.05)
      blip(90, 0.08, 'triangle', 0.04, 0.05)
      blip(180, 0.05, 'square', 0.035, 0.1)
      break
    case 'win':
      blip(523, 0.08, 'square', 0.05)
      blip(659, 0.08, 'square', 0.05, 0.08)
      blip(784, 0.08, 'square', 0.05, 0.16)
      blip(1046, 0.16, 'square', 0.055, 0.24)
      break
    case 'tick':
      blip(980, 0.03, 'square', 0.02)
      break
  }
}
