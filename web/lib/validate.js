// Small, dependency-free validators. Each returns '' when valid, otherwise a user-facing message.
export const today = () => new Date().toLocaleDateString('en-CA');

export const rules = {
  required: (v, label = 'This field') => (String(v ?? '').trim() ? '' : `${label} is required`),
  name: (v) => {
    const s = String(v ?? '').trim();
    if (!s) return 'Name is required';
    if (s.length < 2) return 'Name must be at least 2 characters';
    return s.length > 100 ? 'Name must be 100 characters or fewer' : '';
  },
  email: (v) => {
    const s = String(v ?? '').trim();
    if (!s) return 'Email is required';
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s) ? '' : 'Enter a valid email address';
  },
  password: (v) => {
    if (!v) return 'Password is required';
    return v.length < 8 ? 'Use at least 8 characters' : '';
  },
  otp: (v) => (/^\d{6}$/.test(String(v ?? '')) ? '' : 'Enter the 6-digit code'),
  // opts.allowNegative for opening balances (e.g. a credit card that starts in debt)
  amount: (v, opts = {}) => {
    const s = String(v ?? '').trim();
    if (!s) return 'Enter an amount';
    const re = opts.allowNegative ? /^-?\d+(\.\d{1,2})?$/ : /^\d+(\.\d{1,2})?$/;
    if (!re.test(s)) return 'Use numbers only, up to 2 decimal places';
    if (!opts.allowZero && Number(s) <= 0 && !opts.allowNegative) return 'Amount must be greater than 0';
    return Math.abs(Number(s)) > 999999999.99 ? 'That amount is too large' : '';
  },
  date: (v, opts = {}) => {
    if (!v) return 'Pick a date';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(v))) return 'Enter a valid date';
    if (opts.noFuture && v > today()) return "Date can't be in the future";
    return '';
  },
  maxLen: (v, n, label = 'This field') => (String(v ?? '').length > n ? `${label} must be ${n} characters or fewer` : ''),
};

// Keep amount inputs clean while typing: digits, one dot, max 2 decimals.
export function sanitizeAmount(raw, { allowNegative = false } = {}) {
  let s = String(raw).replace(allowNegative ? /[^\d.-]/g : /[^\d.]/g, '');
  if (allowNegative) s = (s.startsWith('-') ? '-' : '') + s.replace(/-/g, '');
  const [i, ...rest] = s.split('.');
  return rest.length ? `${i}.${rest.join('').slice(0, 2)}` : i;
}
