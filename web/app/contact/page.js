import SiteLayout, { Prose } from '@/components/SiteLayout';
import { CONTACT_EMAIL, SITE_NAME } from '@/lib/site';

export const metadata = {
  title: 'Contact Us',
  description: `Contact the ${SITE_NAME} team for support, bug reports, feedback, privacy requests or account deletion.`,
  alternates: { canonical: '/contact' },
};

export default function Contact() {
  return (
    <SiteLayout>
      <Prose>
        <h1>Contact us</h1>
        <p>We read every message. The quickest way to reach us is by email.</p>
        {CONTACT_EMAIL
          ? <p className="text-lg"><strong>Email:</strong> <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a></p>
          : <p className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-amber-900">The site owner has not set a contact email yet.</p>}

        <h2>What to write to us about</h2>
        <ul>
          <li><strong>Support</strong>: you can't sign in, a code didn't arrive, or something looks wrong.</li>
          <li><strong>Bug reports</strong>: tell us the page, what you did and what you expected. Mention your device and browser if you can.</li>
          <li><strong>Privacy requests</strong>: to receive a copy of your data, correct it, or delete your account and all its records. Write from the email address you registered with so we can verify it is you.</li>
          <li><strong>Feedback and ideas</strong>: features you would like to see.</li>
          <li><strong>Advertising or content questions</strong>: if you believe something on a public page is inaccurate or infringes your rights.</li>
        </ul>

        <h2>Response time</h2>
        <p>We aim to reply within a few working days. Please do not send passwords, one-time codes or full card numbers by email. We will never ask for them.</p>
      </Prose>
    </SiteLayout>
  );
}
