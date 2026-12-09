-- Explicit assignments for consultants and developers; preserve existing
-- explicitly named project leads as the initial assignments, without inventing a team.
SET LOCAL lock_timeout = '5s';
LOCK TABLE projects, organization_memberships IN SHARE ROW EXCLUSIVE MODE;
ALTER TABLE projects ADD CONSTRAINT projects_org_id_id_unique UNIQUE (organization_id,id);
CREATE TABLE project_memberships (
  organization_id uuid NOT NULL,
  project_id uuid NOT NULL,
  user_id uuid NOT NULL,
  assigned_by uuid REFERENCES users(id) ON DELETE SET NULL,
  assigned_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (project_id,user_id),
  FOREIGN KEY (organization_id,project_id) REFERENCES projects(organization_id,id) ON DELETE CASCADE,
  FOREIGN KEY (organization_id,user_id) REFERENCES organization_memberships(organization_id,user_id) ON DELETE CASCADE
);
CREATE INDEX project_memberships_org_user_idx ON project_memberships(organization_id,user_id,project_id);
INSERT INTO project_memberships(organization_id,project_id,user_id)
SELECT p.organization_id,p.id,member.user_id
FROM projects p
CROSS JOIN LATERAL (SELECT p.manager_id AS user_id UNION SELECT p.consultant_responsible_id) member
JOIN organization_memberships om ON om.organization_id=p.organization_id AND om.user_id=member.user_id
JOIN users u ON u.id=member.user_id
WHERE om.role IN ('consultor','desenvolvimento') AND u.role <> 'client_director' AND u.is_active IS NOT FALSE
ON CONFLICT DO NOTHING;
