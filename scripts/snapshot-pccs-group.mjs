import { createClient } from '@supabase/supabase-js';
import { mkdir, stat, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

const SUPABASE_URL = 'https://dgorcusvenmgbfbglaff.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRnb3JjdXN2ZW5tZ2JmYmdsYWZmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTI5MjMwMDcsImV4cCI6MjEwODQ5OTAwN30.l_e18dy-QIit4geBWx1Be8u-WK_Ybik_-EnEQNezKq8';

const SITE_ROOT = 'Website/download code/pccs-proposal1-main/option1';
const OUTPUT_JSON = `${SITE_ROOT}/content/group-content.json`;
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
        if (remoteLen > 0 && remoteLen === existingSize) {
          cached += 1;
          return publicUrl;
        }
      }
    } catch { /* fall through to full download */ }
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

const [storyResult, leadersResult] = await Promise.all([
  supabase.from('pccs_group_story').select('*').eq('published', true),
  supabase.from('pccs_group_leaders').select('*').eq('published', true).order('sort_order')
]);

if (storyResult.error) { console.error('pccs_group_story query failed:', storyResult.error); process.exit(1); }
if (leadersResult.error) { console.error('pccs_group_leaders query failed:', leadersResult.error); process.exit(1); }

const storyRows = storyResult.data || [];
const leaderRows = leadersResult.data || [];

if (storyRows.length === 0 && leaderRows.length === 0) {
  console.error('Both group tables returned 0 rows — refusing to overwrite JSON.');
  process.exit(1);
}

const out = { en: { story: null, leaders: [] }, zh: { story: null, leaders: [] } };

for (const row of storyRows) {
  const lang = row.language === 'zh' ? 'zh' : 'en';
  out[lang].story = row;
}

for (const row of leaderRows) {
  const lang = row.language === 'zh' ? 'zh' : 'en';
  const mirroredPath = await mirrorFile(row.image_path);
  out[lang].leaders.push({ ...row, name_zh: row.name_zh || null, image_path: mirroredPath });
}

await mkdir(dirname(OUTPUT_JSON), { recursive: true });
await writeFile(OUTPUT_JSON, JSON.stringify(out, null, 2) + '\n');

console.log(`Wrote group JSON -> ${OUTPUT_JSON}`);
console.log(`  story: en=${!!out.en.story} zh=${!!out.zh.story}`);
console.log(`  leaders: en=${out.en.leaders.length} zh=${out.zh.leaders.length}`);
console.log(`  portraits downloaded: ${downloaded}, cached: ${cached}, kept external: ${kept}, failed: ${failed}`);

if (failed > 0) process.exit(2);
