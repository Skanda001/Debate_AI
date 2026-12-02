/**
 * Minimal geometric duality mark representing competing models evaluated side by side.
 */
export default function BrandMark({ size = 20 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="brand-mark-svg"
    >
      <circle cx="9.5" cy="12" r="6.5" fill="currentColor" />
      <circle
        cx="15.5"
        cy="12"
        r="5.75"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <rect x="11.25" y="4" width="1.5" height="16" fill="var(--accent, #e8581c)" />
    </svg>
  );
}
