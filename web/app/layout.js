import './globals.css';
import Shell from '@/components/Shell';
import SplashScreen from '@/components/SplashScreen';
import { ToastProvider } from '@/components/feedback';
import { SITE_DESCRIPTION, SITE_NAME, SITE_URL } from '@/lib/site';

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_NAME, template: '%s · ' + SITE_NAME },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  appleWebApp: { capable: true, title: SITE_NAME, statusBarStyle: 'black-translucent' },
  icons: { icon: '/icons/192', apple: '/icons/180' },
  openGraph: { type: 'website', siteName: SITE_NAME, title: SITE_NAME, description: SITE_DESCRIPTION, url: '/' },
  twitter: { card: 'summary', title: SITE_NAME, description: SITE_DESCRIPTION },
  robots: { index: true, follow: true },
  // Paste the code from Google Search Console (HTML tag method) into NEXT_PUBLIC_GSC_VERIFICATION to verify ownership.
  verification: process.env.NEXT_PUBLIC_GSC_VERIFICATION ? { google: process.env.NEXT_PUBLIC_GSC_VERIFICATION } : undefined,
};
export const viewport = { themeColor: '#5b4cf0', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Runs before first paint so signed-in users never see the public landing page flash. */}
        <script dangerouslySetInnerHTML={{ __html: "try{document.documentElement.dataset.auth=localStorage.getItem('token')?'1':'0'}catch(e){}" }} />
      </head>
      <body>
        <SplashScreen />
        <ToastProvider><Shell>{children}</Shell></ToastProvider>
      </body>
    </html>
  );
}
