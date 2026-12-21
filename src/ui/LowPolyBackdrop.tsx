type Props = {
  intensity: number
}

export function LowPolyBackdrop({ intensity }: Props) {
  const glow = 0.35 + Math.min(1, intensity) * 0.45
  return (
    <svg className="poly-bg" viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true" style={{ opacity: glow }}>
      <polygon points="0,0 280,0 160,220" fill="rgba(79,70,229,0.18)" />
      <polygon points="280,0 620,0 430,180 160,220" fill="rgba(56,189,248,0.08)" />
      <polygon points="620,0 1200,0 980,210 430,180" fill="rgba(129,140,248,0.12)" />
      <polygon points="0,220 160,220 90,520 0,800" fill="rgba(15,23,42,0.4)" />
      <polygon points="160,220 430,180 390,470 90,520" fill="rgba(99,102,241,0.08)" />
      <polygon points="430,180 980,210 860,520 390,470" fill="rgba(14,165,233,0.06)" />
      <polygon points="980,210 1200,0 1200,800 860,520" fill="rgba(79,70,229,0.1)" />
      <polygon points="90,520 390,470 300,800 0,800" fill="rgba(99,102,241,0.07)" />
      <polygon points="390,470 860,520 720,800 300,800" fill="rgba(56,189,248,0.05)" />
      <polygon points="860,520 1200,800 720,800" fill="rgba(129,140,248,0.1)" />
    </svg>
  )
}
