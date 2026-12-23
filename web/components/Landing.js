import Link from 'next/link';
import SiteLayout from '@/components/SiteLayout';
import { ARTICLES } from '@/lib/articles';
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '@/lib/site';

const FEATURES = [
  ['Track every rupee', 'Log income and expenses in seconds, with categories, wallets and optional receipt photos.'],
  ['Budgets that warn you', 'Set a monthly budget overall or per category and get alerted before you overspend.'],
  ['Works offline', 'No signal? Add transactions anyway. They are saved on your device and synced when you are back online.'],
  ['Recurring transactions', 'Add rent, salary or subscriptions once and let them repeat on schedule.'],
  ['Clear reports', 'See spending by category and over time, so you know where your money actually goes.'],
  ['Install like an app', 'Add it to your home screen from the browser. No app store needed.'],
];

// Public home page shown to logged-out visitors (and search engines).
export default function Landing() {
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebSite', name: SITE_NAME, url: SITE_URL, description: SITE_DESCRIPTION },
    { '@type': 'Organization', name: SITE_NAME, url: SITE_URL },
    { '@type': 'WebApplication', name: SITE_NAME, url: SITE_URL, applicationCategory: 'FinanceApplication', operatingSystem: 'Any (web browser)', offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' } },
  ] };
  return (
    <div className="landing-only">
      <SiteLayout>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
        <section className="text-center py-8">
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight">Know where your money goes.</h1>
          <p className="mt-4 text-lg text-[var(--muted)] max-w-2xl mx-auto">{SITE_NAME} is a free expense tracker and budget planner that keeps working even without internet.</p>
          <div className="mt-6 flex gap-3 justify-center flex-wrap">
            <Link href="/login" className="rounded-2xl bg-gradient-to-br from-[#5b4cf0] to-[#8b5cf6] text-white font-semibold px-6 py-3 shadow-lg shadow-indigo-300/50">Get started free</Link>
            <Link href="/resources" className="rounded-2xl bg-white border border-[var(--line)] font-semibold px-6 py-3">Read money guides</Link>
          </div>
        </section>

        <section aria-labelledby="features" className="mt-6">
          <h2 id="features" className="text-2xl font-extrabold tracking-tight mb-4">What you can do</h2>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(([t, d]) => <li key={t} className="card"><h3 className="font-bold">{t}</h3><p className="text-sm text-[var(--muted)] mt-1.5">{d}</p></li>)}
          </ul>
        </section>

        <section aria-labelledby="guides" className="mt-10">
          <div className="flex items-end justify-between mb-4"><h2 id="guides" className="text-2xl font-extrabold tracking-tight">Latest guides</h2><Link href="/resources" className="text-sm font-semibold text-[var(--brand)]">All guides →</Link></div>
          <ul className="grid gap-4 sm:grid-cols-3">
            {ARTICLES.slice(0, 3).map((a) => <li key={a.slug}><Link href={`/resources/${a.slug}`} className="card block h-full hover:border-[var(--brand)]"><h3 className="font-bold leading-snug">{a.title}</h3><p className="text-sm text-[var(--muted)] mt-2">{a.description}</p></Link></li>)}
          </ul>
        </section>
      </SiteLayout>
    </div>
  );
}
