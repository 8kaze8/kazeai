-- ───────────────────────────────────────────────────────────────────────────
-- The Word Wall on the Roof (P-DEC-11): Alba's first shout grants a curio.
alter type public.loot_trigger add value if not exists 'shout';
