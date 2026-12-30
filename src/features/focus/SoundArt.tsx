import { type SoundId, soundCategoryOf } from './sound-catalog'

const WHITE_NOISE_BARS = Array.from({ length: 30 }, (_, i) => ({
  x: 10 + i * 4.8,
  height: 18 + ((i * 13) % 54),
  strong: i % 2 === 0,
}))
const PIANO_WHITE_X = [28, 41.5, 55, 68.5, 82, 95.5, 109, 122.5] as const
const PIANO_BLACK_X = [37, 50.5, 77.5, 91, 104.5, 131.5] as const
const KEYBOARD_ROWS = [
  { row: 0, width: 11, xs: Array.from({ length: 8 }, (_, i) => 22 + i * 14.5) },
  { row: 1, width: 11, xs: Array.from({ length: 8 }, (_, i) => 22 + i * 14.5) },
  { row: 2, width: 14, xs: Array.from({ length: 5 }, (_, i) => 36 + i * 19) },
] as const

function RainLines({
  x,
  count,
  y2,
  opacity = 0.75,
}: {
  x: number
  count: number
  y2: number
  opacity?: number
}) {
  return (
    <>
      {Array.from({ length: count }, (_, index) => {
        const px = x + index * 9
        return (
          <line
            key={px}
            x1={px}
            y1={38 + (index % 3) * 4}
            x2={px - 5}
            y2={y2 - (index % 2) * 8}
            stroke="var(--art-ink)"
            strokeWidth="1.6"
            strokeLinecap="round"
            opacity={opacity}
          />
        )
      })}
    </>
  )
}

export function SoundArt({ id }: { id: SoundId }) {
  const category = soundCategoryOf(id)
  return (
    <svg
      className="sound-art"
      data-category={category}
      data-art={id}
      viewBox="0 0 160 100"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="160" height="100" fill="var(--art-bg)" />
      {id === 'rain' && (
        <>
          <circle cx="122" cy="26" r="15" fill="var(--art-soft)" />
          <path
            d="M36 42c0-9 7-15 16-15 5-9 15-13 25-9 10 3 15 11 14 20 8 1 13 6 13 12H30c-2-5 1-8 6-8z"
            fill="var(--art-ink)"
          />
          <RainLines x={48} count={8} y2={82} />
          <ellipse cx="80" cy="86" rx="38" ry="4" fill="var(--art-soft)" />
          <ellipse
            cx="70"
            cy="85"
            rx="12"
            ry="2.2"
            fill="none"
            stroke="var(--art-bg)"
            strokeWidth="1.4"
          />
        </>
      )}
      {id === 'heavy-rain' && (
        <>
          <rect x="0" y="0" width="160" height="34" fill="var(--art-soft)" />
          <path
            d="M24 40c0-11 9-18 20-17 6-12 20-16 32-10 11 4 17 13 16 23 9 0 16 3 18 9H18c2-3 3-5 6-5z"
            fill="var(--art-ink)"
          />
          <RainLines x={30} count={12} y2={92} opacity={0.85} />
          <RainLines x={42} count={10} y2={78} opacity={0.4} />
          <rect x="0" y="88" width="160" height="12" fill="var(--art-soft)" />
          <path
            d="M16 92c10-4 20-4 30 0s20 4 30 0 20-4 30 0 20 4 30 0"
            fill="none"
            stroke="var(--art-ink)"
            strokeWidth="1.6"
          />
        </>
      )}
      {id === 'thunderstorm' && (
        <>
          <rect x="0" y="0" width="160" height="100" fill="var(--art-soft)" opacity="0.5" />
          <path
            d="M20 38c0-10 8-16 18-15 5-10 17-14 28-9 9 4 15 12 14 21 9 0 16 3 18 9H16c1-4 2-6 4-6z"
            fill="var(--art-ink)"
          />
          <path d="M86 42l-18 25h14l-8 21 28-31H88l8-15z" fill="var(--art-accent)" />
          <RainLines x={32} count={5} y2={90} opacity={0.55} />
          <RainLines x={118} count={4} y2={84} opacity={0.55} />
          <path d="M0 94c16-5 28-5 42 0s30 5 44 0 30-5 44 0 18 3 30 0v6H0z" fill="var(--art-ink)" />
        </>
      )}
      {id === 'forest' && (
        <>
          <circle cx="126" cy="26" r="14" fill="var(--art-accent)" />
          <path
            d="M0 100V72c26-16 46-12 66-2 20 9 38 7 56-4 14-8 26-9 38-5v39z"
            fill="var(--art-soft)"
          />
          <path
            d="M42 82l14-44 14 44zM20 82l10-30 10 30zM98 82l12-38 12 38z"
            fill="var(--art-ink)"
          />
          <rect x="52" y="78" width="4" height="12" fill="var(--art-ink)" />
          <rect x="110" y="76" width="4" height="14" fill="var(--art-ink)" />
          <path
            d="M64 22q5-5 10 0M74 28q4-4 8 0"
            fill="none"
            stroke="var(--art-ink)"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </>
      )}
      {id === 'birds' && (
        <>
          <circle cx="34" cy="28" r="13" fill="var(--art-accent)" />
          <path d="M0 72c30-8 54-8 84 0s50 8 76-2v30H0z" fill="var(--art-soft)" />
          <path
            d="M96 80c8-10 22-14 32-22M112 70l-4-14 14 8"
            fill="none"
            stroke="var(--art-ink)"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M58 34q8-8 16 0q8-8 16 0M92 50q6-6 12 0q6-6 12 0M46 54q5-5 10 0q5-5 10 0"
            fill="none"
            stroke="var(--art-ink)"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </>
      )}
      {id === 'ocean' && (
        <>
          <circle cx="112" cy="26" r="16" fill="var(--art-accent)" />
          <rect x="0" y="58" width="160" height="42" fill="var(--art-soft)" />
          <path
            d="M0 60c20-8 36-8 54 0s34 8 52 0 34-8 54 0v10c-20-8-36-8-54 0s-34 8-52 0-34-8-54 0z"
            fill="var(--art-ink)"
            opacity="0.85"
          />
          <path
            d="M0 76c20-8 36-8 54 0s34 8 52 0 34-8 54 0v8c-20-8-36-8-54 0s-34 8-52 0-34-8-54 0z"
            fill="var(--art-ink)"
            opacity="0.55"
          />
          <path
            d="M0 90c20-6 36-6 54 0s34 6 52 0 34-6 54 0v10H0z"
            fill="var(--art-ink)"
            opacity="0.3"
          />
        </>
      )}
      {id === 'river' && (
        <>
          <path d="M0 0h160v100H0z" fill="var(--art-soft)" />
          <path
            d="M0 100V58c24-8 40-6 56 4 14 8 28 8 40-2 12-10 30-14 64-8v48z"
            fill="var(--art-bg)"
          />
          <path
            d="M56 100c-6-18 6-26 22-32 18-6 22-22 8-34-10-9-8-22 8-34h26c-18 12-20 24-8 34 16 13 8 34-12 42-14 6-18 14-14 24z"
            fill="var(--art-soft)"
          />
          <path
            d="M62 100c-4-16 8-24 22-30 18-7 24-24 10-36-9-8-7-20 6-30"
            fill="none"
            stroke="var(--art-ink)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M40 86q10-4 18 0M100 76q12-5 22-1"
            fill="none"
            stroke="var(--art-ink)"
            strokeWidth="1.6"
            strokeLinecap="round"
            opacity="0.5"
          />
          <circle cx="26" cy="26" r="11" fill="var(--art-accent)" />
        </>
      )}
      {id === 'wind' && (
        <>
          <path d="M0 100V70c30-14 54-12 78 0s50 12 82-4v34z" fill="var(--art-soft)" />
          <path
            d="M22 34h58c12 0 12-16 0-16-7 0-10 5-9 9M16 48h84c14 0 15-18 2-18M34 62h56c11 0 11 14 0 14-6 0-9-4-8-8"
            fill="none"
            stroke="var(--art-ink)"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path d="M112 28q12-14 20 0-12 12-20 0z" fill="var(--art-accent)" />
          <path
            d="M122 34l-4 16"
            stroke="var(--art-accent)"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </>
      )}
      {id === 'fireplace' && (
        <>
          <path d="M30 100V52c0-24 20-42 50-42s50 18 50 42v48z" fill="var(--art-soft)" />
          <path d="M44 100V56c0-17 15-30 36-30s36 13 36 30v44z" fill="var(--art-ink)" />
          <path
            d="M80 84c-18 0-24-14-16-28 3-5 5-10 4-16 12 6 18 16 16 26 6-4 8-10 8-16 12 12 12 34-12 34z"
            fill="var(--art-accent)"
          />
          <rect x="46" y="84" width="68" height="8" rx="4" fill="var(--art-bg)" />
          <rect x="0" y="92" width="160" height="8" fill="var(--art-ink)" opacity="0.35" />
        </>
      )}
      {id === 'coffee-shop' && (
        <>
          <path
            d="M0 30c14-8 26-8 40 0s26 8 40 0 26-8 40 0 26 8 40 0v20H0z"
            fill="var(--art-soft)"
          />
          <circle cx="128" cy="20" r="12" fill="var(--art-accent)" />
          <rect x="52" y="48" width="48" height="30" rx="6" fill="var(--art-ink)" />
          <path
            d="M100 54h6c10 0 10 16 0 16h-6"
            fill="none"
            stroke="var(--art-ink)"
            strokeWidth="4"
          />
          <ellipse cx="76" cy="82" rx="34" ry="5" fill="var(--art-soft)" />
          <path
            d="M66 42c-5-6 5-9 0-15M78 42c-5-6 5-9 0-15M90 42c-5-6 5-9 0-15"
            fill="none"
            stroke="var(--art-ink)"
            strokeWidth="1.8"
            strokeLinecap="round"
            opacity="0.6"
          />
        </>
      )}
      {id === 'rainy-window' && (
        <>
          <rect x="24" y="10" width="112" height="80" rx="4" fill="var(--art-soft)" />
          <rect
            x="24"
            y="10"
            width="112"
            height="80"
            rx="4"
            fill="none"
            stroke="var(--art-ink)"
            strokeWidth="4"
          />
          <path d="M80 10v80M24 50h112" stroke="var(--art-ink)" strokeWidth="3" />
          <circle cx="52" cy="30" r="8" fill="var(--art-accent)" />
          <path
            d="M40 22l-2 10M58 42l-2 9M104 24l-2 9M118 62l-2 10M44 66l-2 10M98 68l-2 8"
            stroke="var(--art-ink)"
            strokeWidth="1.8"
            strokeLinecap="round"
            opacity="0.65"
          />
        </>
      )}
      {id === 'cozy-cabin' && (
        <>
          <rect x="0" y="70" width="160" height="30" fill="var(--art-soft)" />
          <path d="M36 54L84 20l48 34v46H36z" fill="var(--art-ink)" opacity="0.16" />
          <path
            d="M30 54L84 16l54 38"
            fill="none"
            stroke="var(--art-ink)"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <rect x="44" y="54" width="80" height="46" fill="var(--art-soft)" />
          <rect x="64" y="64" width="18" height="18" fill="var(--art-accent)" />
          <rect x="92" y="66" width="16" height="34" fill="var(--art-ink)" />
          <rect x="108" y="24" width="10" height="22" fill="var(--art-ink)" />
          <path
            d="M112 20c-4-6 4-9 2-15M120 18c3-5 0-8 4-12"
            fill="none"
            stroke="var(--art-ink)"
            strokeWidth="1.8"
            strokeLinecap="round"
            opacity="0.55"
          />
          <path d="M14 88l8-28 8 28zM134 88l9-32 9 32z" fill="var(--art-ink)" opacity="0.7" />
        </>
      )}
      {id === 'library' && (
        <>
          <rect x="18" y="14" width="92" height="72" fill="var(--art-soft)" />
          <path d="M18 38h92M18 62h92" stroke="var(--art-ink)" strokeWidth="3" />
          <rect x="26" y="20" width="8" height="18" fill="var(--art-ink)" />
          <rect x="36" y="24" width="7" height="14" fill="var(--art-accent)" />
          <rect x="45" y="18" width="9" height="20" fill="var(--art-ink)" opacity="0.65" />
          <rect x="58" y="22" width="7" height="16" fill="var(--art-ink)" />
          <rect x="68" y="19" width="10" height="19" fill="var(--art-accent)" opacity="0.75" />
          <rect x="82" y="23" width="8" height="15" fill="var(--art-ink)" />
          <rect x="28" y="44" width="9" height="18" fill="var(--art-ink)" opacity="0.7" />
          <rect x="40" y="42" width="8" height="20" fill="var(--art-accent)" />
          <rect x="52" y="46" width="10" height="16" fill="var(--art-ink)" />
          <rect x="66" y="43" width="7" height="19" fill="var(--art-ink)" opacity="0.6" />
          <rect x="78" y="45" width="9" height="17" fill="var(--art-accent)" opacity="0.7" />
          <circle cx="128" cy="34" r="12" fill="var(--art-accent)" />
          <path
            d="M128 22v24M122 48h12"
            stroke="var(--art-ink)"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </>
      )}
      {id === 'night' && (
        <>
          <circle cx="112" cy="28" r="18" fill="var(--art-accent)" />
          <circle cx="120" cy="22" r="15" fill="var(--art-bg)" />
          <circle cx="42" cy="22" r="2" fill="var(--art-accent)" />
          <circle cx="66" cy="34" r="1.6" fill="var(--art-accent)" />
          <circle cx="88" cy="16" r="1.4" fill="var(--art-accent)" />
          <path d="M0 100V78c24-12 44-10 66 0s40 10 60 0 26-10 34-8v30z" fill="var(--art-soft)" />
          <path d="M28 92l12-40 12 40zM124 92l9-30 9 30z" fill="var(--art-ink)" />
        </>
      )}
      {id === 'deep-ambient' && (
        <>
          <circle cx="80" cy="50" r="36" fill="none" stroke="var(--art-soft)" strokeWidth="10" />
          <circle cx="80" cy="50" r="24" fill="none" stroke="var(--art-accent)" strokeWidth="5" />
          <circle cx="80" cy="50" r="11" fill="var(--art-accent)" />
          <path d="M0 84h160" stroke="var(--art-ink)" strokeWidth="1.6" opacity="0.4" />
          <path d="M20 84v8M140 84v8" stroke="var(--art-ink)" strokeWidth="1.6" opacity="0.4" />
        </>
      )}
      {id === 'space' && (
        <>
          <circle cx="46" cy="22" r="1.8" fill="var(--art-accent)" />
          <circle cx="124" cy="18" r="1.6" fill="var(--art-accent)" />
          <circle cx="104" cy="44" r="1.4" fill="var(--art-soft)" />
          <circle cx="20" cy="64" r="1.5" fill="var(--art-accent)" />
          <ellipse
            cx="82"
            cy="54"
            rx="54"
            ry="16"
            fill="none"
            stroke="var(--art-soft)"
            strokeWidth="2.4"
            transform="rotate(-18 82 54)"
          />
          <circle cx="82" cy="54" r="26" fill="var(--art-accent)" />
          <path
            d="M62 46c12 8 28 10 44 4M58 58c16 8 36 8 50-2"
            fill="none"
            stroke="var(--art-bg)"
            strokeWidth="3"
            strokeLinecap="round"
            opacity="0.5"
          />
        </>
      )}
      {id === 'brown-noise' && (
        <>
          <path
            d="M0 34c14-10 24-10 38 0s26 10 40 0 26-10 42 0 24 10 40 0v10c-16 10-26 10-40 0s-26-10-42 0-26 10-40 0-24-10-38 0z"
            fill="var(--art-ink)"
          />
          <path
            d="M0 54c14-8 24-8 38 0s26 8 40 0 26-8 42 0 24 8 40 0v8c-16 8-26 8-40 0s-26-8-42 0-26 8-40 0-24-8-38 0z"
            fill="var(--art-accent)"
            opacity="0.8"
          />
          <path
            d="M0 72c14-6 24-6 38 0s26 6 40 0 26-6 42 0 24 6 40 0v8c-16 6-26 6-40 0s-26-6-42 0-26 6-40 0-24-6-38 0z"
            fill="var(--art-soft)"
          />
        </>
      )}
      {id === 'white-noise' && (
        <>
          {WHITE_NOISE_BARS.map((bar) => (
            <rect
              key={bar.x}
              x={bar.x}
              y={50 - bar.height / 2}
              width="2.2"
              height={bar.height}
              rx="1.1"
              fill="var(--art-ink)"
              opacity={bar.strong ? 0.85 : 0.45}
            />
          ))}
          <path d="M0 50h160" stroke="var(--art-accent)" strokeWidth="2" />
        </>
      )}
      {id === 'pink-noise' && (
        <>
          <path
            d="M0 36c20-16 34-16 54 0s34 16 52 0 34-16 54 0v10c-20 14-34 14-54 0s-32-14-52 0-34 14-54 0z"
            fill="var(--art-soft)"
          />
          <path
            d="M0 58c20-12 34-12 54 0s34 12 52 0 34-12 54 0v8c-20 12-34 12-54 0s-34-12-52 0-34 12-54 0z"
            fill="var(--art-accent)"
            opacity="0.85"
          />
          <path
            d="M0 78c20-8 34-8 54 0s34 8 52 0 34-8 54 0v8c-20 8-34 8-54 0s-34-8-52 0-34 8-54 0z"
            fill="var(--art-ink)"
            opacity="0.6"
          />
        </>
      )}
      {id === 'soft-piano' && (
        <>
          <rect x="22" y="34" width="116" height="48" rx="4" fill="var(--art-ink)" />
          {PIANO_WHITE_X.map((x) => (
            <rect key={x} x={x} y="38" width="11" height="40" rx="1.5" fill="var(--art-bg)" />
          ))}
          {PIANO_BLACK_X.map((x) => (
            <rect key={x} x={x} y="38" width="7" height="24" rx="1" fill="var(--art-accent)" />
          ))}
          <circle cx="122" cy="20" r="6" fill="var(--art-accent)" />
          <path
            d="M128 20V6l10 3"
            fill="none"
            stroke="var(--art-accent)"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
      {id === 'minimal-ambient' && (
        <>
          <circle cx="80" cy="50" r="30" fill="var(--art-accent)" />
          <path
            d="M22 72c20-18 40-18 58 0s36 18 58 0"
            fill="none"
            stroke="var(--art-ink)"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <rect x="118" y="18" width="10" height="10" fill="var(--art-soft)" />
          <path
            d="M20 28h18M20 34h10"
            stroke="var(--art-ink)"
            strokeWidth="1.8"
            strokeLinecap="round"
            opacity="0.5"
          />
        </>
      )}
      {id === 'study-room' && (
        <>
          <rect x="18" y="66" width="124" height="8" rx="2" fill="var(--art-ink)" />
          <path d="M52 40l10-26 28 10-10 26z" fill="var(--art-accent)" />
          <path
            d="M52 40l6 10M90 24l4 9"
            stroke="var(--art-ink)"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path d="M38 66c10-8 24-8 34 0z" fill="var(--art-ink)" opacity="0.7" />
          <circle
            cx="116"
            cy="42"
            r="16"
            fill="var(--art-soft)"
            stroke="var(--art-ink)"
            strokeWidth="3"
          />
          <path
            d="M116 42V32M116 42l7 5"
            stroke="var(--art-ink)"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <rect x="30" y="80" width="100" height="6" rx="2" fill="var(--art-soft)" />
        </>
      )}
      {id === 'keyboard' && (
        <>
          <rect
            x="14"
            y="26"
            width="132"
            height="54"
            rx="8"
            fill="var(--art-soft)"
            stroke="var(--art-ink)"
            strokeWidth="3"
          />
          {KEYBOARD_ROWS.map((row) => (
            <g key={row.row}>
              {row.xs.map((x) => (
                <rect
                  key={x}
                  x={x}
                  y={33 + row.row * 14}
                  width={row.width}
                  height="10"
                  rx="2"
                  fill="var(--art-ink)"
                  opacity={row.row === 1 ? 0.65 : 0.9}
                />
              ))}
            </g>
          ))}
          <path
            d="M36 18c6-8 14-8 20 0M88 16c6-8 14-8 20 0"
            fill="none"
            stroke="var(--art-accent)"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </>
      )}
      {id === 'cafe-background' && (
        <>
          <rect x="26" y="14" width="108" height="76" fill="var(--art-soft)" />
          <path d="M26 14h108v16H26z" fill="var(--art-ink)" />
          {[0, 1, 2, 3, 4, 5].map((index) => (
            <rect
              key={index}
              x={34 + index * 18}
              y="16"
              width="9"
              height="12"
              fill="var(--art-accent)"
            />
          ))}
          <rect
            x="40"
            y="42"
            width="34"
            height="24"
            rx="4"
            fill="var(--art-bg)"
            stroke="var(--art-ink)"
            strokeWidth="2.6"
          />
          <path d="M74 47h5c8 0 8 12 0 12h-5" fill="none" stroke="var(--art-ink)" strokeWidth="3" />
          <path
            d="M108 38v46M96 40c6 0 20 0 24 0"
            stroke="var(--art-ink)"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="108" cy="74" r="10" fill="var(--art-accent)" />
        </>
      )}
      {id === 'quiet-office' && (
        <>
          <rect x="0" y="72" width="160" height="28" fill="var(--art-soft)" />
          <rect x="30" y="26" width="66" height="42" rx="5" fill="var(--art-ink)" />
          <rect x="36" y="32" width="54" height="30" rx="2" fill="var(--art-bg)" opacity="0.85" />
          <path d="M56 68h14v8H56z" fill="var(--art-ink)" />
          <path d="M46 76h34" stroke="var(--art-ink)" strokeWidth="3" strokeLinecap="round" />
          <rect x="112" y="42" width="26" height="30" rx="3" fill="var(--art-accent)" />
          <path
            d="M118 42c0-12 14-12 14 0M125 24v18"
            fill="none"
            stroke="var(--art-ink)"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path
            d="M116 58h18"
            stroke="var(--art-bg)"
            strokeWidth="2.4"
            strokeLinecap="round"
            opacity="0.7"
          />
        </>
      )}
      {id === 'lofi-ambient' && (
        <>
          <circle cx="62" cy="52" r="38" fill="var(--art-ink)" />
          <circle cx="62" cy="52" r="27" fill="none" stroke="var(--art-soft)" strokeWidth="1.6" />
          <circle cx="62" cy="52" r="17" fill="none" stroke="var(--art-soft)" strokeWidth="1.6" />
          <circle cx="62" cy="52" r="8" fill="var(--art-accent)" />
          <circle cx="62" cy="52" r="2.4" fill="var(--art-bg)" />
          <path d="M118 20l-22 58" stroke="var(--art-ink)" strokeWidth="4" strokeLinecap="round" />
          <path
            d="M122 76l-8 10"
            stroke="var(--art-accent)"
            strokeWidth="6"
            strokeLinecap="round"
          />
          <circle cx="128" cy="30" r="9" fill="var(--art-accent)" opacity="0.8" />
        </>
      )}
    </svg>
  )
}
