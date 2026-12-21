// One-off: copy receipts saved on local disk (UPLOAD_DIR) into the S3 bucket configured in the environment.
// Usage:  npm run migrate:receipts        (needs S3_* variables; keeps the local files untouched)
import fs from 'node:fs/promises';
import path from 'node:path';
import { putReceipt, storageDriver } from './storage.js';

if (storageDriver !== 's3') { console.error('Set S3_BUCKET and the other S3_* variables first.'); process.exit(1); }
const ROOT = path.resolve(process.env.UPLOAD_DIR || './uploads');
const mime = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

let ok = 0, failed = 0;
for (const user of await fs.readdir(ROOT).catch(() => [])) {
  for (const name of await fs.readdir(path.join(ROOT, user)).catch(() => [])) {
    try {
      await putReceipt(user, name, await fs.readFile(path.join(ROOT, user, name)), mime[name.split('.').pop()] || 'application/octet-stream');
      ok++;
    } catch (e) { failed++; console.error('failed', user, name, e.message); }
  }
}
console.log(`Uploaded ${ok} file(s), ${failed} failed.`);
