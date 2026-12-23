// NEXT_DIST lets a check-build run without touching the folder `next dev` is using.
// Signed-in app screens are not for search engines: tell them not to index these (public pages stay indexable).
const PRIVATE = ['login', 'add', 'history', 'budget', 'stats', 'profile', 'wallets', 'categories', 'recurring', 'reports', 'notifications'];
export default {
  reactStrictMode: true,
  distDir: process.env.NEXT_DIST || '.next',
  async headers() {
    return PRIVATE.map((p) => ({ source: '/' + p + '/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] }));
  },
};
