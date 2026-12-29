export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      className={className ? `brand-mark ${className}` : 'brand-mark'}
      viewBox="0 0 64 64"
      aria-hidden="true"
      focusable="false"
    >
      <path className="brand-mark-tile" d="M17 5H59V47L47 59H5V17Z" strokeLinejoin="miter" />
      <path className="brand-mark-page" d="M27.25 13.5H45.25V42L36.75 50.5H18.75V22Z" />
      <circle className="brand-mark-sun" cx="32" cy="32" r="5.5" />
    </svg>
  )
}
