-- Before publishing, paste this migration into the Supabase SQL editor and run it.
-- Do not run this file from the website repository.
alter table public.pccs_group_leaders add column if not exists name_zh text;
