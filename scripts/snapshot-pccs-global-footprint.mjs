import { createClient } from '@supabase/supabase-js';
import { mkdir, stat, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

const SUPABASE_URL = 'https://dgorcusvenmgbfbglaff.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRnb3JjdXN2ZW5tZ2JmYmdsYWZmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTI5MjMwMDcsImV4cCI6MjEwODQ5OTAwN30.l_e18dy-QIit4geBWx1Be8u-WK_Ybik_-EnEQNezKq8';

const SITE_ROOT = 'Website/download code/pccs-proposal1-main/option1';
const OUTPUT_JSON = `${SITE_ROOT}/content/global-footprint.json`;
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

const [headerResult, countriesResult, companiesResult] = await Promise.all([
  supabase.from('pccs_global_footprint_header').select('*').eq('published', true).limit(1),
  supabase.from('pccs_global_footprint_countries').select('*').eq('published', true).order('sort_order'),
  supabase.from('pccs_global_footprint_companies').select('*').eq('published', true).order('country_slug').order('sort_order')
]);

if (headerResult.error)    { console.error('pccs_global_footprint_header query failed:',    headerResult.error);    process.exit(1); }
if (countriesResult.error) { console.error('pccs_global_footprint_countries query failed:', countriesResult.error); process.exit(1); }
if (companiesResult.error) { console.error('pccs_global_footprint_companies query failed:', companiesResult.error); process.exit(1); }

const header    = (headerResult.data    || [])[0] || null;
const countries = countriesResult.data   || [];
const companies = companiesResult.data   || [];

if (!header && countries.length === 0 && companies.length === 0) {
  console.error('All three global-footprint tables returned 0 rows — refusing to overwrite JSON.');
  process.exit(1);
}

const mirroredCompanies = [];
for (const row of companies) {
  const newLogoUrl = await mirrorFile(row.logo_image_url);
  const newHeroUrl = await mirrorFile(row.hero_image_url);
  let docs = row.documents;
  if (typeof docs === 'string') {
    try { docs = JSON.parse(docs); } catch { docs = []; }
  }
  if (!Array.isArray(docs)) docs = [];
  const mirroredDocs = [];
  for (const doc of docs) {
    if (!doc || typeof doc !== 'object') continue;
    const mirroredUrl = await mirrorFile(doc.url);
    mirroredDocs.push({
      label_en: doc.label_en || '',
      label_zh: doc.label_zh || '',
      url: mirroredUrl || '',
      uploaded_at: doc.uploaded_at || null
    });
  }
  let keyContacts = row.key_contacts;
  if (typeof keyContacts === 'string') {
    try { keyContacts = JSON.parse(keyContacts); } catch { keyContacts = []; }
  }
  if (!Array.isArray(keyContacts)) keyContacts = [];
  const normalizedKeyContacts = keyContacts.map((kc) => ({
    department_en: (kc && kc.department_en) || '',
    department_zh: (kc && kc.department_zh) || '',
    contact_name_en: (kc && kc.contact_name_en) || '',
    contact_name_zh: (kc && kc.contact_name_zh) || '',
    email: (kc && kc.email) || '',
    phone: (kc && kc.phone) || '',
    mobile: (kc && kc.mobile) || ''
  }));
  mirroredCompanies.push({
    ...row,
    logo_image_url: newLogoUrl,
    hero_image_url: newHeroUrl || '',
    documents: mirroredDocs,
    telephone: row.telephone || '',
    fax: row.fax || '',
    general_email: row.general_email || '',
    key_contacts: normalizedKeyContacts
  });
}

const out = {
  header: header || {
    kicker_en: 'Global Footprint', kicker_zh: '全球布局',
    headline_en: '', headline_zh: '',
    description_en: '', description_zh: ''
  },
  countries,
  companies: mirroredCompanies
};

await mkdir(dirname(OUTPUT_JSON), { recursive: true });
await writeFile(OUTPUT_JSON, JSON.stringify(out, null, 2) + '\n');

console.log(`Wrote global-footprint JSON -> ${OUTPUT_JSON}`);
console.log(`  header: ${header ? 'yes' : 'no'}, countries: ${countries.length}, companies: ${companies.length}`);
console.log(`  logos downloaded: ${downloaded}, cached: ${cached}, kept external: ${kept}, failed: ${failed}`);

if (failed > 0) process.exit(2);
