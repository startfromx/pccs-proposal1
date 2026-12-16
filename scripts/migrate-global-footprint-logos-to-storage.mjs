// One-time migration: upload each subsidiary logo from
// option1/images/group/subsidiaries/* into Supabase Storage at
// pccs-media/global-footprint/<slug>/logo.<ext>, one copy per company slug
// (14 destinations from 11 source files; some logos are shared across
// companies).
//
// Run twice: first dry-run to preview, then with --apply to do it.
//   SUPABASE_EMAIL=you@pccs ... node scripts/migrate-global-footprint-logos-to-storage.mjs
//   SUPABASE_EMAIL=you@pccs ... node scripts/migrate-global-footprint-logos-to-storage.mjs --apply
//
// Idempotent: upload uses upsert, so re-running simply overwrites objects
// at the same deterministic path.
//
// Needs an admin Supabase account (authenticated role has write access to
// the pccs-media bucket — same permissions the admin UI uses).

import { createClient } from '@supabase/supabase-js';
import { readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';

const SUPABASE_URL = 'https://dgorcusvenmgbfbglaff.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRnb3JjdXN2ZW5tZ2JmYmdsYWZmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTI5MjMwMDcsImV4cCI6MjEwODQ5OTAwN30.l_e18dy-QIit4geBWx1Be8u-WK_Ybik_-EnEQNezKq8';

const LOGOS_ROOT = 'Website/download code/pccs-proposal1-main/option1/images/group/subsidiaries';
const BUCKET = 'pccs-media';
const STORAGE_PREFIX = 'global-footprint';

// company slug -> source filename inside LOGOS_ROOT.
// Ordered to match the display order of the footprint grid.
const UPLOADS = [
  { slug: 'pccs-garments-suzhou',         file: 'sgl-pccs-garments-suzhou-2048.webp' },
  { slug: 'pccs-garments-shandong',       file: 'sgl-pccs-garments-shandong-2048.webp' },
  { slug: 'thirty-three-shanghai',        file: 'thirty-three-2048.webp' },
  { slug: 'wan-he-da-manufacturing',      file: 'whd-2048.webp' },
  { slug: 'thirty-three-apparels-cambodia', file: 'thirty-three-2048.webp' },
  { slug: 'beauty-silk-screen',           file: 'bs-2048.webp' },
  { slug: 'perfect-seamless-garment',     file: 'pg-perfect-seamless-2048.webp' },
  { slug: 'binh-thuan-nha-be',            file: 'nhabe-corporation.png' },
  { slug: 'tuy-phong-garment',            file: 'nhabe-corporation.png' },
  { slug: 'pccs-group-berhad',            file: 'pccs-logo-color-2048.webp' },
  { slug: 'la-prima-medtech',             file: 'la-prima-2048.webp' },
  { slug: 'southern-auto-capital',        file: 'ezfy-2048.webp' },
  { slug: 'pccs-hong-kong',               file: 'hk-2048.webp' },
  { slug: 'la-prima-medicare',            file: 'la-prima-2048.webp' }
];

function contentTypeFor(filename) {
  if (/\.webp$/i.test(filename)) return 'image/webp';
  if (/\.png$/i.test(filename)) return 'image/png';
  if (/\.jpe?g$/i.test(filename)) return 'image/jpeg';
  if (/\.svg$/i.test(filename)) return 'image/svg+xml';
  return 'application/octet-stream';
}

function extensionFor(filename) {
  const match = filename.toLowerCase().match(/\.[a-z0-9]+$/);
  return match ? match[0] : '';
}

function publicUrlFor(path) {
  return `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/` +
    path.split('/').map(encodeURIComponent).join('/');
}

const APPLY = process.argv.includes('--apply');
const EMAIL = process.env.SUPABASE_EMAIL;
const PASSWORD = process.env.SUPABASE_PASSWORD;

if (!EMAIL || !PASSWORD) {
  console.error('Set SUPABASE_EMAIL and SUPABASE_PASSWORD env vars (admin account).');
  process.exit(1);
}

console.log(APPLY
  ? '*** APPLY MODE — will upload logos to Supabase Storage ***'
  : 'DRY RUN — no changes will be made. Add --apply to execute.');

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const { error: authErr } = await supabase.auth.signInWithPassword({ email: EMAIL, password: PASSWORD });
if (authErr) { console.error('Auth failed:', authErr.message); process.exit(1); }
console.log(`Signed in as ${EMAIL}.`);

let uploaded = 0;
let skipped = 0;
let errors = 0;

for (const { slug, file } of UPLOADS) {
  const diskPath = join(LOGOS_ROOT, file);
  const ext = extensionFor(file);
  // Keep the source extension (PNG stays .png, WebP stays .webp); the admin
  // UI's uploadWebp helper writes .webp later, but we don't recode here.
  const storagePath = `${STORAGE_PREFIX}/${slug}/logo${ext}`;
  const publicUrl = publicUrlFor(storagePath);

  let fileStat;
  try {
    fileStat = await stat(diskPath);
  } catch (err) {
    console.error(`  ✗ MISSING FILE: ${diskPath} (${err.message})`);
    errors += 1;
    continue;
  }

  if (!APPLY) {
    console.log(`  → would upload ${diskPath} (${fileStat.size} bytes) → ${storagePath}`);
    console.log(`     public URL: ${publicUrl}`);
    skipped += 1;
    continue;
  }

  try {
    const buffer = await readFile(diskPath);
    const { error: uploadErr } = await supabase.storage
      .from(BUCKET)
      .upload(storagePath, buffer, { contentType: contentTypeFor(file), upsert: true });
    if (uploadErr) throw uploadErr;
    uploaded += 1;
    console.log(`  ✓ ${file} → ${storagePath}`);
    console.log(`     public URL: ${publicUrl}`);
  } catch (err) {
    errors += 1;
    console.error(`  ERROR on ${file} → ${storagePath}:`, err.message);
  }
}

console.log('');
console.log(`Done. ${APPLY ? `Uploaded: ${uploaded}` : `Would upload: ${skipped}`}. Errors: ${errors}. Total destinations: ${UPLOADS.length}.`);

if (!APPLY) {
  console.log('');
  console.log('This was a dry run. If the preview looks right, re-run with --apply to execute.');
}
