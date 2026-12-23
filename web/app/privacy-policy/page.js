import Link from 'next/link';
import SiteLayout, { Prose } from '@/components/SiteLayout';
import { CONTACT_EMAIL, POLICY_UPDATED, SITE_NAME } from '@/lib/site';

export const metadata = {
  title: 'Privacy Policy',
  description: `How ${SITE_NAME} collects, uses, stores and protects your information, including cookies, local storage, receipts and advertising.`,
  alternates: { canonical: '/privacy-policy' },
};

export default function Privacy() {
  return (
    <SiteLayout>
      <Prose>
        <h1>Privacy Policy</h1>
        <p className="text-sm text-[var(--muted)]">Last updated: {POLICY_UPDATED}</p>
        <p>This policy explains what information {SITE_NAME} ("we", "us") collects when you visit this website or use the app, why we collect it, and the choices you have. By using the service you agree to this policy.</p>

        <h2>1. Information we collect</h2>
        <h3>Information you give us</h3>
        <ul>
          <li><strong>Account details:</strong> your name and email address, and a password. Passwords are stored only as a one-way hash, never in readable form.</li>
          <li><strong>Financial records you enter:</strong> wallets and opening balances, transactions (amount, date, title, category, payment method, notes), budgets and recurring transactions.</li>
          <li><strong>Receipts:</strong> images you choose to attach to a transaction.</li>
          <li><strong>Messages:</strong> anything you send us when you contact us.</li>
        </ul>
        <h3>Information created when you use the service</h3>
        <ul>
          <li><strong>One-time codes:</strong> when you sign up or log in with an email code, we store a hashed copy of the code briefly so we can check it, along with its expiry and number of attempts.</li>
          <li><strong>Notifications and settings:</strong> in-app notifications, your notification preferences and, if you turn on push notifications, the push subscription your browser provides.</li>
          <li><strong>Technical data:</strong> like most web servers, our servers and hosting providers may process your IP address, browser type and request time to deliver the service, prevent abuse and rate-limit requests.</li>
        </ul>

        <h2>2. How we use information</h2>
        <ul>
          <li>To create and secure your account and show you your own balances, budgets and reports.</li>
          <li>To send emails that are necessary for the service, such as login and verification codes.</li>
          <li>To send reminders and alerts you have not turned off, such as budget alerts and the daily expense reminder.</li>
          <li>To keep the service reliable, investigate problems and prevent fraud or abuse.</li>
          <li>To respond to your messages and requests.</li>
        </ul>
        <p>We do not sell your personal information, and we do not share your transactions or receipts with advertisers.</p>

        <h2>3. Data stored on your device</h2>
        <p>The app stores some data in your browser so it can work offline and load quickly:</p>
        <ul>
          <li><strong>Local storage:</strong> a sign-in token that keeps you logged in, and a saved copy of your most recent screens' data so they can be shown when the connection is slow or missing. Logging out clears the saved copy.</li>
          <li><strong>IndexedDB:</strong> transactions you added while offline, held until they are sent to the server.</li>
          <li><strong>Service worker cache:</strong> the app's pages and files.</li>
        </ul>
        <p>You can remove all of this at any time by logging out or clearing site data in your browser settings. Offline transactions that have not yet synced will be lost if you clear the data first.</p>

        <h2>4. Cookies and advertising</h2>
        <p>The app itself does not need advertising cookies. Public pages of this site, such as the home page, articles and legal pages, may display ads from third-party advertising networks, including Google AdSense. Where ads are shown:</p>
        <ul>
          <li>Third-party vendors, including Google, use cookies to serve ads based on a user's previous visits to this and other websites.</li>
          <li>Google's use of advertising cookies enables it and its partners to serve ads to you based on your visit to this site and/or other sites on the internet.</li>
          <li>You can opt out of personalised advertising by visiting <a href="https://adssettings.google.com" rel="noopener noreferrer" target="_blank">Google Ads Settings</a>, or opt out of some third-party vendors' use of cookies for personalised advertising at <a href="https://www.aboutads.info" rel="noopener noreferrer" target="_blank">aboutads.info</a>.</li>
          <li>Learn more about how Google uses information from sites that use its services at <a href="https://policies.google.com/technologies/partner-sites" rel="noopener noreferrer" target="_blank">policies.google.com/technologies/partner-sites</a>.</li>
        </ul>
        <p>Where the law requires it (for example in the European Economic Area, the United Kingdom and Switzerland), we ask for your consent before using cookies for personalised advertising.</p>

        <h2>5. Service providers</h2>
        <p>We use trusted providers to run the service. They process data only on our behalf to provide their service: hosting for the website and API, a managed database, file storage for receipt images, and an email delivery service for codes and notices. We may also disclose information if the law requires it or to protect the rights and safety of our users and the service.</p>

        <h2>6. Security</h2>
        <p>Data is sent over encrypted HTTPS connections, passwords are hashed, and access to your records requires your sign-in. No method of transmission or storage is perfectly secure, so we cannot guarantee absolute security. Use a strong, unique password and keep your device secure.</p>

        <h2>7. How long we keep data</h2>
        <p>We keep your account and records while your account is active. When you ask us to delete your account, we delete your personal data and records, except where we must keep something to meet a legal obligation. Backups may take a short additional time to expire.</p>

        <h2>8. Your choices and rights</h2>
        <p>You can edit or delete your transactions, wallets, budgets and receipts in the app. You can also ask us to give you a copy of your data, correct it or delete your account. Depending on where you live, you may have further rights under local data-protection law. To make a request, <Link href="/contact">contact us</Link>{CONTACT_EMAIL ? <> at <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a></> : null} from your registered email address.</p>

        <h2>9. Children</h2>
        <p>The service is not directed to children under 13, and we do not knowingly collect their personal information. If you believe a child has given us personal information, contact us and we will delete it.</p>

        <h2>10. International use</h2>
        <p>Our providers may process data in countries other than your own. By using the service you understand that your information may be transferred to and handled in those places.</p>

        <h2>11. Changes to this policy</h2>
        <p>We may update this policy from time to time. The date at the top shows when it last changed. If a change is significant we will make it clear on the site or in the app.</p>

        <h2>12. Contact</h2>
        <p>Questions about this policy? Please use our <Link href="/contact">Contact page</Link>.</p>
      </Prose>
    </SiteLayout>
  );
}
