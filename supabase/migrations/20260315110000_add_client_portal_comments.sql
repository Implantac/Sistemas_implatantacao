/*
  # Add client portal comments

  - Dedicated client-facing conversation stream per project
  - Keeps portal communication isolated from internal phase comments
*/

CREATE TABLE IF NOT EXISTS client_portal_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  author_id uuid REFERENCES users(id) ON DELETE SET NULL,
  author_role text NOT NULL CHECK (author_role IN ('admin', 'gestor', 'consultor', 'cliente')),
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE client_portal_comments ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_client_portal_comments_project
  ON client_portal_comments(project_id, created_at DESC);

CREATE POLICY "Organization members can access client portal comments"
  ON client_portal_comments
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
