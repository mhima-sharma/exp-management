// Branded OTP email. Table layout + inline CSS so it renders in Gmail, Outlook and phone mail apps.
const BRAND = '#5b4cf0';

function appBase() {
  const u = (process.env.APP_URL || (process.env.CORS_ORIGIN || '').split(',')[0] || '').trim().replace(/\/$/, '');
  return /^https:\/\//.test(u) ? u : ''; // only a public https URL can host the logo for the recipient
}

export function otpEmail({ code, purpose, ttlMin }) {
  const isRegister = purpose === 'register';
  const title = isRegister ? 'Verify your email' : 'Log in to ExpenseHub';
  const lead = isRegister
    ? 'Welcome to ExpenseHub! Use this code to finish creating your account.'
    : 'Use this code to log in to your ExpenseHub account.';
  const subject = `${code} is your ExpenseHub code`;
  const base = appBase();
  const logo = base
    ? `<img src="${base}/icons/192" width="56" height="56" alt="ExpenseHub" style="display:block;margin:0 auto 12px;border-radius:14px;border:0">`
    : '';
  const spaced = String(code).split('').join('&nbsp;');

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light"><title>${subject}</title></head>
<body style="margin:0;padding:0;background:#f3f2fb;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">Your code is ${code}. It expires in ${ttlMin} minutes.</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f3f2fb;padding:28px 12px;">
<tr><td align="center">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:440px;background:#ffffff;border-radius:20px;overflow:hidden;box-shadow:0 6px 24px rgba(91,76,240,.12);font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
    <tr><td align="center" style="background:${BRAND};background-image:linear-gradient(135deg,#5b4cf0,#8b5cf6);padding:28px 24px 24px;">
      ${logo}
      <div style="font-size:22px;font-weight:700;color:#ffffff;letter-spacing:.2px;">ExpenseHub</div>
      <div style="font-size:13px;color:#e3defe;margin-top:2px;">Track. Budget. Save.</div>
    </td></tr>
    <tr><td style="padding:28px 28px 8px;">
      <div style="font-size:20px;font-weight:700;color:#14122b;margin:0 0 8px;">${title}</div>
      <div style="font-size:15px;line-height:1.55;color:#4b4a68;">${lead}</div>
    </td></tr>
    <tr><td align="center" style="padding:18px 28px;">
      <div style="background:#f5f3ff;border:1px solid #e4defd;border-radius:14px;padding:18px 8px;">
        <div style="font-size:12px;color:#7a76a8;text-transform:uppercase;letter-spacing:1.2px;margin-bottom:6px;">Your verification code</div>
        <div style="font-size:34px;font-weight:800;letter-spacing:4px;color:${BRAND};font-family:'SF Mono',Menlo,Consolas,monospace;">${spaced}</div>
      </div>
      <div style="font-size:13px;color:#7a76a8;margin-top:12px;">This code expires in <b style="color:#4b4a68;">${ttlMin} minutes</b> and can be used once.</div>
    </td></tr>
    <tr><td style="padding:4px 28px 26px;">
      <div style="font-size:13px;line-height:1.55;color:#7a76a8;border-top:1px solid #eeecf8;padding-top:16px;">
        <b style="color:#4b4a68;">Didn't request this?</b> You can safely ignore this email. Never share this code with anyone. ExpenseHub will never ask you for it.
      </div>
    </td></tr>
  </table>
  <div style="font-family:-apple-system,'Segoe UI',Roboto,Arial,sans-serif;font-size:12px;color:#9b98bd;margin-top:16px;">&copy; ${new Date().getFullYear()} ExpenseHub</div>
</td></tr></table>
</body></html>`;

  const text = `${title}\n\n${lead}\n\nYour code: ${code}\n\nThis code expires in ${ttlMin} minutes and can be used once.\nDidn't request this? Ignore this email and never share the code with anyone.\n\n— ExpenseHub`;
  return { subject, html, text };
}
