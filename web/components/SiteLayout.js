import Link from 'next/link';
import { Logo } from '@/components/Logo';
import OpenAppLink from '@/components/OpenAppLink';
import { SITE_NAME } from '@/lib/site';

const NAV = [['/about', 'About'], ['/resources', 'Resources'], ['/contact', 'Contact']];
const LEGAL = [['/privacy-policy', 'Privacy Policy'], ['/terms', 'Terms of Service'], ['/disclaimer', 'Disclaimer']];

// Chrome for the public (logged-out, indexable) pages. Server component: no JS needed.
export default function SiteLayout({ children }) {
  return (
    <div className="site-wrap min-h-screen flex flex-col">
      <Link href="/profile" className="app-only sticky top-0 z-30 -mx-4 -mt-5 px-4 pt-4 pb-3 mb-3 items-center gap-3 font-semibold bg-[#eef0fb]/90 backdrop-blur" aria-label="Back to profile"><span className="w-10 h-10 grid place-items-center rounded-2xl bg-white border border-[var(--line)] shadow-sm text-xl text-[var(--brand)]">‹</span><span className="text-sm text-[var(--muted)]">Profile · About &amp; legal</span></Link>
      <header className="site-chrome border-b border-[var(--line)] bg-white/90 backdrop-blur sticky top-0 z-20">
        <div className="max-w-4xl mx-auto px-4 py-2 flex flex-wrap items-center gap-x-4 gap-y-1">
          <Link href="/" className="mr-auto flex items-center gap-2 font-extrabold tracking-tight"><Logo size={30} />{SITE_NAME}</Link>
          <nav aria-label="Main" className="order-3 sm:order-none w-full sm:w-auto flex justify-center gap-6 text-sm font-medium text-[var(--muted)] pb-1 sm:pb-0">
            {NAV.map(([h, l]) => <Link key={h} href={h} className="hover:text-[var(--brand)]">{l}</Link>)}
          </nav>
          <OpenAppLink className="whitespace-nowrap rounded-xl bg-[var(--brand)] text-white px-3.5 py-1.5 text-sm font-semibold" />
        </div>
      </header>
      <main className="site-main flex-1 w-full max-w-4xl mx-auto px-4 py-8">{children}</main>
      <footer className="site-chrome border-t border-[var(--line)] bg-white/70 mt-8">
        <div className="max-w-4xl mx-auto px-4 py-8 grid gap-6 sm:grid-cols-3 text-sm">
          <div><p className="font-bold">{SITE_NAME}</p><p className="text-[var(--muted)] mt-1">A free, privacy-minded expense tracker and budget planner that keeps working without internet.</p></div>
          <nav aria-label="Explore"><p className="font-bold mb-1">Explore</p><ul className="space-y-1 text-[var(--muted)]"><li><Link href="/">Home</Link></li>{NAV.map(([h, l]) => <li key={h}><Link href={h}>{l}</Link></li>)}</ul></nav>
          <nav aria-label="Legal"><p className="font-bold mb-1">Legal</p><ul className="space-y-1 text-[var(--muted)]">{LEGAL.map(([h, l]) => <li key={h}><Link href={h}>{l}</Link></li>)}</ul></nav>
        </div>
        <p className="text-center text-xs text-[var(--muted)] pb-6">© {new Date().getFullYear()} {SITE_NAME}. All rights reserved.</p>
      </footer>
    </div>
  );
}

// Shared prose wrapper for text pages.
export function Prose({ children }) {
  return <article className="prose-page card !p-6 sm:!p-8 leading-7 text-[15px] space-y-4 [&_h1]:text-3xl [&_h1]:font-extrabold [&_h1]:tracking-tight [&_h2]:text-xl [&_h2]:font-bold [&_h2]:pt-3 [&_h3]:font-bold [&_ul]:list-disc [&_ul]:pl-6 [&_ul]:space-y-1.5 [&_ol]:list-decimal [&_ol]:pl-6 [&_ol]:space-y-1.5 [&_a]:text-[var(--brand)] [&_a]:underline">{children}</article>;
}
