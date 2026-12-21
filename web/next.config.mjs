// NEXT_DIST lets a check-build run without touching the folder `next dev` is using.
export default { reactStrictMode: true, distDir: process.env.NEXT_DIST || '.next' };
