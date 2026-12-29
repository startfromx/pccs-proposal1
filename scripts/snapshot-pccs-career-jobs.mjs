import { createClient } from '@supabase/supabase-js';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

const SUPABASE_URL = 'https://dgorcusvenmgbfbglaff.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRnb3JjdXN2ZW5tZ2JmYmdsYWZmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTI5MjMwMDcsImV4cCI6MjEwODQ5OTAwN30.l_e18dy-QIit4geBWx1Be8u-WK_Ybik_-EnEQNezKq8';
const OUTPUT_PATH = 'Website/download code/pccs-proposal1-main/option1/content/career-jobs.json';

const COLUMNS = [
  'id',
  'sort_order',
  'posted_date',
  'status',
  'title_en', 'title_zh',
  'location_en', 'location_zh',
  'team_en', 'team_zh',
  'employment_en', 'employment_zh',
  'summary_en', 'summary_zh',
  'description_en', 'description_zh',
  'responsibilities_en', 'responsibilities_zh',
  'minimum_qualifications_en', 'minimum_qualifications_zh',
  'preferred_qualifications_en', 'preferred_qualifications_zh',
  'other_details_en', 'other_details_zh',
  'application_email'
].join(', ');

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const { data, error } = await supabase
  .from('pccs_career_jobs')
  .select(COLUMNS)
  .eq('status', 'published')
  .order('sort_order', { ascending: true })
  .order('posted_date', { ascending: false });

if (error) {
  console.error('Supabase query failed:', error);
  process.exit(1);
}

if (!Array.isArray(data)) {
  console.error('pccs_career_jobs returned malformed data — expected an array.');
  process.exit(1);
}

if (data.some((row) => (
  !row
  || typeof row !== 'object'
  || Array.isArray(row)
  || !row.id
  || row.status !== 'published'
  || (!row.title_en && !row.title_zh)
))) {
  console.error('pccs_career_jobs returned malformed row data.');
  process.exit(1);
}

if (data.length === 0) {
  console.log('Warning: pccs_career_jobs returned 0 published rows — writing an empty JSON array.');
}

await mkdir(dirname(OUTPUT_PATH), { recursive: true });
await writeFile(OUTPUT_PATH, JSON.stringify(data, null, 2) + '\n');

console.log(`Wrote ${data.length} career job rows -> ${OUTPUT_PATH}`);
