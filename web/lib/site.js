// Single source of truth for public-site facts. Set these in the web host's environment variables.
export const SITE_NAME = 'ExpenseHub';
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || '';
export const POLICY_UPDATED = '23 December 2026';
export const POLICY_UPDATED_ISO = '2026-12-23';
export const SITE_DESCRIPTION = 'ExpenseHub is a free expense tracker and budget planner that works offline. Track income and spending, set monthly budgets and see where your money goes.';
