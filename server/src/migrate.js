import fs from 'node:fs';
import mysql from 'mysql2/promise';
import { randomUUID } from 'node:crypto';

const conn = await mysql.createConnection({
  host: process.env.DB_HOST, port: Number(process.env.DB_PORT || 4000),
  user: process.env.DB_USER, password: process.env.DB_PASSWORD,
  ssl: process.env.DB_SSL === 'true' ? { minVersion: 'TLSv1.2' } : undefined,
  multipleStatements: true,
});
await conn.query(`CREATE DATABASE IF NOT EXISTS \`${process.env.DB_NAME}\``);
await conn.query(`USE \`${process.env.DB_NAME}\``);
await conn.query(fs.readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'));

// Existing databases: add the new preference columns (CREATE TABLE IF NOT EXISTS does not alter old tables).
for (const col of ['recurring_reminders', 'monthly_summary', 'sync_status', 'daily_reminder']) {
  const [[c]] = await conn.query("SELECT COUNT(*) n FROM information_schema.columns WHERE table_schema=? AND table_name='notification_prefs' AND column_name=?", [process.env.DB_NAME, col]);
  if (!c.n) { await conn.query(`ALTER TABLE notification_prefs ADD COLUMN ${col} TINYINT(1) NOT NULL DEFAULT 1`); console.log('Added column', col); }
}

const [[{ n }]] = await conn.query('SELECT COUNT(*) n FROM categories WHERE user_id IS NULL');
if (!n) {
  const exp = [['Food','🍔'],['Travel','🚌'],['Shopping','🛍️'],['Rent','🏠'],['Healthcare','💊'],['Education','🎓'],['Entertainment','🎬'],['Bills','🧾'],['Others','📦']];
  const inc = [['Salary','💼'],['Business','🏢'],['Freelance','💻'],['Investment returns','📈'],['Bonus','🎁'],['Others','📦']];
  const rows = [...exp.map(([a,b]) => [randomUUID(), null, a, 'expense', b]), ...inc.map(([a,b]) => [randomUUID(), null, a, 'income', b])];
  await conn.query('INSERT INTO categories (id,user_id,name,type,icon) VALUES ?', [rows]);
  console.log('Seeded default categories');
}
console.log('Migration complete');
await conn.end();
