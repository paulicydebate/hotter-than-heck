let context: AudioContext | null = null

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!context) {
    const Ctor = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return null
    context = new Ctor()
  }
  return context
}

function beep(frequency: number, duration: number, type: OscillatorType, gainValue: number, delay = 0) {
  const ctx = getContext()
  if (!ctx) return
  const start = ctx.currentTime + delay
  const oscillator = ctx.createOscillator()
  const gain = ctx.createGain()
  oscillator.type = type
  oscillator.frequency.setValueAtTime(frequency, start)
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.015)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration)
  oscillator.connect(gain)
  gain.connect(ctx.destination)
  oscillator.start(start)
  oscillator.stop(start + duration + 0.02)
}

export async function unlockAudio(): Promise<void> {
  const ctx = getContext()
  if (ctx && ctx.state === 'suspended') await ctx.resume()
}

export function playSound(
  kind: 'select' | 'lock' | 'correct' | 'wrong' | 'lifeline' | 'win' | 'tick',
  muted: boolean,
): void {
  if (muted) return
  void unlockAudio()
  switch (kind) {
    case 'select':
      beep(520, 0.06, 'triangle', 0.04)
      break
    case 'lock':
      beep(280, 0.08, 'square', 0.03)
      break
    case 'correct':
      beep(523, 0.09, 'sine', 0.05)
      beep(784, 0.12, 'sine', 0.05, 0.08)
      break
    case 'wrong':
      beep(196, 0.16, 'sawtooth', 0.035)
      break
    case 'lifeline':
      beep(440, 0.07, 'triangle', 0.04)
      beep(660, 0.1, 'triangle', 0.04, 0.07)
      break
    case 'win':
      beep(523, 0.1, 'sine', 0.05)
      beep(659, 0.1, 'sine', 0.05, 0.1)
      beep(784, 0.16, 'sine', 0.05, 0.2)
      break
    case 'tick':
      beep(880, 0.03, 'square', 0.015)
      break
  }
}
