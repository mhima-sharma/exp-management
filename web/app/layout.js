import './globals.css';
import Shell from '@/components/Shell';
import SplashScreen from '@/components/SplashScreen';
import { ToastProvider } from '@/components/feedback';

export const metadata = {
  title: { default: 'ExpenseHub', template: '%s · ExpenseHub' },
  description: 'ExpenseHub — track income, expenses and budgets in one place.',
  applicationName: 'ExpenseHub',
  appleWebApp: { capable: true, title: 'ExpenseHub', statusBarStyle: 'black-translucent' },
  icons: { icon: '/icons/192', apple: '/icons/180' },
};
export const viewport = { themeColor: '#5b4cf0', width: 'device-width', initialScale: 1, viewportFit: 'cover' };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <SplashScreen />
        <ToastProvider><Shell>{children}</Shell></ToastProvider>
      </body>
    </html>
  );
}
