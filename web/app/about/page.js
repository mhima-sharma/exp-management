import Link from 'next/link';
import SiteLayout, { Prose } from '@/components/SiteLayout';
import { SITE_NAME } from '@/lib/site';

export const metadata = {
  title: 'About',
  description: `Learn what ${SITE_NAME} is, why it was built, what it does with your data and how the free money-management guides on this site are written.`,
  alternates: { canonical: '/about' },
};

export default function About() {
  return (
    <SiteLayout>
      <Prose>
        <h1>About {SITE_NAME}</h1>
        <p>{SITE_NAME} is a free expense tracker and budget planner you can use in your browser or install on your phone like an app. It helps you record what you earn and spend, see where your money goes, and stay inside a monthly budget.</p>

        <h2>Why it exists</h2>
        <p>Many people want to track their spending but give up because the tools are slow, need a constant connection, or ask for far more access than a notebook ever did. {SITE_NAME} was built to be the opposite: quick to open, quick to log an expense, and honest about what it stores.</p>

        <h2>What you can do with it</h2>
        <ul>
          <li><strong>Log income and expenses</strong> with a category, a wallet (cash, bank, UPI, card or savings) and an optional receipt photo.</li>
          <li><strong>Set monthly budgets</strong>, overall or per category, and get alerted before you overspend.</li>
          <li><strong>Handle repeating money</strong> such as rent, salary or subscriptions with recurring transactions.</li>
          <li><strong>See reports and charts</strong> of spending by category and over time.</li>
          <li><strong>Keep working offline.</strong> Transactions you add without a connection are saved on your device and sent to the server automatically when you are back online.</li>
          <li><strong>Install it</strong> to your home screen as a progressive web app. There is no app-store download.</li>
        </ul>

        <h2>How we treat your data</h2>
        <p>Your transactions are yours. We use them only to show you your own balances, budgets and reports. We do not sell your data. The full details, including what is stored and for how long, are in our <Link href="/privacy-policy">Privacy Policy</Link>.</p>

        <h2>About the guides on this site</h2>
        <p>The articles in <Link href="/resources">Resources</Link> are written to be practical and easy to follow. They explain general money-management ideas such as budgeting, emergency funds and paying down debt. They are educational only and are not financial, tax or investment advice. Please read our <Link href="/disclaimer">Disclaimer</Link>.</p>

        <h2>Free, and supported by ads</h2>
        <p>{SITE_NAME} is free to use. To cover hosting costs, the public pages of this site may show advertising from third-party networks such as Google AdSense. Ads are never placed inside the app screens where you enter or view your financial records, and advertisers never receive your transactions.</p>

        <h2>Get in touch</h2>
        <p>Questions, bug reports or ideas? Visit the <Link href="/contact">Contact page</Link>.</p>
      </Prose>
    </SiteLayout>
  );
}
