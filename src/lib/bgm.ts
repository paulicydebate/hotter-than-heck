import { getAudioContext, unlockAudio } from './audio'

type Intensity = 1 | 2 | 3

let master: GainNode | null = null
let playing = false
let muted = true
let level = 1
let step = 0
let nextNoteTime = 0
let timer: number | null = null
let noiseBuffer: AudioBuffer | null = null

const D2 = 73.42
const EB2 = 77.78
const F2 = 87.31
const A2 = 110
const D3 = 146.83
const F3 = 174.61
const A3 = 220
const C4 = 261.63
const D4 = 293.66
const F4 = 349.23
const A4 = 440

function intensityFor(currentLevel: number): Intensity {
  if (currentLevel >= 9) return 3
  if (currentLevel >= 5) return 2
  return 1
}

function bpmFor(intensity: Intensity): number {
  if (intensity === 3) return 138
  if (intensity === 2) return 112
  return 86
}

function ensureMaster(ctx: AudioContext): GainNode {
  if (!master) {
    master = ctx.createGain()
    master.gain.value = 0.0001
    master.connect(ctx.destination)
  }
  return master
}

function rampMaster(ctx: AudioContext, value: number) {
  const gain = ensureMaster(ctx)
  const now = ctx.currentTime
  gain.gain.cancelScheduledValues(now)
  gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now)
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, value), now + 0.18)
}

function getNoise(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) return noiseBuffer
  const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1
  noiseBuffer = buffer
  return buffer
}

function tone(
  ctx: AudioContext,
  dest: GainNode,
  time: number,
  freq: number,
  duration: number,
  type: OscillatorType,
  gainValue: number,
  attack = 0.02,
) {
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, time)
  gain.gain.setValueAtTime(0.0001, time)
  gain.gain.exponentialRampToValueAtTime(gainValue, time + attack)
  gain.gain.exponentialRampToValueAtTime(0.0001, time + duration)
  osc.connect(gain)
  gain.connect(dest)
  osc.start(time)
  osc.stop(time + duration + 0.03)
}

function drum(ctx: AudioContext, dest: GainNode, time: number, heavy: boolean) {
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(heavy ? 92 : 68, time)
  osc.frequency.exponentialRampToValueAtTime(38, time + 0.18)
  gain.gain.setValueAtTime(heavy ? 0.22 : 0.14, time)
  gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.22)
  osc.connect(gain)
  gain.connect(dest)
  osc.start(time)
  osc.stop(time + 0.24)

  const noise = ctx.createBufferSource()
  const filter = ctx.createBiquadFilter()
  const noiseGain = ctx.createGain()
  noise.buffer = getNoise(ctx)
  filter.type = 'lowpass'
  filter.frequency.value = heavy ? 280 : 180
  noiseGain.gain.setValueAtTime(heavy ? 0.08 : 0.04, time)
  noiseGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.12)
  noise.connect(filter)
  filter.connect(noiseGain)
  noiseGain.connect(dest)
  noise.start(time)
  noise.stop(time + 0.14)
}

function playStep(ctx: AudioContext, dest: GainNode, currentStep: number, time: number, intensity: Intensity) {
  const beat = currentStep % 16
  const bar = Math.floor(currentStep / 16) % 4

  if (intensity === 1) {
    if (beat === 0 || beat === 8) drum(ctx, dest, time, beat === 0)
  } else if (intensity === 2) {
    if (beat % 4 === 0) drum(ctx, dest, time, beat === 0 || beat === 8)
    if (beat === 6 || beat === 14) drum(ctx, dest, time, false)
  } else {
    if (beat % 2 === 0) drum(ctx, dest, time, beat % 4 === 0)
    if (beat % 4 === 2) drum(ctx, dest, time, false)
  }

  if (beat === 0) {
    const chord = bar % 2 === 0 ? [D3, F3, A3] : [EB2 * 2, F3, A3]
    for (const freq of chord) {
      tone(ctx, dest, time, freq, intensity === 1 ? 1.6 : 1.1, 'sawtooth', intensity === 3 ? 0.035 : 0.028, 0.12)
      tone(ctx, dest, time, freq * 0.5, intensity === 1 ? 1.7 : 1.2, 'sine', 0.04, 0.16)
    }
    if (intensity >= 2) {
      tone(ctx, dest, time, D4, 1.2, 'triangle', 0.02, 0.2)
      tone(ctx, dest, time + 0.02, F4, 1.15, 'sine', 0.018, 0.22)
    }
    if (intensity === 3) {
      tone(ctx, dest, time, A4, 1.05, 'sine', 0.02, 0.18)
      tone(ctx, dest, time, C4, 1.1, 'triangle', 0.016, 0.2)
    }
  }

  if (intensity >= 2 && beat % 2 === 0) {
    const ostinato = [D2, D2, F2, EB2, D2, A2, F2, D2]
    tone(ctx, dest, time, ostinato[(beat / 2 + bar) % ostinato.length], 0.22, 'sawtooth', 0.05, 0.01)
  } else if (intensity === 1 && (beat === 0 || beat === 8)) {
    tone(ctx, dest, time, D2, 0.7, 'triangle', 0.06, 0.04)
  }

  if (intensity >= 2) {
    const arp = [D4, F4, A4, F4, D4, A3, F4, A4]
    if (intensity === 3 || beat % 2 === 0) {
      tone(ctx, dest, time, arp[(currentStep + bar) % arp.length], 0.16, 'triangle', intensity === 3 ? 0.03 : 0.022, 0.008)
    }
  }
}

function scheduler() {
  const ctx = getAudioContext()
  if (!ctx || !playing || muted) return
  const dest = ensureMaster(ctx)
  const intensity = intensityFor(level)
  const stepDur = 60 / bpmFor(intensity) / 4
  while (nextNoteTime < ctx.currentTime + 0.14) {
    playStep(ctx, dest, step, nextNoteTime, intensity)
    nextNoteTime += stepDur
    step += 1
  }
}

export function setBgmLevel(nextLevel: number) {
  level = Math.max(1, Math.min(12, Math.round(nextLevel)))
}

export async function setBgmMuted(nextMuted: boolean) {
  muted = nextMuted
  const ctx = getAudioContext()
  if (!ctx) return
  if (muted) {
    rampMaster(ctx, 0.0001)
    playing = false
    if (timer !== null) {
      window.clearInterval(timer)
      timer = null
    }
    return
  }
  await unlockAudio()
  startBgm()
}

export function startBgm() {
  const ctx = getAudioContext()
  if (!ctx || muted) return
  ensureMaster(ctx)
  if (!playing) {
    playing = true
    step = 0
    nextNoteTime = ctx.currentTime + 0.05
  }
  rampMaster(ctx, 0.55)
  if (timer === null) timer = window.setInterval(scheduler, 30)
}

export function stopBgm() {
  const ctx = getAudioContext()
  playing = false
  if (timer !== null) {
    window.clearInterval(timer)
    timer = null
  }
  if (ctx && master) rampMaster(ctx, 0.0001)
}
