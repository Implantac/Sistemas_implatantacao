ALTER TABLE time_logs
  ADD COLUMN IF NOT EXISTS project_phase_id uuid REFERENCES project_phases(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS approval_status text NOT NULL DEFAULT 'pending'
    CHECK (approval_status IN ('pending', 'approved', 'rejected')),
  ADD COLUMN IF NOT EXISTS approved_by uuid REFERENCES users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS approved_at timestamptz;

CREATE INDEX IF NOT EXISTS idx_time_logs_project_phase
  ON time_logs(project_phase_id, work_date DESC);

CREATE INDEX IF NOT EXISTS idx_time_logs_approval_status
  ON time_logs(organization_id, approval_status, work_date DESC);
