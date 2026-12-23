import Link from 'next/link';
import SiteLayout, { Prose } from '@/components/SiteLayout';
import { POLICY_UPDATED, SITE_NAME } from '@/lib/site';

export const metadata = {
  title: 'Terms of Service',
  description: `The rules for using ${SITE_NAME}: your account, acceptable use, your content, availability and limits of liability.`,
  alternates: { canonical: '/terms' },
};

export default function Terms() {
  return (
    <SiteLayout>
      <Prose>
        <h1>Terms of Service</h1>
        <p className="text-sm text-[var(--muted)]">Last updated: {POLICY_UPDATED}</p>
        <p>These terms govern your use of {SITE_NAME}, including this website and the app. By creating an account or using the service you agree to them. If you do not agree, please do not use the service.</p>

        <h2>1. The service</h2>
        <p>{SITE_NAME} is a personal expense-tracking and budgeting tool, with a public website containing educational articles. It is offered free of charge and for personal, non-commercial use.</p>

        <h2>2. Your account</h2>
        <ul>
          <li>You must provide accurate details and keep your login credentials confidential.</li>
          <li>You are responsible for activity under your account. Tell us promptly if you suspect unauthorised use.</li>
          <li>You may close your account at any time by contacting us (see the <Link href="/contact">Contact page</Link>).</li>
        </ul>

        <h2>3. Acceptable use</h2>
        <p>You agree not to:</p>
        <ul>
          <li>break the law or use the service to record or support illegal activity;</li>
          <li>try to gain access to other users' data, or probe, disrupt or overload the service;</li>
          <li>upload malware, or files you do not have the right to upload;</li>
          <li>scrape, copy or resell the service or its content in bulk without permission;</li>
          <li>click on or generate ads artificially, or encourage others to.</li>
        </ul>

        <h2>4. Your content</h2>
        <p>You own the financial records and receipts you enter. You give us permission to store and process them only as needed to run the service for you, as described in the <Link href="/privacy-policy">Privacy Policy</Link>.</p>

        <h2>5. Our content</h2>
        <p>The text, design and code of {SITE_NAME}, including the articles, are protected by copyright and belong to us or our licensors. You may read, link to and share short quotations with credit and a link back. You may not republish whole articles or reuse the branding without written permission.</p>

        <h2>6. Not financial advice</h2>
        <p>The service and its content are informational. They are not financial, tax or legal advice. See the <Link href="/disclaimer">Disclaimer</Link>.</p>

        <h2>7. Advertising and third-party links</h2>
        <p>Public pages may show third-party ads and may link to external sites. We do not control or endorse them and are not responsible for what you do with them.</p>

        <h2>8. Availability and changes</h2>
        <p>We try to keep the service running but provide it "as is" and "as available". We may change, suspend or discontinue any part of it, and may suspend accounts that break these terms. Where reasonable, we will give notice so you can export or save your information.</p>

        <h2>9. Limitation of liability</h2>
        <p>To the fullest extent permitted by law, we are not liable for indirect, incidental or consequential loss, or for loss of data, profit or opportunity, arising from your use of the service. Nothing in these terms limits liability that cannot be limited by law.</p>

        <h2>10. Changes to these terms</h2>
        <p>We may update these terms. The date above shows the latest version. Continuing to use the service after a change means you accept the updated terms.</p>

        <h2>11. Governing law</h2>
        <p>These terms are governed by the laws of India, and the courts of India will have jurisdiction, unless local consumer law gives you the right to bring a claim where you live.</p>

        <h2>12. Contact</h2>
        <p>Questions about these terms? Use the <Link href="/contact">Contact page</Link>.</p>
      </Prose>
    </SiteLayout>
  );
}
