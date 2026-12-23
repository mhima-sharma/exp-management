import { SITE_URL } from '@/lib/site';

// App screens are kept out of search via an X-Robots-Tag header (see next.config.mjs), not here:
// a robots.txt block would stop Google from ever seeing that noindex.
export default function robots() {
  return { rules: [{ userAgent: '*', allow: '/' }], sitemap: `${SITE_URL}/sitemap.xml`, host: SITE_URL };
}
