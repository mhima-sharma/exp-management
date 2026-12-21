import fs from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import path from 'node:path';
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';

// Receipt storage. Uses an S3-compatible bucket (AWS S3, Cloudflare R2, Backblaze B2, MinIO...) when
// S3_BUCKET is set; otherwise falls back to a local folder (fine for development).
const bucket = process.env.S3_BUCKET;
export const storageDriver = bucket ? 's3' : 'local';

if (bucket && (!process.env.S3_ACCESS_KEY_ID || !process.env.S3_SECRET_ACCESS_KEY)) {
  throw new Error('S3_BUCKET is set but S3_ACCESS_KEY_ID / S3_SECRET_ACCESS_KEY are missing.');
}

const s3 = bucket
  ? new S3Client({
      region: process.env.S3_REGION || 'auto',            // R2 uses "auto"
      endpoint: process.env.S3_ENDPOINT || undefined,      // needed for R2 / B2 / MinIO, leave empty for AWS
      forcePathStyle: process.env.S3_FORCE_PATH_STYLE === 'true',
      credentials: { accessKeyId: process.env.S3_ACCESS_KEY_ID, secretAccessKey: process.env.S3_SECRET_ACCESS_KEY },
    })
  : null;

const ROOT = path.resolve(process.env.UPLOAD_DIR || './uploads');
const prefix = (process.env.S3_PREFIX || 'receipts').replace(/^\/+|\/+$/g, '');
// Never trust a stored name: strip any path parts so a bad value can't escape the user's folder.
const keyFor = (userId, name) => `${prefix}/${path.basename(userId)}/${path.basename(name)}`;
const missing = (e) => e?.name === 'NoSuchKey' || e?.name === 'NotFound' || e?.$metadata?.httpStatusCode === 404;

export async function putReceipt(userId, name, body, contentType) {
  if (s3) {
    await s3.send(new PutObjectCommand({ Bucket: bucket, Key: keyFor(userId, name), Body: body, ContentType: contentType, CacheControl: 'private, max-age=31536000' }));
    return;
  }
  const dir = path.join(ROOT, path.basename(userId));
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, path.basename(name)), body);
}

// Returns { stream } or null when the file doesn't exist.
export async function getReceipt(userId, name) {
  if (s3) {
    try {
      const out = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: keyFor(userId, name) }));
      return { stream: out.Body };
    } catch (e) { if (missing(e)) return null; throw e; }
  }
  const file = path.join(ROOT, path.basename(userId), path.basename(name));
  try { await fs.access(file); } catch { return null; }
  return { stream: createReadStream(file) };
}

export async function deleteReceipt(userId, name) {
  if (!name) return;
  if (s3) { await s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: keyFor(userId, name) })); return; }
  await fs.rm(path.join(ROOT, path.basename(userId), path.basename(name)), { force: true });
}
