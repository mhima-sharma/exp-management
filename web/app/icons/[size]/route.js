import { ImageResponse } from 'next/og';

// PNG app icons generated on demand: /icons/192, /icons/512, /icons/180 (iOS), /icons/maskable-512.
// "maskable" keeps the mark inside the central safe zone so Android can crop it to any shape.
export async function GET(_req, { params }) {
  const { size: raw } = await params;
  const maskable = raw.startsWith('maskable-');
  const size = Math.min(1024, Math.max(48, parseInt(raw.replace('maskable-', ''), 10) || 192));
  const mark = Math.round(size * (maskable ? 0.66 : 0.84));
  const radius = maskable ? 0 : Math.round(size * 0.22);
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: radius,
        background: 'linear-gradient(135deg, #4a3ce0 0%, #6a4df0 50%, #9b6cf7 100%)' }}>
        <svg width={mark} height={mark} viewBox="0 0 100 100">
          <defs><linearGradient id="c" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fde68a" /><stop offset="1" stopColor="#f59e0b" /></linearGradient></defs>
          <g fill="#ffffff">
            <rect x="20" y="20" width="11" height="56" rx="5.5" /><rect x="20" y="20" width="36" height="11" rx="5.5" />
            <rect x="20" y="42.5" width="28" height="11" rx="5.5" /><rect x="20" y="65" width="36" height="11" rx="5.5" />
          </g>
          <circle cx="68" cy="66" r="20" fill="url(#c)" stroke="#6a4df0" strokeWidth="4" />
          <circle cx="68" cy="66" r="15" fill="none" stroke="#b45309" strokeOpacity="0.45" strokeWidth="1.5" />
          <g transform="translate(68 66)" fill="none" stroke="#3b2fc0" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M-6.5 -8H6.5" /><path d="M-6.5 -3H6.5" /><path d="M-6.5 -8H0.5C5.5 -8 5.5 1.5 0.5 1.5H-6.5L3.5 11" />
          </g>
        </svg>
      </div>
    ),
    { width: size, height: size, headers: { 'Cache-Control': 'public, max-age=3600' } },
  );
}
