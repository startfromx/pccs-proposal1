-- Adds per-subsidiary hero image + documents columns to
-- pccs_global_footprint_companies. Idempotent: safe to run multiple times.
--
-- Run this one-time in the Supabase SQL editor BEFORE merging the
-- feat/subsidiary-media-admin branch to main. RLS stays as-is (same table).

alter table public.pccs_global_footprint_companies
  add column if not exists hero_image_url text not null default '';

alter table public.pccs_global_footprint_companies
  add column if not exists documents jsonb not null default '[]'::jsonb;
