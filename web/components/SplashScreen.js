'use client';
import { useEffect, useState } from 'react';
import { Logo } from './Icons';

// Branded launch screen. Shown once per browser session (and on every cold start of the installed app).
export default function SplashScreen() {
  const [phase, setPhase] = useState('show'); // show -> hide -> gone
  useEffect(() => {
    if (sessionStorage.getItem('splash-seen')) return setPhase('gone');
    sessionStorage.setItem('splash-seen', '1');
    const a = setTimeout(() => setPhase('hide'), 1500);
    const b = setTimeout(() => setPhase('gone'), 2000);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);
  if (phase === 'gone') return null;
  return (
    <div role="status" aria-label="Loading ExpenseHub" className={`splash ${phase === 'hide' ? 'splash-out' : ''}`}>
      <span className="splash-orb splash-orb-a" /><span className="splash-orb splash-orb-b" />
      <div className="splash-logo"><Logo size={96} variant="white" /></div>
      <h1 className="splash-title">ExpenseHub</h1>
      <p className="splash-tag">Track. Budget. Save.</p>
      <div className="splash-dots" aria-hidden="true"><i /><i /><i /></div>
    </div>
  );
}
