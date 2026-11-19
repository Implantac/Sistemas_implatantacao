ALTER TABLE documents
  ADD COLUMN IF NOT EXISTS version_number integer NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS approval_status text NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS approved_by uuid REFERENCES users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS approved_at timestamptz,
  ADD COLUMN IF NOT EXISTS previous_document_id uuid REFERENCES documents(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS replaced_by_document_id uuid REFERENCES documents(id) ON DELETE SET NULL;

UPDATE documents
SET approval_status = COALESCE(approval_status, 'pending')
WHERE approval_status IS NULL;

CREATE INDEX IF NOT EXISTS idx_documents_version_chain ON documents(previous_document_id);
CREATE INDEX IF NOT EXISTS idx_documents_org_status ON documents(organization_id, approval_status);
