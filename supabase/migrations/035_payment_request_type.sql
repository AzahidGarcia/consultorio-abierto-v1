-- Migration 035: P3 — payment_request approval type
-- Terapeuta submits a payment_request approval; coordinator approves →
-- the payment row is created with the full computeShares split applied server-side.

ALTER TYPE approval_type ADD VALUE IF NOT EXISTS 'payment_request';
