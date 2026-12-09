-- Migration: Add company_id to training_progress
-- Created: 2026-03-10

ALTER TABLE training_progress
  ADD COLUMN IF NOT EXISTS company_id uuid REFERENCES companies(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_training_progress_company_id
  ON training_progress(company_id);
