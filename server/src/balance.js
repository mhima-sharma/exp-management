// Wallet balance = opening + income - expense + transfers_in - transfers_out
// Soft-deleted transactions are excluded (BR-6).
export const WALLET_BALANCE_SQL = `
SELECT w.id, w.name, w.type, w.opening_balance, w.is_savings,
  w.opening_balance
  + COALESCE((SELECT SUM(amount) FROM transactions t WHERE t.wallet_id=w.id AND t.type='income'   AND t.deleted_at IS NULL),0)
  - COALESCE((SELECT SUM(amount) FROM transactions t WHERE t.wallet_id=w.id AND t.type='expense'  AND t.deleted_at IS NULL),0)
  - COALESCE((SELECT SUM(amount) FROM transactions t WHERE t.wallet_id=w.id AND t.type='transfer' AND t.deleted_at IS NULL),0)
  + COALESCE((SELECT SUM(amount) FROM transactions t WHERE t.to_wallet_id=w.id AND t.type='transfer' AND t.deleted_at IS NULL),0)
  AS balance
FROM wallets w WHERE w.user_id=? AND w.deleted_at IS NULL ORDER BY w.created_at`;
