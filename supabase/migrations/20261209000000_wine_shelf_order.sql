-- Run after 20261009000000_buyer_conversations.sql in Supabase SQL Editor.
-- Safe to rerun. Adds the order of wines within a fridge level, used by the
-- drag-and-drop view in Manage wine fridges. Existing wines keep a null position
-- and are listed alphabetically after any positioned wines on the same level.
begin;

alter table public.wines add column if not exists shelf_position integer
  check (shelf_position is null or shelf_position between 0 and 100000);

create index if not exists wines_shelf_order_idx
  on public.wines (cellar_id, location, shelf_position);

commit;
