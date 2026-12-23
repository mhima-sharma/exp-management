'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { getToken, isDemo } from '@/lib/api';
import { listPending, syncPending } from '@/lib/offline';
import { useToast } from '@/components/feedback';
import '@/lib/install'; // starts capturing the browser's install prompt as early as possible
import { HomeIcon, ChartIcon, PlusIcon, TargetIcon, UserIcon } from '@/components/Icons';

const tabs = [['/', HomeIcon, 'Home'], ['/stats', ChartIcon, 'Stats'], ['/add', PlusIcon, 'Add'], ['/budget', TargetIcon, 'Budget'], ['/profile', UserIcon, 'Profile']];

// Indexable pages that anyone can open without an account. They bring their own header/footer.
const PUBLIC = ['/about', '/contact', '/privacy-policy', '/terms', '/disclaimer', '/resources'];
const isPublicPath = (p) => PUBLIC.some((x) => p === x || p.startsWith(x + '/'));

export default function Shell({ children }) {
  const path = usePathname(); const router = useRouter();
  const toast = useToast();
  const [demo, setDemo] = useState(false); const [pending, setPending] = useState(0); const [online, setOnline] = useState(true);
  const authPage = path === '/login';
  const [hasToken, setHasToken] = useState(false);
  const publicPage = isPublicPath(path);
  // The home page is a public landing page until you are signed in.
  const bare = (publicPage || path === '/') && !hasToken; // signed-in users keep the app chrome (bottom nav) on public pages too
  useEffect(() => { const t = !!getToken(); setHasToken(t); document.documentElement.dataset.auth = t ? '1' : '0'; }, [path]);

  useEffect(() => {
    if (!getToken() && !authPage && !publicPage && path !== '/') router.replace('/login');
    navigator.serviceWorker?.register('/sw.js').catch(() => {});
    if (navigator.onLine && process.env.NEXT_PUBLIC_API_URL) fetch(process.env.NEXT_PUBLIC_API_URL.replace(/\/api\/?$/, '') + '/health').catch(() => {}); // wake a sleeping server early
    setDemo(isDemo());
    const refresh = async () => setPending((await listPending()).length);
    const doSync = async () => {
      const r = await syncPending(); refresh();
      if (r.delayedSynced) toast(`${r.delayedSynced} offline transaction${r.delayedSynced > 1 ? 's' : ''} synced ✓`);
      if (r.delayedFailed) toast(`${r.delayedFailed} transaction${r.delayedFailed > 1 ? 's' : ''} could not be synced. Check History.`, 'error');
    };
    const on = () => { setOnline(true); doSync(); }; const off = () => setOnline(false);
    setOnline(navigator.onLine); refresh(); if (navigator.onLine && getToken()) doSync();
    addEventListener('online', on); addEventListener('offline', off);
    navigator.serviceWorker?.addEventListener('message', doSync);
    addEventListener('txn-queued', refresh);
    return () => { removeEventListener('online', on); removeEventListener('offline', off); removeEventListener('txn-queued', refresh); };
  }, [authPage, publicPage, router]);

  if (bare) return <>{children}</>;
  if (authPage) return <main className="min-h-screen max-w-md mx-auto px-5">{children}</main>;
  return (
    <div className="max-w-md mx-auto min-h-screen pb-28">
      {demo && <div className="bg-violet-50 text-violet-800 border-b border-violet-200 text-xs font-medium px-4 py-2 text-center">Demo mode — sample data, saved only in this browser</div>}
      {(!online || pending > 0) && (
        <div className="bg-amber-50 text-amber-900 border-b border-amber-200 text-xs font-medium px-4 py-2 text-center">
          {!online ? 'Offline — changes will sync later. ' : ''}{pending > 0 && `${pending} pending sync`}
        </div>
      )}
      {publicPage ? <div className="px-4 pt-5">{children}</div> : <main className="px-4 pt-5 space-y-0">{children}</main>}
      <nav className="fixed bottom-3 inset-x-3 max-w-md mx-auto bg-white/90 backdrop-blur border border-[var(--line)] rounded-3xl shadow-[0_12px_30px_-10px_rgba(21,24,51,.25)] flex justify-around items-end px-2 pt-2 pb-1.5">
        {tabs.map(([href, Icon, label]) => {
          const active = path === href || (href === '/profile' && publicPage);
          return href === '/add' ? (
            <Link key={href} href={href} aria-label="Add transaction" className="-mt-7 flex flex-col items-center text-[11px] font-medium text-[var(--brand)]">
              <span className="w-14 h-14 rounded-full grid place-items-center text-white bg-gradient-to-br from-[#5b4cf0] to-[#8b5cf6] shadow-lg shadow-indigo-400/50 ring-4 ring-white"><Icon size={26} /></span>
              <span className="mt-0.5">{label}</span>
            </Link>
          ) : (
            <Link key={href} href={href} className={`flex flex-col items-center gap-0.5 px-3 py-1 text-[11px] font-medium ${active ? 'text-[var(--brand)]' : 'text-[#9096b5]'}`}>
              <span className={`grid place-items-center w-10 h-7 rounded-full transition-colors ${active ? 'bg-indigo-50' : ''}`}><Icon size={21} /></span>{label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
