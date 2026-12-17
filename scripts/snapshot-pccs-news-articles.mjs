import { createClient } from '@supabase/supabase-js';
import { mkdir, stat, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

const SUPABASE_URL = 'https://dgorcusvenmgbfbglaff.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRnb3JjdXN2ZW5tZ2JmYmdsYWZmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTI5MjMwMDcsImV4cCI6MjEwODQ5OTAwN30.l_e18dy-QIit4geBWx1Be8u-WK_Ybik_-EnEQNezKq8';

const SITE_ROOT = 'Website/download code/pccs-proposal1-main/option1';
const OUTPUT_JSON = `${SITE_ROOT}/content/news-articles.json`;
const SETTINGS_OUTPUT_JSON = `${SITE_ROOT}/content/newsroom-settings.json`;
const CMS_DISK_ROOT = `${SITE_ROOT}/assets/cms`;
const CMS_PUBLIC_PREFIX = '../assets/cms'; // relative to pages/*.html
const STORAGE_PREFIX = `${SUPABASE_URL}/storage/v1/object/public/pccs-media/`;

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let downloaded = 0;
let cached = 0;
let kept = 0;
let failed = 0;

async function localSize(path) {
  try { return (await stat(path)).size; } catch { return -1; }
}

async function mirrorFile(url) {
  if (!url || typeof url !== 'string') return url;
  if (!url.startsWith(STORAGE_PREFIX)) {
    kept += 1;
    return url;
  }
  const encodedRelativePath = url.slice(STORAGE_PREFIX.length).split('?')[0];
  const decodedRelativePath = decodeURIComponent(encodedRelativePath);
  const diskPath = join(CMS_DISK_ROOT, decodedRelativePath);
  const publicUrl = `${CMS_PUBLIC_PREFIX}/${encodedRelativePath}`;

  const existingSize = await localSize(diskPath);
  if (existingSize > 0) {
    try {
      const head = await fetch(url, { method: 'HEAD' });
      if (head.ok) {
        const remoteLen = Number(head.headers.get('content-length') || '-1');
        if (remoteLen > 0 && remoteLen === existingSize) { cached += 1; return publicUrl; }
      }
    } catch { /* fall through */ }
  }

  const response = await fetch(url);
  if (!response.ok) {
    console.error(`Download failed (${response.status}): ${url}`);
    failed += 1;
    return url;
  }
  const buffer = Buffer.from(await response.arrayBuffer());
  await mkdir(dirname(diskPath), { recursive: true });
  await writeFile(diskPath, buffer);
  downloaded += 1;
  return publicUrl;
}

async function mirrorBody(blocks) {
  if (!Array.isArray(blocks)) return blocks;
  const out = [];
  for (const block of blocks) {
    if (block && typeof block === 'object' && block.type === 'image' && typeof block.url === 'string') {
      out.push({ ...block, url: await mirrorFile(block.url) });
    } else {
      out.push(block);
    }
  }
  return out;
}

const { data, error } = await supabase
  .from('pccs_news_articles')
  .select('*')
  .eq('status', 'published')
  .lte('published_at', new Date().toISOString())
  .order('event_date', { ascending: false, nullsFirst: false })
  .order('published_at', { ascending: false });

if (error) {
  console.error('Supabase query failed:', error);
  process.exit(1);
}

if (!data || data.length === 0) {
  console.error('pccs_news_articles returned 0 published rows — refusing to overwrite JSON.');
  process.exit(1);
}

const { data: settingsRow, error: settingsError } = await supabase
  .from('pccs_settings')
  .select('value')
  .eq('key', 'newsroom_visible_categories')
  .maybeSingle();

if (settingsError || !settingsRow) {
  console.error('newsroom_visible_categories query failed. Run option1/scripts/seed-newsroom-visible-categories.sql first:', settingsError || 'row not found');
  process.exit(1);
}

let visibleCategories;
try {
  visibleCategories = JSON.parse(settingsRow.value || '[]');
  if (!Array.isArray(visibleCategories)) throw new Error('value is not a JSON array');
} catch (error) {
  console.error('newsroom_visible_categories contains invalid JSON:', error.message);
  process.exit(1);
}

const mirrored = [];
for (const row of data) {
  const copy = { ...row };
  copy.cover_image_url = await mirrorFile(row.cover_image_url);
  copy.body_en = await mirrorBody(row.body_en);
  copy.body_zh = await mirrorBody(row.body_zh);
  mirrored.push(copy);
}

await mkdir(dirname(OUTPUT_JSON), { recursive: true });
await writeFile(OUTPUT_JSON, JSON.stringify(mirrored, null, 2) + '\n');
// Object format leaves room for future public newsroom settings without changing consumers.
await writeFile(SETTINGS_OUTPUT_JSON, JSON.stringify({ newsroom_visible_categories: visibleCategories }, null, 2) + '\n');

console.log(`Wrote ${mirrored.length} news-articles rows -> ${OUTPUT_JSON}`);
console.log(`Wrote newsroom settings -> ${SETTINGS_OUTPUT_JSON}`);
console.log(`  Images downloaded: ${downloaded}, cached: ${cached}, kept external: ${kept}, failed: ${failed}`);

if (failed > 0) process.exit(2);
