exports.shorthands = undefined;

exports.up = (pgm) => {
  pgm.sql(`
    ALTER TABLE documents
      ADD COLUMN IF NOT EXISTS project_phase_id uuid REFERENCES project_phases(id) ON DELETE SET NULL,
      ADD COLUMN IF NOT EXISTS approval_status text NOT NULL DEFAULT 'pending',
      ADD COLUMN IF NOT EXISTS approved_by uuid REFERENCES users(id) ON DELETE SET NULL,
      ADD COLUMN IF NOT EXISTS approved_at timestamptz,
      ADD COLUMN IF NOT EXISTS previous_document_id uuid REFERENCES documents(id) ON DELETE SET NULL,
      ADD COLUMN IF NOT EXISTS replaced_by_document_id uuid REFERENCES documents(id) ON DELETE SET NULL,
      ADD COLUMN IF NOT EXISTS version_number integer NOT NULL DEFAULT 1,
      ADD COLUMN IF NOT EXISTS client_approval_status text NOT NULL DEFAULT 'pending',
      ADD COLUMN IF NOT EXISTS client_approved_by uuid REFERENCES users(id) ON DELETE SET NULL,
      ADD COLUMN IF NOT EXISTS client_approved_at timestamptz,
      ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'documents_approval_status_check'
      ) THEN
        ALTER TABLE documents
          ADD CONSTRAINT documents_approval_status_check
          CHECK (approval_status IN ('pending', 'approved', 'rejected'));
      END IF;

      IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'documents_client_approval_status_check'
      ) THEN
        ALTER TABLE documents
          ADD CONSTRAINT documents_client_approval_status_check
          CHECK (client_approval_status IN ('pending', 'approved'));
      END IF;
    END $$;

    CREATE INDEX IF NOT EXISTS idx_documents_org_category
      ON documents(organization_id, category);
    CREATE INDEX IF NOT EXISTS idx_documents_project_category
      ON documents(project_id, category);
    CREATE INDEX IF NOT EXISTS idx_documents_project_phase
      ON documents(project_phase_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_documents_approval_status
      ON documents(organization_id, approval_status);
  `);
};

exports.down = (pgm) => {
  pgm.sql(`
    DROP INDEX IF EXISTS idx_documents_approval_status;
    DROP INDEX IF EXISTS idx_documents_project_phase;
    DROP INDEX IF EXISTS idx_documents_project_category;
    DROP INDEX IF EXISTS idx_documents_org_category;
  `);
};
