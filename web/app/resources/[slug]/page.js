import Link from 'next/link';
import { notFound } from 'next/navigation';
import SiteLayout, { Prose } from '@/components/SiteLayout';
import ArticleBody from '@/components/ArticleBody';
import { ARTICLES, getArticle } from '@/lib/articles';
import { SITE_NAME, SITE_URL } from '@/lib/site';

export const dynamicParams = false;
export const generateStaticParams = () => ARTICLES.map((a) => ({ slug: a.slug }));

export async function generateMetadata({ params }) {
  const a = getArticle((await params).slug);
  if (!a) return {};
  return {
    title: a.title, description: a.description,
    alternates: { canonical: `/resources/${a.slug}` },
    openGraph: { type: 'article', title: a.title, description: a.description, url: `/resources/${a.slug}`, publishedTime: a.date },
  };
}

export default async function Article({ params }) {
  const a = getArticle((await params).slug);
  if (!a) notFound();
  const related = ARTICLES.filter((x) => x.slug !== a.slug).slice(0, 3);
  const ld = {
    '@context': 'https://schema.org', '@type': 'Article', headline: a.title, description: a.description,
    datePublished: a.date, dateModified: a.date, mainEntityOfPage: `${SITE_URL}/resources/${a.slug}`,
    author: { '@type': 'Organization', name: SITE_NAME }, publisher: { '@type': 'Organization', name: SITE_NAME },
  };
  const crumbs = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
    { '@type': 'ListItem', position: 2, name: 'Resources', item: `${SITE_URL}/resources` },
    { '@type': 'ListItem', position: 3, name: a.title, item: `${SITE_URL}/resources/${a.slug}` }] };
  return (
    <SiteLayout>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify([ld, crumbs]) }} />
      <nav aria-label="Breadcrumb" className="site-chrome text-sm text-[var(--muted)] mb-3"><Link href="/">Home</Link> / <Link href="/resources">Resources</Link></nav>
      <Prose>
        <h1>{a.title}</h1>
        <p className="text-sm text-[var(--muted)]">{a.minutes} min read · Published <time dateTime={a.date}>{new Date(a.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</time></p>
        <ArticleBody blocks={a.body} />
        <p className="text-sm text-[var(--muted)] border-t border-[var(--line)] pt-4">This article is for general education and is not financial, tax or legal advice. Read the full <Link href="/disclaimer">disclaimer</Link>.</p>
      </Prose>
      <section className="mt-8" aria-labelledby="more">
        <h2 id="more" className="font-bold text-lg mb-3">More guides</h2>
        <ul className="resource-grid grid gap-3 sm:grid-cols-3">{related.map((r) => <li key={r.slug}><Link href={`/resources/${r.slug}`} className="card block h-full text-sm font-semibold hover:border-[var(--brand)]">{r.title}</Link></li>)}</ul>
      </section>
    </SiteLayout>
  );
}
