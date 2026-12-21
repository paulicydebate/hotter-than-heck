import type { AnswerRecord, RunMode } from './types'

export function buildShareText(options: {
  mode: RunMode
  dateKey: string
  title: string
  rungReached: number
  total: number
  score: number
  answers: AnswerRecord[]
}): string {
  const squares = Array.from({ length: options.total }, (_, index) => {
    const answer = options.answers[index]
    if (!answer) return '⬜'
    return answer.correct ? '🟩' : '🟥'
  }).join('')

  const heading =
    options.mode === 'daily'
      ? `99Percent Daily · ${options.dateKey}`
      : options.mode === 'category'
        ? `99Percent · ${options.title} · ${options.dateKey}`
        : `99Percent Endless · ${options.dateKey}`

  return [
    heading,
    `${options.score.toLocaleString()} pts · Rung ${options.rungReached}/${options.total}`,
    squares,
    'No spoilers. Climb yours.',
  ].join('\n')
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.left = '-9999px'
    document.body.appendChild(area)
    area.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(area)
    return ok
  }
}
