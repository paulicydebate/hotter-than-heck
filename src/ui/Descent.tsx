import type { RunState } from '../lib/types'

export function Descent({run}: {run: RunState}){
  const ratio=Math.max(0,Math.min(1,run.remainingMs/run.questionDurationMs))
  const start=run.mode==='endless'?Math.max(0,run.index-10):0
  const heat=ratio<=.1?'critical':ratio<=.3?'danger':ratio<=.6?'warm':''
  return <>
    <div className={`fuse ${heat}`}>
      <div className="cord" aria-hidden="true">
        <div style={{width: ratio*100+'%'}}><i/></div>
      </div>
      <strong role="timer">{Math.ceil(run.remainingMs/1000)}s</strong>
    </div>
    <ol className="seals" aria-label="Descent progress">
      {run.questions.slice(start,start+12).map((q,i)=>{
        const index=start+i
        const answer=run.answers[index]
        const state=answer?(answer.correct?'cleared':'miss'):index===run.index?'current':'ahead'
        const label=`Question ${index+1}, ${state}`
        return <li key={q.id} className={state} aria-label={label} title={label}
          aria-current={state==='current'?'step':undefined}>
          <svg viewBox="0 0 16 16" aria-hidden="true" shapeRendering="crispEdges">
            <path fill="currentColor" d="M4 3h8v1h2v7h-2v1h-1v3H9v-2H7v2H5v-3H4v-1H2V4h2z"/>
            <path fill="#140e1e" d="M4 6h3v3H4zM9 6h3v3H9zM7 10h2v2H7z"/>
            {(state==='current'||index===11) && <path fill="currentColor" d="M0 0h2v2h3v2H2v2H0zM16 0h-2v2h-3v2h3v2h2z"/>}
            {state==='miss' && <path stroke="#310913" strokeWidth="2" d="M12 2 6 8h4l-6 6" fill="none"/>}
          </svg>
        </li>
      })}
    </ol>
  </>
}
