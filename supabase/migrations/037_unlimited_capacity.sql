-- Migration 037: unlimited_capacity flag on rooms
-- Rooms marked unlimited_capacity=true have no physical scarcity:
-- two sessions from different therapists can overlap without conflict.
-- The scarce resource there is the therapist, not the space.
-- Virtual rooms are the canonical example.

ALTER TABLE rooms
  ADD COLUMN IF NOT EXISTS unlimited_capacity BOOLEAN NOT NULL DEFAULT false;

-- Back-fill: mark any room whose name contains "virtual" (case-insensitive)
UPDATE rooms
  SET unlimited_capacity = true
  WHERE LOWER(name) LIKE '%virtual%';

-- Rollback:
-- ALTER TABLE rooms DROP COLUMN unlimited_capacity;
