import { useState } from 'react'
import { request } from '../lib/api'
import type { AnswerRecord } from '../lib/types'

const letters = ['A', 'B', 'C', 'D']
function Report({ id }: { id: string }) {
  const [status, setStatus] = useState('')
  const [reason, setReason] = useState('Too hard')
  if (status === 'Sent') return <p role="status">Report saved. Thank you!</p>
  return (
    <details>
      <summary>Report question</summary>
      <label>
        Issue{' '}
        <select value={reason} onChange={(e) => setReason(e.target.value)}>
          {['Too hard', 'Too easy', 'Wrong answer', 'Ambiguous', 'Wrong topic'].map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
      </label>
      <button
        disabled={status === 'Sending…'}
        className="ghost-btn"
        onClick={async () => {
          setStatus('Sending…')
          try {
            await request('report', { qid: id, reason })
            setStatus('Sent')
          } catch (e) {
            setStatus(e instanceof Error ? e.message : 'Please try again.')
          }
        }}
      >
        Send report
      </button>
      <span role="status">{status}</span>
    </details>
  )
}

export function DailyReview({
  answers,
  title = 'Review your descent',
  report = false,
}: {
  answers: AnswerRecord[]
  title?: string
  report?: boolean
}) {
  if (!answers?.length) return null
  return (
    <details className="daily-review">
      <summary>{title}</summary>
      <p>
        Correct answers ·{' '}
        {letters
          .map((letter, i) => letter + ' ' + answers.filter((a) => a.correctIndex === i).length)
          .join('  ·  ')}
      </p>
      {answers.map((a, i) => (
        <details key={a.questionId}>
          <summary>
            {i + 1}. {a.correct ? '✓' : '×'} You {letters[a.selectedIndex ?? -1] ?? '—'} · Correct{' '}
            {letters[a.correctIndex]} · {(a.timeMs / 1000).toFixed(1)}s · {a.points} pts
          </summary>
          <p>{a.prompt}</p>
          {a.choices?.map((choice, j) => (
            <p key={j}>
              {letters[j]}. {choice}
              {j === a.correctIndex ? ' ✓' : ''}
            </p>
          ))}
          {a.explanation && <p>{a.explanation}</p>}
          {report && <Report id={a.questionId} />}
        </details>
      ))}
    </details>
  )
}
