import { createClient } from '@supabase/supabase-js';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

const SUPABASE_URL = 'https://dgorcusvenmgbfbglaff.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRnb3JjdXN2ZW5tZ2JmYmdsYWZmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTI5MjMwMDcsImV4cCI6MjEwODQ5OTAwN30.l_e18dy-QIit4geBWx1Be8u-WK_Ybik_-EnEQNezKq8';
const OUTPUT_PATH = 'Website/download code/pccs-proposal1-main/option1/content/home-faq.json';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const { data, error } = await supabase
  .from('pccs_faq')
  .select('language, question, answer, email, sort_order')
  .eq('published', true)
  .order('sort_order', { ascending: true });

if (error) {
  console.error('Supabase query failed:', error);
  process.exit(1);
}

if (!data || data.length === 0) {
  console.error('pccs_faq returned 0 published rows — refusing to overwrite JSON.');
  process.exit(1);
}

const grouped = { en: [], zh: [] };
for (const row of data) {
  const bucket = row.language === 'zh' ? 'zh' : 'en';
  const item = { question: row.question, answer: row.answer };
  if (row.email) item.email = row.email;
  grouped[bucket].push(item);
}

if (grouped.en.length === 0 && grouped.zh.length === 0) {
  console.error('Grouped output has no rows in either language — refusing to overwrite JSON.');
  process.exit(1);
}

await mkdir(dirname(OUTPUT_PATH), { recursive: true });
await writeFile(OUTPUT_PATH, JSON.stringify(grouped, null, 2) + '\n');

console.log(`Wrote ${data.length} FAQ rows -> ${OUTPUT_PATH}`);
console.log(`  en: ${grouped.en.length}, zh: ${grouped.zh.length}`);
