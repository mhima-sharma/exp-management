-- ExpenseHub schema (TiDB / MySQL compatible)
-- Money: DECIMAL(15,2) everywhere (BR-10). Soft delete via deleted_at (BR-6).

CREATE TABLE IF NOT EXISTS users (
  id            CHAR(36) PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(190) NOT NULL,
  password_hash VARCHAR(100) NOT NULL,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_users_email (email)
);

CREATE TABLE IF NOT EXISTS wallets (
  id              CHAR(36) PRIMARY KEY,
  user_id         CHAR(36) NOT NULL,
  name            VARCHAR(80) NOT NULL,
  type            ENUM('cash','bank','upi','credit_card','savings','other') NOT NULL DEFAULT 'cash',
  opening_balance DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  is_savings      TINYINT(1) NOT NULL DEFAULT 0,
  deleted_at      TIMESTAMP NULL,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  KEY idx_wallets_user (user_id)
);

-- user_id NULL = system default category
CREATE TABLE IF NOT EXISTS categories (
  id         CHAR(36) PRIMARY KEY,
  user_id    CHAR(36) NULL,
  name       VARCHAR(60) NOT NULL,
  type       ENUM('expense','income') NOT NULL,
  icon       VARCHAR(10) NULL,
  deleted_at TIMESTAMP NULL,
  KEY idx_categories_user (user_id)
);

CREATE TABLE IF NOT EXISTS transactions (
  id             CHAR(36) PRIMARY KEY,
  user_id        CHAR(36) NOT NULL,
  client_txn_id  CHAR(36) NOT NULL,            -- idempotency key (FR-12)
  type           ENUM('expense','income','transfer') NOT NULL,
  wallet_id      CHAR(36) NOT NULL,            -- source wallet
  to_wallet_id   CHAR(36) NULL,                -- transfers only
  category_id    CHAR(36) NULL,
  title          VARCHAR(150) NULL,
  amount         DECIMAL(15,2) NOT NULL,
  txn_date       DATE NOT NULL,
  payment_method VARCHAR(30) NULL,
  source         VARCHAR(100) NULL,            -- income source
  notes          TEXT NULL,
  receipt_url    VARCHAR(500) NULL,
  recurring_id   CHAR(36) NULL,
  deleted_at     TIMESTAMP NULL,
  created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_txn_client (user_id, client_txn_id),
  KEY idx_txn_user_date (user_id, txn_date),
  KEY idx_txn_wallet (wallet_id),
  KEY idx_txn_category (user_id, category_id)
);

CREATE TABLE IF NOT EXISTS budgets (
  id          CHAR(36) PRIMARY KEY,
  user_id     CHAR(36) NOT NULL,
  category_id CHAR(36) NULL,                   -- NULL = overall monthly budget
  month       CHAR(7) NOT NULL,                -- YYYY-MM
  amount      DECIMAL(15,2) NOT NULL,
  UNIQUE KEY uq_budget (user_id, month, category_id),
  KEY idx_budget_user (user_id)
);

CREATE TABLE IF NOT EXISTS recurring_transactions (
  id             CHAR(36) PRIMARY KEY,
  user_id        CHAR(36) NOT NULL,
  type           ENUM('expense','income') NOT NULL,
  wallet_id      CHAR(36) NOT NULL,
  category_id    CHAR(36) NULL,
  title          VARCHAR(150) NOT NULL,
  amount         DECIMAL(15,2) NOT NULL,
  frequency      ENUM('daily','weekly','monthly','yearly') NOT NULL,
  next_run_date  DATE NOT NULL,
  active         TINYINT(1) NOT NULL DEFAULT 1,
  KEY idx_rec_due (active, next_run_date)
);

CREATE TABLE IF NOT EXISTS push_subscriptions (
  id         CHAR(36) PRIMARY KEY,
  user_id    CHAR(36) NOT NULL,
  endpoint   VARCHAR(500) NOT NULL,
  payload    TEXT NOT NULL,
  KEY idx_push_user (user_id)
);

-- Email OTPs for signup verification and passwordless login
CREATE TABLE IF NOT EXISTS email_otps (
  id         CHAR(36) PRIMARY KEY,
  email      VARCHAR(190) NOT NULL,
  purpose    ENUM('register','login') NOT NULL,
  code_hash  CHAR(64) NOT NULL,
  attempts   INT NOT NULL DEFAULT 0,
  expires_at DATETIME NOT NULL,
  used_at    DATETIME NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  KEY idx_otp_email (email, purpose, created_at)
);

CREATE TABLE IF NOT EXISTS notifications (
  id         CHAR(36) PRIMARY KEY,
  user_id    CHAR(36) NOT NULL,
  type       VARCHAR(30) NOT NULL,
  title      VARCHAR(150) NOT NULL,
  body       VARCHAR(500) NOT NULL,
  dedupe_key VARCHAR(120) NOT NULL,
  read_at    DATETIME NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_notif_dedupe (user_id, dedupe_key),
  KEY idx_notif_user (user_id, created_at)
);

CREATE TABLE IF NOT EXISTS notification_prefs (
  user_id       CHAR(36) PRIMARY KEY,
  budget_alerts TINYINT(1) NOT NULL DEFAULT 1,
  push_enabled  TINYINT(1) NOT NULL DEFAULT 1,
  recurring_reminders TINYINT(1) NOT NULL DEFAULT 1,
  monthly_summary     TINYINT(1) NOT NULL DEFAULT 1,
  sync_status         TINYINT(1) NOT NULL DEFAULT 1,
  daily_reminder      TINYINT(1) NOT NULL DEFAULT 1
);
