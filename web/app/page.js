import Landing from '@/components/Landing';
import HomeGate from '@/components/HomeGate';

export const metadata = {
  title: { absolute: 'ExpenseHub: Free Expense Tracker & Budget Planner (Works Offline)' },
  alternates: { canonical: '/' },
};

// Logged-out visitors and search engines get the public landing page (rendered on the server).
// Logged-in users get the dashboard instead.
export default function Page() {
  return <HomeGate landing={<Landing />} />;
}
