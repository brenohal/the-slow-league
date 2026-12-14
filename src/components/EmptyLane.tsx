/**
 * The empty lane, drawn: a start post, a measured lane and the line at the
 * leaf. It is geometry, not an illustration, and it stands for the page that
 * has nothing on it.
 */
export function EmptyLane() {
  return (
    <svg
      className="blank__mark"
      width="196"
      height="36"
      viewBox="0 0 196 36"
      role="img"
      aria-label="An empty lane, from the start post to the finish"
      focusable="false"
    >
      <line x1="2" y1="24" x2="194" y2="24" stroke="currentColor" strokeWidth="1" />
      <line x1="2" y1="6" x2="2" y2="32" stroke="currentColor" strokeWidth="2.5" />
      <line x1="7" y1="6" x2="7" y2="32" stroke="currentColor" strokeWidth="1" />
      <g stroke="currentColor" strokeWidth="1.5" opacity="0.85">
        <line x1="185" y1="8" x2="185" y2="32" />
        <line x1="191" y1="8" x2="191" y2="32" />
      </g>
      <line x1="185" y1="12" x2="191" y2="12" stroke="currentColor" strokeWidth="1" />
      <line x1="185" y1="20" x2="191" y2="20" stroke="currentColor" strokeWidth="1" />
      <line x1="185" y1="28" x2="191" y2="28" stroke="currentColor" strokeWidth="1" />
      <g fill="currentColor">
        <circle cx="52" cy="24" r="1.4" />
        <circle cx="86" cy="24" r="1.4" opacity="0.6" />
        <circle cx="120" cy="24" r="1.4" opacity="0.3" />
      </g>
    </svg>
  )
}
