-- 015_approval_type_extensions.sql
-- Add patient_edit and private_session_request to approval_type enum

ALTER TYPE approval_type ADD VALUE IF NOT EXISTS 'patient_edit';
ALTER TYPE approval_type ADD VALUE IF NOT EXISTS 'private_session_request';
