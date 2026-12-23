import Link from 'next/link';
import SiteLayout from '@/components/SiteLayout';
import { ARTICLES } from '@/lib/articles';
import { SITE_NAME, SITE_URL } from '@/lib/site';

export const metadata = {
  title: 'Money Management Guides & Resources',
  description: 'Free, practical guides on tracking expenses, building a budget, saving for emergencies, paying off debt and setting savings goals.',
  alternates: { canonical: '/resources' },
};

export default function Resources() {
  const ld = { '@context': 'https://schema.org', '@type': 'CollectionPage', name: `${SITE_NAME} Resources`, url: `${SITE_URL}/resources`,
    hasPart: ARTICLES.map((a) => ({ '@type': 'Article', headline: a.title, url: `${SITE_URL}/resources/${a.slug}` })) };
  return (
    <SiteLayout>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld) }} />
      <h1 className="page-title text-3xl font-extrabold tracking-tight">Resources</h1>
      <p className="text-[var(--muted)] mt-2 max-w-2xl">Plain-language guides to help you understand your spending and make a plan for your money. They are educational only. See our <Link href="/disclaimer" className="underline">disclaimer</Link>.</p>
      <ul className="resource-grid grid gap-4 sm:grid-cols-2 mt-6">
        {ARTICLES.map((a) => (
          <li key={a.slug}>
            <Link href={`/resources/${a.slug}`} className="card block h-full hover:border-[var(--brand)] transition-colors">
              <h2 className="font-bold text-lg leading-snug">{a.title}</h2>
              <p className="text-sm text-[var(--muted)] mt-2">{a.description}</p>
              <p className="text-xs text-[var(--muted)] mt-3">{a.minutes} min read · <time dateTime={a.date}>{new Date(a.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</time></p>
            </Link>
          </li>
        ))}
      </ul>
    </SiteLayout>
  );
}
