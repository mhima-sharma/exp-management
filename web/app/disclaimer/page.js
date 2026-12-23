import Link from 'next/link';
import SiteLayout, { Prose } from '@/components/SiteLayout';
import { POLICY_UPDATED, SITE_NAME } from '@/lib/site';

export const metadata = {
  title: 'Disclaimer',
  description: `${SITE_NAME} provides tools and educational articles only. Read the disclaimer about financial advice, accuracy, third-party links and advertising.`,
  alternates: { canonical: '/disclaimer' },
};

export default function Disclaimer() {
  return (
    <SiteLayout>
      <Prose>
        <h1>Disclaimer</h1>
        <p className="text-sm text-[var(--muted)]">Last updated: {POLICY_UPDATED}</p>

        <h2>Not financial advice</h2>
        <p>Everything on {SITE_NAME}, including the app, its charts and the articles in <Link href="/resources">Resources</Link>, is provided for general information and personal record-keeping only. It is not financial, investment, tax, accounting or legal advice, and it is not a recommendation to buy, sell or hold any product. Your situation is unique. Speak to a qualified, licensed professional before making important financial decisions.</p>

        <h2>Your records, your responsibility</h2>
        <p>The app calculates balances, budgets and reports from the entries you make. If an entry is missing, duplicated or wrong, the results will be too. The app is a record-keeping aid and is not a bank statement or an official financial record. Always check important figures against your bank or card statements.</p>

        <h2>No guarantee of accuracy or availability</h2>
        <p>We work to keep the app and articles correct and up to date, but we do not guarantee that they are free of errors, complete or current. Laws, tax rules, interest rates and product terms change. The service may be unavailable from time to time, for example during maintenance or because of problems outside our control. Keep your own backup of anything you cannot afford to lose.</p>

        <h2>Examples and figures</h2>
        <p>Numbers used in articles are simple illustrations to explain an idea. They are not predictions, and they are not based on your circumstances.</p>

        <h2>Third-party links and content</h2>
        <p>Pages may link to websites we do not own or control. We are not responsible for their content, accuracy or privacy practices, and a link is not an endorsement.</p>

        <h2>Advertising</h2>
        <p>Public pages of this site may display ads served by third parties, such as Google AdSense. We do not control the specific ads shown and do not endorse the advertised products or services. See our <Link href="/privacy-policy">Privacy Policy</Link> for how advertising cookies work and how to opt out.</p>

        <h2>Limitation of liability</h2>
        <p>To the fullest extent allowed by law, {SITE_NAME} and its operator are not liable for any loss or damage arising from your use of, or reliance on, the app or its content. See also the <Link href="/terms">Terms of Service</Link>.</p>

        <h2>Questions</h2>
        <p>If anything here is unclear, please <Link href="/contact">contact us</Link>.</p>
      </Prose>
    </SiteLayout>
  );
}
