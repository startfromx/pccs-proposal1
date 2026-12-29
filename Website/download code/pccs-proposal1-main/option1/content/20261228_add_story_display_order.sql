-- pccs_group_story stores the bilingual milestone list in JSONB. The JSON
-- array index remains the canonical milestone sequence used by the public
-- renderer; this column records the row's display order for deterministic
-- ordering if story records are ever expanded beyond one row per language.
alter table public.pccs_group_story
  add column if not exists display_order integer;

update public.pccs_group_story
set display_order = ordered.display_order
from (
  select id, row_number() over (order by updated_at, id) - 1 as display_order
  from public.pccs_group_story
) as ordered
where public.pccs_group_story.id = ordered.id
  and public.pccs_group_story.display_order is null;

alter table public.pccs_group_story
  alter column display_order set default 0,
  alter column display_order set not null;

create index if not exists pccs_group_story_display_order_idx
  on public.pccs_group_story (display_order, language);
