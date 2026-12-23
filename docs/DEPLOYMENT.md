# ExpenseHub — Deployment Guide

How to take ExpenseHub from a local machine to a live, installable PWA.

| Part | Folder | What it is | Suggested host |
|---|---|---|---|
| Frontend | `web/` | Next.js PWA | Vercel (or Netlify / Cloudflare Pages) |
| Backend | `server/` | Node + Express REST API | Render, Railway or Fly.io (always-on instance) |
| Database | – | TiDB (MySQL compatible) | TiDB Cloud Serverless |
| Email (OTP) | – | SMTP | Brevo, Resend or Amazon SES |
| Receipt files | S3-compatible bucket | Images | Cloudflare R2, AWS S3 or Backblaze B2 (see §7) |

The hosts above are suggestions. Any host that runs Node 20.6+ for the API and Next.js for the web app will work.

---

## 0. Before you start

- [ ] A domain name (e.g. `expensehub.app`). You'll use two names: `app.<domain>` (frontend) and `api.<domain>` (backend).
- [ ] Accounts: TiDB Cloud, a backend host, Vercel, an email provider.
- [ ] Node.js 20.6 or newer locally (the project was built on Node 26).
- [ ] The code in a Git repository. **This folder is not a Git repo yet.** Run `git init` in the project root, then commit. A `.gitignore` is already provided; it keeps `.env`, `uploads/`, `.local-db/` and `node_modules/` out of Git. Never commit `.env`.

Remove from anything you deploy: the `.local-db/` folder (local MariaDB used only for testing).

---

## 1. Database — TiDB Cloud

1. Create a **Serverless** cluster at tidbcloud.com. Pick a region close to your backend host.
2. Open **Connect** and choose "General" / Node.js. Note the **host, port (4000), username and password**. The username usually has a prefix, e.g. `abc123.root`.
3. Allow access: under the cluster's network settings, either allow public access or add your backend host's IP.
4. Put the values in `server/.env` **on your own computer** (just for this one step):

   ```
   DB_HOST=gateway01.<region>.prod.aws.tidbcloud.com
   DB_PORT=4000
   DB_USER=<prefix>.root
   DB_PASSWORD=<password>
   DB_NAME=expense_manager
   DB_SSL=true
   JWT_SECRET=anything-for-this-step
   ```
5. Create the tables and default categories:

   ```
   cd server
   npm install
   npm run migrate
   ```

   Expected output: `Seeded default categories` then `Migration complete`.
6. `migrate` is safe to re-run (`CREATE TABLE IF NOT EXISTS`, seeds only when empty). It does **not** alter existing tables. If you change the schema later, write an `ALTER TABLE` by hand and run it against TiDB.
7. Recommended: create a separate DB user for the app with only the rights it needs on `expense_manager` (SELECT, INSERT, UPDATE, DELETE), and keep the admin user for migrations.

---

## 2. Secrets you need to generate

| Secret | How |
|---|---|
| `JWT_SECRET` | `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` — long and random, unique per environment. Changing it logs everyone out. |
| `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` | `npx web-push generate-vapid-keys` (only if you want push notifications). Keep the pair stable; changing it breaks existing push subscriptions. |
| SMTP credentials | From your email provider (see §5). |

Store them in your host's environment-variable settings, never in the repo.

---

## 3. Backend (API) deployment

Example uses Render. Railway and Fly.io are the same idea.

1. New **Web Service** → connect the repo.
2. Settings:
   - **Root directory:** `server`
   - **Build command:** `npm install`
   - **Start command:** `npm run start:prod`
     (Do **not** use `npm start` in production — it expects a `.env` file, which doesn't exist on the host.)
   - **Health check path:** `/health`
   - **Node version:** 20.6 or newer.
   - **Instance type:** an **always-on** instance. Free tiers that sleep will delay requests and pause the hourly recurring-transaction job.
3. Environment variables:

   | Variable | Value |
   |---|---|
   | `NODE_ENV` | `production` |
   | `JWT_SECRET` | generated in §2 |
   | `CORS_ORIGIN` | your frontend URL exactly, e.g. `https://app.expensehub.app` (comma-separate several; no trailing slash) |
   | `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | from TiDB (§1) |
   | `DB_SSL` | `true` |
   | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | from your email provider (§5) |
   | `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | optional, §6 |
   | `S3_BUCKET`, `S3_REGION`, `S3_ENDPOINT`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | receipt storage, see §7 |
   | `DEV_BYPASS` | `false` (or leave unset) |

   `PORT` is set by the host; the app reads it automatically.
4. Deploy, then open `https://<your-api-host>/health`. You should see `{"ok":true}`.
5. Add the custom domain `api.<domain>`; HTTPS is issued automatically.

---

## 4. Frontend deployment (Vercel)

1. **Add New Project** → import the repo.
2. **Root Directory:** `web`. Framework preset: Next.js (auto-detected). Build/output settings: defaults.
3. Environment variables (Production):

   | Variable | Value |
   |---|---|
   | `NEXT_PUBLIC_API_URL` | `https://api.<domain>/api` (include `/api`) |
   | `NEXT_PUBLIC_DEMO` | `false` |
   | `NEXT_PUBLIC_DEV_BYPASS` | `false` |

   `NEXT_PUBLIC_*` values are baked in **at build time**. If you change one, you must redeploy.
4. Deploy. Add the custom domain `app.<domain>`.
5. Go back to the backend and make sure `CORS_ORIGIN` matches this exact URL.

---

## 5. Email (OTP) setup

Without SMTP, OTP codes are only printed in the server log — users will never receive them.

1. Create an account with Brevo, Resend or Amazon SES.
2. Verify your sending **domain** and add the DNS records they give you: **SPF**, **DKIM** and a **DMARC** record. Without these, OTP emails often land in spam.
3. Use a sender such as `no-reply@<domain>` for `MAIL_FROM`, e.g. `"ExpenseHub <no-reply@expensehub.app>"`.
4. Put the SMTP host, port (587 normally; 465 for SSL), username and password into the backend variables.
5. Test: sign up with a real address and confirm the code arrives in under a minute.

The app already limits abuse: 60-second resend gap, 5 codes per email per hour, 5 wrong attempts per code, 10-minute expiry.

---

## 6. Push notifications (optional)

1. Generate VAPID keys (§2) and set the three `VAPID_*` variables on the backend, then redeploy.
2. Push needs HTTPS and a browser that supports it. On iPhone it only works for the **installed** app (iOS 16.4+).
3. Each user turns it on in **Profile → Notifications → Enable push on this device**.
4. Without keys the app works normally; budget alerts still appear inside the app.

---

## 7. Receipt images (S3-compatible storage)

Receipts are stored in a **private** S3-compatible bucket. The browser never gets a public link: it asks the API, the API checks the receipt belongs to the logged-in user, then streams the file from the bucket.

If `S3_BUCKET` is empty the app falls back to the local folder `UPLOAD_DIR` — fine for development, but **cloud hosts wipe local disks**, so always set the bucket in production.

### Option A — Cloudflare R2 (cheap, no egress fees)
1. Cloudflare dashboard → **R2** → create a bucket (e.g. `expensehub-receipts`). Keep **public access off**.
2. **Manage R2 API tokens** → create a token with *Object Read & Write* on that bucket. Copy the Access Key ID and Secret.
3. Backend variables:

   | Variable | Value |
   |---|---|
   | `S3_BUCKET` | `expensehub-receipts` |
   | `S3_ENDPOINT` | `https://<account-id>.r2.cloudflarestorage.com` |
   | `S3_REGION` | `auto` |
   | `S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY` | from the token |

### Option B — AWS S3
1. Create a bucket in your region with **Block all public access** on.
2. Create an IAM user with a policy allowing only `s3:PutObject`, `s3:GetObject`, `s3:DeleteObject` on `arn:aws:s3:::<bucket>/receipts/*`.
3. Variables: `S3_BUCKET`, `S3_REGION` (e.g. `ap-south-1`), the two keys. Leave `S3_ENDPOINT` empty.

### Option C — Backblaze B2 / MinIO
Use the S3-compatible endpoint they give you as `S3_ENDPOINT`. If it needs path-style URLs set `S3_FORCE_PATH_STYLE=true`.

### Notes
- Files are saved as `receipts/<user-id>/<random>.jpg|png|webp` (change the folder with `S3_PREFIX`). Only JPG, PNG and WebP up to 5 MB are accepted; the type is checked from the file contents.
- If `S3_BUCKET` is set but the keys are missing, the server refuses to start — you will see the reason in the logs.
- **Moving existing receipts** (made while using local disk): set the `S3_*` variables on your computer and run `npm run migrate:receipts` in `server/`. It copies every file in `UPLOAD_DIR` to the bucket and leaves the local files in place.
- Enable bucket versioning or lifecycle/backup rules if you need recovery from accidental deletes.
- With a bucket you can run more than one backend instance (a local disk cannot be shared).

---

## 7a. Scheduled jobs (recurring, reminders, monthly summary)

The API runs one background job at start-up and then every hour. It needs no extra service, but the backend must be **always on** (a sleeping instance skips runs).

| Job | What it does | When |
|---|---|---|
| Recurring | Creates due recurring transactions (once each, never duplicates) and sends "<name> added" for items posted today | every run |
| Reminders | Sends "<name> due tomorrow" the day before an item posts | first run after `REMINDER_HOUR` |
| Monthly summary | Sends last month's income, spending, savings, top category and budget status | first run after `REMINDER_HOUR` on/after the 1st |

- **Sync status** notifications are sent by the API when an offline batch is synced ("3 offline transactions synced" or "1 transaction could not be synced"). They are only sent for entries saved while offline or that waited over a minute — normal instant saves stay silent. Users can turn them off under Notifications.
- Every notification is deduplicated, so hourly runs and restarts never send twice.
- Users switch reminders and summaries on/off under **Notifications**. Push needs VAPID keys (§6); otherwise they appear in the in-app list.
- **Set `TZ`** on the host, otherwise "9 am" and month boundaries follow the server's timezone (often UTC).
- If you ever run more than one backend instance, the jobs run on each — duplicates are still prevented by the dedupe keys, but consider running jobs on one instance only.
- After upgrading from an older version, run `npm run migrate` once: it adds the two new preference columns.

---

## 8. Post-deploy smoke test

Do these on the live site, ideally on a real phone.

- [ ] `https://api.<domain>/health` returns `{"ok":true}`.
- [ ] Open `https://app.<domain>` — splash screen, then login page, no console errors.
- [ ] Sign up with a real email; the OTP arrives; account is created.
- [ ] Log in with password; log out; log in with **email code** ("Forgot password?").
- [ ] Add an expense and an income; balances on Home update.
- [ ] Wallet transfer does not change total income/expense.
- [ ] Set a budget, cross 80% — an alert appears (bell icon).
- [ ] Create a recurring item with a past date — missed entries appear once, not twice.
- [ ] Export CSV and PDF from Reports.
- [ ] Create a recurring item due **tomorrow** and wait for the next job run after `REMINDER_HOUR` — a "due tomorrow" notification appears. Create one due **today** — an "added" notification appears and the transaction exists once.
- [ ] On/after the 1st, a "Your <month> summary" notification arrives for users who had activity last month.
- [ ] Attach a receipt, redeploy the backend, and reopen the receipt (proves it is in the bucket, not on local disk). Check the bucket is private by trying to open the object URL directly — it must be denied.
- [ ] **Offline:** turn on airplane mode, add an expense (it shows "waiting to sync"), turn it off — it syncs automatically with no duplicate, a toast "1 offline transaction synced" appears, and the same message is in the Notifications list.
- [ ] **Install:** Android Chrome "Install app" / iOS Safari "Add to Home Screen". Icon is the ExpenseHub logo.
- [ ] Open another user's data by guessing IDs — you must get "Not found" (data isolation).
- [ ] Chrome DevTools → Lighthouse → PWA audit passes.

---

## 9. Security checklist

- [ ] `JWT_SECRET` is long, random, and different from local.
- [ ] `DEV_BYPASS=false`, `NEXT_PUBLIC_DEV_BYPASS=false`, `NEXT_PUBLIC_DEMO=false` in production. (The dev-login route also refuses to run when `NODE_ENV=production`.)
- [ ] `.env` files are not in Git. Rotate any secret that was ever committed or shared.
- [ ] HTTPS everywhere; `CORS_ORIGIN` lists only your real frontend.
- [ ] Database user has least privilege; TiDB access is restricted if possible.
- [ ] Rate limiting is built in: 600 requests / 15 min per IP overall, 10 *failed* logins / 15 min per IP, 10 OTP-email requests / hour per IP (plus the per-email OTP limits). Over the limit the API answers `429` with a clear message. Confirm `TRUST_PROXY` is right for your host (see §13) — otherwise all users share one limit.
- [ ] Publish a Privacy Policy and Terms — the app stores financial data.

---

## 10. Backups, monitoring, logs

- **Database:** enable and test TiDB Cloud backups; note the restore procedure.
- **Receipts:** turn on bucket versioning or replication.
- **Errors:** add Sentry (frontend and backend) to be alerted about crashes.
- **Uptime:** point an uptime monitor at `/health` (also keeps free-tier hosts awake if you must use one).
- **Logs:** read them in your host's dashboard. The server prints API start, recurring-job errors and email errors.

---

## 11. Releasing updates and rolling back

1. Push to the main branch; both hosts redeploy automatically.
2. If the change touches the database, run your `ALTER TABLE` against TiDB **before** deploying the new backend.
3. If you change anything in `web/public/sw.js` or want to force all installed apps to refresh, bump `CACHE` (currently `expensehub-v1`) in `sw.js`.
4. Roll back from the host's dashboard ("redeploy previous version"). Database changes are not rolled back automatically.

---

## 12. Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| "Cannot reach the server" / "Failed to fetch" on the site | Wrong `NEXT_PUBLIC_API_URL`, API is down, or CORS | Check `/health`; make sure the URL ends with `/api`; make sure `CORS_ORIGIN` equals the frontend URL exactly; redeploy the frontend after changing `NEXT_PUBLIC_*`. |
| Backend crashes at start with `.env: not found` | Using `npm start` | Use `npm run start:prod`. |
| `ECONNREFUSED` / `ER_ACCESS_DENIED` from the API | Bad DB variables, SSL off, or IP not allowed | Check `DB_*`, set `DB_SSL=true`, allow the host in TiDB. |
| `Table ... doesn't exist` | Migration not run on this database | Run `npm run migrate` against TiDB (§1). |
| OTP email never arrives | SMTP not set, or domain not verified | Set `SMTP_*`; add SPF/DKIM/DMARC; check spam. |
| Push doesn't work | No VAPID keys, not HTTPS, or iOS not installed | See §6. |
| Receipts vanish after deploy | `S3_BUCKET` not set, so files went to the local disk | Configure the bucket (§7), then run `npm run migrate:receipts` for old files. |
| Receipt upload fails with 500 | Wrong bucket, endpoint or keys, or the token lacks write access | Check the `S3_*` values and the token's permissions; read the backend log. |
| Many users get "Too many requests" at once | `TRUST_PROXY` wrong, so everyone looks like one IP | Set `TRUST_PROXY` to the number of proxies in front of the API (usually 1). |
| Users see the old version | Cached service worker | Bump `CACHE` in `sw.js`, redeploy, hard-refresh. |
| Recurring items don't appear on time | Sleeping/free instance | Use an always-on instance. Items also catch up when the Recurring page is opened. |
| Local only: `Internal Server Error` on `localhost:3000` | `next build` run while `next dev` was running | Stop dev, delete `web/.next`, start again. |

---

## 13. Environment variable reference

**Backend (`server`)**

| Variable | Required | Notes |
|---|---|---|
| `NODE_ENV` | yes | `production` |
| `PORT` | host sets it | default 4000 |
| `JWT_SECRET` | yes | random, long |
| `CORS_ORIGIN` | yes | frontend URL(s), comma-separated |
| `DB_HOST` `DB_PORT` `DB_USER` `DB_PASSWORD` `DB_NAME` | yes | TiDB connection |
| `DB_SSL` | yes | `true` for TiDB Cloud |
| `SMTP_HOST` `SMTP_PORT` `SMTP_USER` `SMTP_PASS` `MAIL_FROM` | yes for real OTP | |
| `VAPID_PUBLIC_KEY` `VAPID_PRIVATE_KEY` `VAPID_SUBJECT` | optional | push |
| `S3_BUCKET` | for receipts in production | bucket name; empty = local disk |
| `S3_REGION` | no | `auto` for R2, e.g. `ap-south-1` for AWS |
| `S3_ENDPOINT` | R2 / B2 / MinIO | empty for AWS |
| `S3_ACCESS_KEY_ID` `S3_SECRET_ACCESS_KEY` | with `S3_BUCKET` | |
| `S3_FORCE_PATH_STYLE` `S3_PREFIX` | no | path-style URLs; folder prefix (default `receipts`) |
| `UPLOAD_DIR` | local dev only | used only when `S3_BUCKET` is empty |
| `DEV_BYPASS` | no | must be `false`/unset |
| `TRUST_PROXY` | no | number of proxies in front of the API. Defaults to `1` in production (correct for Render, Railway, Fly, Heroku). Set `0` if the API is exposed directly with no proxy. |
| `RATE_LIMIT_OFF` | no | `true` disables rate limiting (local testing only) |
| `TZ` | recommended | e.g. `Asia/Kolkata`. Controls what "today", "tomorrow" and month boundaries mean for the scheduled jobs. |
| `REMINDER_HOUR` | no | hour (0–23, server time) after which reminders and summaries go out. Default `9`. |

**Frontend (`web`)**

| Variable | Required | Notes |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | yes | `https://api.<domain>/api` |
| `NEXT_PUBLIC_DEMO` | no | `false` in production |
| `NEXT_PUBLIC_DEV_BYPASS` | no | `false` in production |

---

## 14. Quick launch order

1. TiDB cluster → run `npm run migrate`.
2. Email provider + DNS records.
3. Deploy backend → check `/health`.
4. Deploy frontend with `NEXT_PUBLIC_API_URL`.
5. Set `CORS_ORIGIN` to the frontend URL → redeploy backend.
6. Run the smoke test (§8).
7. Share the link; install on a phone.

---

## Public pages, SEO and ads

The home page (for signed-out visitors), `/about`, `/contact`, `/privacy-policy`, `/terms`, `/disclaimer`, `/resources` and `/resources/<slug>` are public and indexable. Signed-in app screens send `X-Robots-Tag: noindex`.

Set these on the **frontend** host and redeploy:

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | Your real public URL with no trailing slash (used for canonical links, sitemap, robots). |
| `NEXT_PUBLIC_CONTACT_EMAIL` | A real mailbox you read. Shown on the Contact and Privacy pages. |
| `NEXT_PUBLIC_GSC_VERIFICATION` | Optional: the content value of Google Search Console's HTML-tag verification. |

Getting indexed: add the site as a property in Google Search Console, verify it, then submit `https://<your-domain>/sitemap.xml`. Use "URL inspection → Request indexing" on the home page and `/resources`.

Before applying for AdSense: add more original articles in `web/lib/articles.js`, review every public page, and make sure the contact email works. After approval, add the ad script and publish `ads.txt` (put it in `web/public/ads.txt`). If you serve visitors in the EEA/UK, add a consent banner (Google-certified CMP).
