export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      className={className ? `brand-mark ${className}` : 'brand-mark'}
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
    >
      <rect className="brand-mark-tile" x="1.5" y="1.5" width="61" height="61" rx="14" />
      <circle className="brand-mark-ring" cx="32" cy="32" r="14" />
      <circle className="brand-mark-gap" cx="42.25" cy="21.75" r="6.75" />
      <circle className="brand-mark-dot" cx="42.25" cy="21.75" r="4.25" />
    </svg>
  )
}
