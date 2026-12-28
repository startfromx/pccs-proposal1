import { createClient } from '@supabase/supabase-js';
import { mkdir, stat, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

const SUPABASE_URL = 'https://dgorcusvenmgbfbglaff.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRnb3JjdXN2ZW5tZ2JmYmdsYWZmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTI5MjMwMDcsImV4cCI6MjEwODQ5OTAwN30.l_e18dy-QIit4geBWx1Be8u-WK_Ybik_-EnEQNezKq8';

const SITE_ROOT = 'Website/download code/pccs-proposal1-main/option1';
const OUTPUT_JSON = `${SITE_ROOT}/content/investor-documents.json`;
const SETTINGS_OUTPUT_JSON = `${SITE_ROOT}/content/investor-settings.json`;
const DEFAULT_ANNOUNCEMENTS_URL = 'https://my.bursamalaysia.com/market/market-updates/company-announcements';
const CMS_DISK_ROOT = `${SITE_ROOT}/assets/cms`;
const CMS_PUBLIC_PREFIX = '../assets/cms'; // relative to pages/*.html
const STORAGE_PREFIX = `${SUPABASE_URL}/storage/v1/object/public/pccs-media/`;

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const { data, error } = await supabase
  .from('pccs_investor_documents_shared')
  .select('*')
  .eq('published', true)
  .order('category')
  .order('year', { ascending: false })
  .order('sort_order');

if (error) {
  console.error('Supabase query failed:', error);
  process.exit(1);
}

if (!data || data.length === 0) {
  console.error('pccs_investor_documents_shared returned 0 published rows — refusing to overwrite JSON.');
  process.exit(1);
}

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

const mirrored = [];
for (const row of data) {
  const newUrl = await mirrorFile(row.file_url);
  mirrored.push({ ...row, file_url: newUrl });
}

await mkdir(dirname(OUTPUT_JSON), { recursive: true });
await writeFile(OUTPUT_JSON, JSON.stringify(mirrored, null, 2) + '\n');

const { data: settingsData, error: settingsError } = await supabase
  .from('pccs_settings')
  .select('value')
  .eq('key', 'investors_bursa_announcements_url')
  .maybeSingle();

if (settingsError) {
  console.error('Supabase settings query failed:', settingsError);
  process.exit(1);
}

const announcementsUrl = String(settingsData?.value || DEFAULT_ANNOUNCEMENTS_URL).trim() || DEFAULT_ANNOUNCEMENTS_URL;
await writeFile(SETTINGS_OUTPUT_JSON, JSON.stringify({ bursa_announcements_url: announcementsUrl }, null, 2) + '\n');

console.log(`Wrote ${mirrored.length} investor-documents rows -> ${OUTPUT_JSON}`);
console.log(`Wrote investor settings -> ${SETTINGS_OUTPUT_JSON}`);
console.log(`  Files downloaded: ${downloaded}, cached: ${cached}, kept external: ${kept}, failed: ${failed}`);

if (failed > 0) process.exit(2);
