import 'express-async-errors';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { requireAuth } from './middleware/auth.js';
import auth from './routes/auth.js';
import wallets from './routes/wallets.js';
import categories from './routes/categories.js';
import transactions from './routes/transactions.js';
import budgets from './routes/budgets.js';
import dashboard from './routes/dashboard.js';
import recurring from './routes/recurring.js';
import reports from './routes/reports.js';
import notifications from './routes/notifications.js';
import receipts from './routes/receipts.js';
import { runScheduledJobs } from './jobs.js';
import { apiLimiter, loginLimiter, otpLimiter } from './middleware/rateLimit.js';

const app = express();
// Behind a host's proxy (Render, Railway, Vercel...) the real client IP is in X-Forwarded-For.
// Without this every user would share the proxy's IP and one limit. Set TRUST_PROXY=0 if you are NOT behind a proxy.
app.set('trust proxy', Number(process.env.TRUST_PROXY ?? (process.env.NODE_ENV === 'production' ? 1 : 0)));
app.use(helmet());
app.use(cors({ origin: process.env.CORS_ORIGIN?.split(',') || true }));
app.use('/api', apiLimiter);
app.use(['/api/auth/login', '/api/auth/login-otp', '/api/auth/register'], loginLimiter);
app.use('/api/auth/otp/request', otpLimiter);
app.use('/api/transactions', requireAuth, receipts);
app.use(express.json({ limit: '1mb' }));

app.get('/health', (_, res) => res.json({ ok: true }));
app.use('/api/auth', auth);
app.use('/api/wallets', requireAuth, wallets);
app.use('/api/categories', requireAuth, categories);
app.use('/api/transactions', requireAuth, transactions);
app.use('/api/budgets', requireAuth, budgets);
app.use('/api/dashboard', requireAuth, dashboard);
app.use('/api/recurring', requireAuth, recurring);
app.use('/api/reports', requireAuth, reports);
app.use('/api/notifications', requireAuth, notifications);

app.use((err, req, res, next) => {
  if (err?.issues) return res.status(400).json({ error: err.issues[0].message });
  console.error(err);
  res.status(err.status || 500).json({ error: err.status ? err.message : 'Server error' });
});

app.listen(process.env.PORT || 4000, () => console.log('API listening on', process.env.PORT || 4000));

runScheduledJobs();
setInterval(runScheduledJobs, 60 * 60 * 1000);
