/**
 * The keeping function on AWS: `handler.js`, with a bucket to put files in (`infra/keep.yml`).
 *
 * The AWS SDK comes with Lambda's Node runtime, so nothing is packaged with this but this folder,
 * `src/` and the schema, laid out as they are here.
 *
 * NOT YET RUN ON AWS. `handler.js` and `core.js` are tested and the dev server runs them; this file
 * and the template are written from the documentation: expect to fix something the first time.
 */
import { readFileSync } from 'node:fs';
import { S3Client, HeadObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3';
import { createHandler } from './handler.js';
import { SPELL_TEXT } from '../src/spell-text.js';

const { BUCKET, SITE, KEPT, MAY_ASK } = process.env;
const s3 = new S3Client({});

export const handler = createHandler({
  schema: JSON.parse(readFileSync(new URL('../docs/character.schema.json', import.meta.url), 'utf8')),
  texts: SPELL_TEXT,
  site: SITE ?? '',
  kept: KEPT ?? '',
  mayAsk: (MAY_ASK ?? '').split(',').filter(Boolean),
  has: async (path) => {
    try { await s3.send(new HeadObjectCommand({ Bucket: BUCKET, Key: path })); return true; } catch (error) {
      if (/** @type {any} */ (error)?.$metadata?.httpStatusCode === 404) return false;
      throw error;
    }
  },
  // A kept file never changes, so it may be cached for good.
  put: async (path, text) => void (await s3.send(new PutObjectCommand({ Bucket: BUCKET, Key: path, Body: text, ContentType: 'application/json; charset=utf-8', CacheControl: 'public, max-age=31536000, immutable' }))),
});
