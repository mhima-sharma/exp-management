'use client';
import { useState } from 'react';
import { useInstall } from '@/lib/install';
import { useToast } from '@/components/feedback';

const DownloadIcon = (p) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <path d="M12 4v11" /><path d="m7 11 5 5 5-5" /><path d="M5 20h14" />
  </svg>
);

// variant="login": shows only when the browser can install (or on iOS), so it never clutters.
// variant="card":  always shown in Profile (unless installed) with manual steps as a fallback.
export default function InstallButton({ variant = 'card' }) {
  const { ready, installed, canPrompt, ios, install } = useInstall();
  const toast = useToast();
  const [help, setHelp] = useState(false);
  if (!ready) return null;

  if (installed) {
    return variant === 'card'
      ? <div className="card flex items-center gap-3 !py-3.5"><span className="w-10 h-10 grid place-items-center rounded-2xl bg-emerald-50 text-emerald-600 font-bold">✓</span><p className="text-sm font-semibold">ExpenseHub is installed on this device</p></div>
      : null;
  }
  if (variant === 'login' && !canPrompt && !ios) return null;

  async function onClick() {
    if (ios) return setHelp((h) => !h);
    const r = await install();
    if (r === 'accepted') toast('Installing ExpenseHub…');
    else if (r === 'manual') setHelp((h) => !h);
  }

  const steps = ios
    ? 'In Safari, tap the Share button, then choose “Add to Home Screen”.'
    : 'Open your browser menu (⋮) and choose “Install app” or “Add to Home screen”.';

  return (
    <div className={variant === 'login' ? 'mt-4' : ''}>
      <button type="button" onClick={onClick}
        className={variant === 'login'
          ? 'w-full flex items-center justify-center gap-2 rounded-2xl border border-[var(--line)] bg-white py-3 text-sm font-semibold text-[var(--brand)] shadow-sm active:scale-[.99]'
          : 'card w-full flex items-center gap-3 !py-3.5 text-left active:bg-gray-50'}>
        {variant === 'login'
          ? <><DownloadIcon /> Install ExpenseHub app</>
          : <>
              <span className="w-10 h-10 grid place-items-center rounded-2xl bg-violet-50 text-[var(--brand)]"><DownloadIcon /></span>
              <span className="flex-1"><span className="block font-semibold">Install app</span><span className="block text-xs text-[var(--muted)]">Add ExpenseHub to your home screen</span></span>
              <span className="text-[#b7bbd3] text-xl">›</span>
            </>}
      </button>
      {help && <p className="mt-2 rounded-xl bg-violet-50 px-3 py-2 text-xs text-violet-900" role="status">{steps}</p>}
    </div>
  );
}
