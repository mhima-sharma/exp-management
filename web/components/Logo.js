// ExpenseHub mark: a bold "E" with a rupee coin tucked into its corner. Original artwork.
// variant "gradient" = purple tile, white E. "white" = white tile (for use on purple backgrounds).
export function Logo({ size = 48, variant = 'gradient' }) {
  const white = variant === 'white';
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label="ExpenseHub" style={{ display: 'block', filter: white ? undefined : 'drop-shadow(0 8px 14px rgba(91,76,240,.35))' }}>
      <defs>
        <linearGradient id="eh-g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#4a3ce0" /><stop offset=".55" stopColor="#6a4df0" /><stop offset="1" stopColor="#9b6cf7" /></linearGradient>
        <linearGradient id="eh-c" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fde68a" /><stop offset="1" stopColor="#f59e0b" /></linearGradient>
      </defs>
      <rect width="100" height="100" rx="24" fill={white ? '#fff' : 'url(#eh-g)'} />
      <g fill={white ? '#5b4cf0' : '#fff'}>
        <rect x="20" y="20" width="11" height="56" rx="5.5" /><rect x="20" y="20" width="36" height="11" rx="5.5" />
        <rect x="20" y="42.5" width="28" height="11" rx="5.5" /><rect x="20" y="65" width="36" height="11" rx="5.5" />
      </g>
      <circle cx="68" cy="66" r="20" fill="url(#eh-c)" stroke={white ? '#fff' : '#6a4df0'} strokeWidth="4" />
      <circle cx="68" cy="66" r="15" fill="none" stroke="#b45309" strokeOpacity=".45" strokeWidth="1.5" />
      <g transform="translate(68 66)" fill="none" stroke="#3b2fc0" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M-6.5 -8H6.5" /><path d="M-6.5 -3H6.5" /><path d="M-6.5 -8H0.5C5.5 -8 5.5 1.5 0.5 1.5H-6.5L3.5 11" />
      </g>
    </svg>
  );
}
