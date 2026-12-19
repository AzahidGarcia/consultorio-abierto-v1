-- Migration 036: Bloque 3 — color_hex per therapist for calendar display
-- Fixed palette: 12 distinct colours with sufficient contrast on dark bg.
-- Assignment is deterministic via display_id order, never random.

ALTER TABLE therapists
  ADD COLUMN IF NOT EXISTS color_hex text NOT NULL DEFAULT '#64B5F6';

-- Back-fill: assign one of 12 palette colours in display_id order.
-- Each therapist keeps their colour permanently; new ones fall back to the default
-- until coordinación assigns one explicitly via the admin therapist edit form.
UPDATE therapists t
SET color_hex = palette.color
FROM (
  SELECT
    id,
    CASE ((ROW_NUMBER() OVER (ORDER BY display_id) - 1) % 12)
      WHEN  0 THEN '#64B5F6'  -- blue
      WHEN  1 THEN '#81C784'  -- green
      WHEN  2 THEN '#FFB74D'  -- orange
      WHEN  3 THEN '#F06292'  -- pink
      WHEN  4 THEN '#A78BFA'  -- violet
      WHEN  5 THEN '#4DD0E1'  -- cyan
      WHEN  6 THEN '#FF8A65'  -- deep-orange
      WHEN  7 THEN '#AED581'  -- light-green
      WHEN  8 THEN '#FFD54F'  -- amber
      WHEN  9 THEN '#E57373'  -- red
      WHEN 10 THEN '#26C6DA'  -- teal
      WHEN 11 THEN '#BA68C8'  -- purple
    END AS color
  FROM therapists
) palette
WHERE t.id = palette.id;
