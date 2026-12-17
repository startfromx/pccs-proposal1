-- Adds per-subsidiary contact fields to pccs_global_footprint_companies.
-- Idempotent: safe to run multiple times. All new columns are nullable
-- (or default-empty), so existing rows are not affected. No RLS changes.
--
-- Run this one-time in the Supabase SQL editor BEFORE merging the
-- feat/subsidiary-admin-polish branch to main.

alter table public.pccs_global_footprint_companies
  add column if not exists telephone text;

alter table public.pccs_global_footprint_companies
  add column if not exists fax text;

alter table public.pccs_global_footprint_companies
  add column if not exists general_email text;

-- key_contacts: jsonb array of
--   { department_en, department_zh, contact_name_en, contact_name_zh, email, phone, mobile }
alter table public.pccs_global_footprint_companies
  add column if not exists key_contacts jsonb not null default '[]'::jsonb;
