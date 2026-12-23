import { ARTICLES } from '@/lib/articles';
import { POLICY_UPDATED_ISO, SITE_URL } from '@/lib/site';

export default function sitemap() {
  const page = (path, priority, lastModified = POLICY_UPDATED_ISO) => ({ url: SITE_URL + path, lastModified, priority });
  return [
    page('', 1), page('/resources', 0.8), page('/about', 0.6), page('/contact', 0.5),
    page('/privacy-policy', 0.3), page('/terms', 0.3), page('/disclaimer', 0.3),
    ...ARTICLES.map((a) => page(`/resources/${a.slug}`, 0.7, a.date)),
  ];
}
