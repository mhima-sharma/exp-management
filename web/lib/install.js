'use client';
import { useEffect, useState } from 'react';

// Chrome/Edge/Android fire `beforeinstallprompt` once, early. Capture it at module load
// (this file is imported by Shell on every page) so a button rendered later can still use it.
let deferred = null;
let installedFlag = false;
const subs = new Set();
const emit = () => subs.forEach((f) => f());

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; emit(); });
  window.addEventListener('appinstalled', () => { deferred = null; installedFlag = true; emit(); });
}

export function useInstall() {
  const [env, setEnv] = useState({ ready: false, standalone: false, ios: false });
  const [, tick] = useState(0);
  useEffect(() => {
    const ua = navigator.userAgent;
    const ios = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    setEnv({ ready: true, standalone, ios });
    const f = () => tick((n) => n + 1);
    subs.add(f);
    return () => { subs.delete(f); };
  }, []);

  // Resolves 'accepted' | 'dismissed' | 'manual' (no native prompt available: show instructions).
  async function install() {
    if (!deferred) return 'manual';
    const ev = deferred; deferred = null; emit();
    ev.prompt();
    const { outcome } = await ev.userChoice.catch(() => ({ outcome: 'dismissed' }));
    return outcome;
  }
  return { ...env, installed: env.standalone || installedFlag, canPrompt: !!deferred, install };
}
