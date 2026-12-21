import { RANK_TIERS } from '../lib/ranks'
import type { BadgeId, Profile } from '../lib/types'

const marks: Record<string, [string, string]> = {
  music: ['#ff8498', 'M6 3h12v12h-2V7H8v10H6zM2 15h6v4H2zm10-2h6v4h-6z'],
  entertainment: ['#dfacff', 'M1 5h18v12H1zm3 2v8h12V7zM6 1h2v2H6zm6 0h2v2h-2zM8 9l5 2-5 2z'],
  science: ['#adf675', 'M6 1h8v2h-1v5l6 9v2H1v-2l6-9V3H6zm3 2v6l-2 3h6l-2-3V3z'],
  history: ['#ffbc7d', 'M1 6l9-5 9 5v2H1zm2 3h3v7H3zm6 0h2v7H9zm5 0h3v7h-3zM1 17h18v2H1z'],
  geography: [
    '#62edbf',
    'M6 1h8v2h3v3h2v8h-2v3h-3v2H6v-2H3v-3H1V6h2V3h3zM4 6v5h4v4h2v-5h3V7H8V4zM14 13h2v2h-2z',
  ],
  sports: [
    '#ff9564',
    'M4 2h12v2h4v5l-4 3h-3v2h-2v3h4v2H5v-2h4v-3H7v-2H4L0 9V4h4zm0 4H2v2l2 2zm12 0v4l2-2V6z',
  ],
  literature: ['#ff92bc', 'M1 3h5l3 2v13l-3-2H1zm18 0h-5l-3 2v13l3-2h5z'],
  'games-tech': [
    '#77cfff',
    'M3 4h14l3 12h-4l-3-3H7l-3 3H0zm2 2v2H3v2h2v2h2v-2h2V8H7V6zm7 3h2v2h-2zm3-2h2v2h-2z',
  ],
  'food-drink': ['#ffab50', 'M2 7h16v2h-1v6h-3v2H6v-2H3V9H2zm3-6h2v4H5zm4 2h2v3H9zm4-2h2v4h-2z'],
  'art-culture': ['#ffe594', 'M2 2l8 2 8-2v10l-6 6H8l-6-6zm2 5v2l4 1V8zm12 0-4 1v2l4-1zM7 12l3 3 3-3z'],
}
export function Book({ id }: { id: string }) {
  const [color, path] = marks[id] ?? marks.literature
  return (
    <svg className="book" viewBox="0 0 30 36" color={color} shapeRendering="crispEdges" aria-hidden="true">
      <path fill="currentColor" d="M1 1h27v33H1z" />
      <path fill="#251624" d="M3 3h23v27H3z" />
      <path fill="#ffda93" d="M5 31h20v2H5zM4 3h1v27H4z" />
      <path transform="translate(5 6)" fill="currentColor" fillRule="evenodd" d={path} />
    </svg>
  )
}

export function Crest({ name }: { name: string }) {
  const tier = Math.max(
    0,
    RANK_TIERS.findIndex((t) => t.name === name),
  )
  return (
    <svg
      className="crest"
      shapeRendering="crispEdges"
      viewBox="0 0 32 24"
      aria-hidden="true"
      color={['#cd8054', '#c4d7ed', '#ffcf53', '#6affea', '#ff6945', '#e298ff'][tier]}
    >
      {tier > 1 && <path fill="currentColor" d="M0 4l10 4v12l-6-5h3l-5-5h3zM32 4 22 8v12l6-5h-3l5-5h-3z" />}
      <path fill="currentColor" d="M7 4h18v12l-9 7-9-7z" />
      <path fill="#24142d" d="M9 6h14v9l-7 5-7-5z" />
      <path fill="currentColor" d="M12 8h8v6h-2v2h-4v-2h-2z" />
      <path fill="#261522" d="M13 10h2v2h-2zm4 0h2v2h-2z" />
      {tier > 3 && <path fill="#ffd473" d="M10 0l4 3 2-3 2 3 4-3v5H10z" />}
    </svg>
  )
}

const skins: [string, string, BadgeId?][] = [
  ['ember', 'Ember'],
  ['frost', 'Frost', 'first-ladder'],
  ['venom', 'Venom', 'category-perfect'],
  ['void', 'Void', 'centurion'],
]
export function Wardrobe({ profile, choose }: { profile: Profile; choose: (id: string) => void }) {
  return (
    <div className="wardrobe">
      {skins.map(([id, name, badge]) => {
        const locked = badge && !profile.badges.includes(badge)
        return (
          <button
            key={id}
            className="secondary-btn"
            disabled={locked}
            aria-pressed={(profile.skin ?? 'ember') === id}
            onClick={() => choose(id)}
          >
            {name}
            {locked ? ' · Locked' : ''}
          </button>
        )
      })}
    </div>
  )
}
