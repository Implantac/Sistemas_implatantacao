/*
  # Add project phase collaboration tables

  - project_phase_comments: consultor/gestor comenta por fase
  - project_phase_history: trilha operacional por fase
*/

CREATE TABLE IF NOT EXISTS project_phase_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  project_phase_id uuid REFERENCES project_phases(id) ON DELETE CASCADE,
  author_id uuid REFERENCES users(id) ON DELETE SET NULL,
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE project_phase_comments ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_project_phase_comments_project ON project_phase_comments(project_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_project_phase_comments_phase ON project_phase_comments(project_phase_id, created_at DESC);

CREATE TABLE IF NOT EXISTS project_phase_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  project_phase_id uuid REFERENCES project_phases(id) ON DELETE CASCADE,
  user_id uuid REFERENCES users(id) ON DELETE SET NULL,
  action text NOT NULL,
  description text NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE project_phase_history ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_project_phase_history_project ON project_phase_history(project_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_project_phase_history_phase ON project_phase_history(project_phase_id, created_at DESC);

CREATE POLICY "Organization members can access project phase comments"
  ON project_phase_comments
  FOR SELECT
  TO authenticated
  USING (
    organization_id IN (
      SELECT organization_id FROM organization_memberships WHERE user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'admin_saas'
    )
  );

CREATE POLICY "Organization members can access project phase history"
  ON project_phase_history
  FOR SELECT
  TO authenticated
  USING (
    organization_id IN (
      SELECT organization_id FROM organization_memberships WHERE user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'admin_saas'
    )
  );
