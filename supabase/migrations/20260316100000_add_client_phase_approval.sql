ALTER TABLE project_phases
  ADD COLUMN IF NOT EXISTS client_approval_status text NOT NULL DEFAULT 'pending'
    CHECK (client_approval_status IN ('pending', 'approved')),
  ADD COLUMN IF NOT EXISTS client_approved_by uuid REFERENCES users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS client_approved_at timestamptz;

CREATE INDEX IF NOT EXISTS idx_project_phases_client_approval
  ON project_phases(project_id, client_approval_status, phase_order);
