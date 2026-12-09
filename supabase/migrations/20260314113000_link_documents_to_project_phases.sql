ALTER TABLE documents
  ADD COLUMN IF NOT EXISTS project_phase_id uuid REFERENCES project_phases(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_documents_project_phase
  ON documents(project_phase_id, created_at DESC);
