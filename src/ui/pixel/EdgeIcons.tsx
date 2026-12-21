// A two-by-two grid mirrors the answer positions. The arrows exchange two cards.
export function CornerCutterIcon() {
  return <svg viewBox="0 0 24 18" aria-hidden="true">
    <path fill="#89ffdc" d="M3 1h7v7H3zM14 10h7v7h-7z"/>
    <path fill="#22858c" d="M4 6h5v1H4zM15 15h5v1h-5z"/>
    <path stroke="#ff755b" strokeWidth="2" d="m14 1 7 7m0-7-7 7M3 10l7 7m0-7-7 7"/>
  </svg>
}

export function DoubleDipIcon() {
  return <svg viewBox="0 0 24 18" aria-hidden="true">
    {[0,12].map(x=><g key={x} transform={`translate(${x} 3)`}>
      <path fill={x?'#ff5372':'#ffd19b'} d="M0 2h2V0h3v2h1V0h3v2h2v5H9v2H7v2H4V9H2V7H0z"/>
      <path fill="#fff7d5" d="M2 2h2v2H2z"/>
    </g>)}
  </svg>
}

export function SwapIcon() {
  return <svg viewBox="0 0 24 18" aria-hidden="true">
    <path fill="#cdacff" d="M1 2h8v12H1zM15 4h8v12h-8z"/>
    <path fill="#332049" d="M3 4h4v2H3zM3 8h3v1H3zM17 10h4v2h-4z"/>
    <path stroke="#ffe587" strokeWidth="2" fill="none" d="M8 4h6l-3-3m5 13h-6l3 3"/>
  </svg>
}
