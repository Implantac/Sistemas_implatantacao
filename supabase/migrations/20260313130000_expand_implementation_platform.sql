/*
  # Expand platform into multi-tenant implementation management SaaS

  ## Goals
  - Separate platform tenant (`organizations`) from end clients (`clients`)
  - Preserve compatibility with existing `companies/projects/tasks` tables
  - Add implementation methodology, templates, operational scheduling, documents,
    time tracking, checklist, customer portal and SaaS membership structures
*/

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  legal_name text,
  cnpj text,
  email text,
  phone text,
  website text,
  plan text NOT NULL DEFAULT 'starter',
  status text NOT NULL DEFAULT 'active',
  settings jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT organizations_status_check CHECK (status IN ('active', 'trial', 'suspended', 'cancelled')),
  CONSTRAINT organizations_plan_check CHECK (plan IN ('starter', 'growth', 'enterprise', 'internal'))
);

ALTER TABLE organizations ENABLE ROW LEVEL SECURITY;

INSERT INTO organizations (id, name, slug, legal_name, cnpj, email, phone)
SELECT
  c.id,
  c.fantasy_name,
  lower(
    regexp_replace(
      COALESCE(NULLIF(c.fantasy_name, ''), c.name),
      '[^a-zA-Z0-9]+',
      '-',
      'g'
    )
  ) || '-' || substr(replace(c.id::text, '-', ''), 1, 8),
  c.name,
  c.cnpj,
  c.email,
  c.phone
FROM companies c
WHERE NOT EXISTS (
  SELECT 1 FROM organizations o WHERE o.id = c.id
);

ALTER TABLE companies
  ADD COLUMN IF NOT EXISTS organization_id uuid REFERENCES organizations(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS segment text,
  ADD COLUMN IF NOT EXISTS implanted_system text,
  ADD COLUMN IF NOT EXISTS responsible_name text,
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'active';

UPDATE companies
SET organization_id = id
WHERE organization_id IS NULL;

CREATE INDEX IF NOT EXISTS idx_companies_organization_id ON companies(organization_id);

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS organization_id uuid REFERENCES organizations(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS access_scope text NOT NULL DEFAULT 'internal';

UPDATE users
SET organization_id = company_id
WHERE organization_id IS NULL
  AND company_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_users_organization_id ON users(organization_id);

ALTER TABLE projects
  ADD COLUMN IF NOT EXISTS organization_id uuid REFERENCES organizations(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS client_id uuid REFERENCES companies(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS system_name text,
  ADD COLUMN IF NOT EXISTS forecast_date date,
  ADD COLUMN IF NOT EXISTS consultant_responsible_id uuid REFERENCES users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS methodology_id uuid,
  ADD COLUMN IF NOT EXISTS template_id uuid;

UPDATE projects
SET
  organization_id = company_id,
  client_id = company_id,
  system_name = COALESCE(system_name, name),
  forecast_date = COALESCE(forecast_date, end_date)
WHERE organization_id IS NULL;

CREATE INDEX IF NOT EXISTS idx_projects_organization_id ON projects(organization_id);
CREATE INDEX IF NOT EXISTS idx_projects_client_id ON projects(client_id);

ALTER TABLE tasks
  ADD COLUMN IF NOT EXISTS organization_id uuid REFERENCES organizations(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS client_id uuid REFERENCES companies(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS responsible_user_id uuid REFERENCES users(id) ON DELETE SET NULL;

UPDATE tasks t
SET
  organization_id = p.organization_id,
  client_id = p.client_id,
  responsible_user_id = COALESCE(t.assignee_id, t.reporter_id)
FROM projects p
WHERE p.id = t.project_id
  AND t.organization_id IS NULL;

CREATE INDEX IF NOT EXISTS idx_tasks_organization_id ON tasks(organization_id);
CREATE INDEX IF NOT EXISTS idx_tasks_client_id ON tasks(client_id);

ALTER TABLE visits
  ADD COLUMN IF NOT EXISTS organization_id uuid REFERENCES organizations(id) ON DELETE CASCADE;

UPDATE visits v
SET organization_id = COALESCE(p.organization_id, v.company_id)
FROM projects p
WHERE p.id = v.project_id
  AND v.organization_id IS NULL;

ALTER TABLE risks
  ADD COLUMN IF NOT EXISTS organization_id uuid REFERENCES organizations(id) ON DELETE CASCADE;

UPDATE risks
SET organization_id = company_id
WHERE organization_id IS NULL;

ALTER TABLE messages
  ADD COLUMN IF NOT EXISTS organization_id uuid REFERENCES organizations(id) ON DELETE CASCADE;

UPDATE messages
SET organization_id = company_id
WHERE organization_id IS NULL;

ALTER TABLE notifications
  ADD COLUMN IF NOT EXISTS organization_id uuid REFERENCES organizations(id) ON DELETE CASCADE;

UPDATE notifications
SET organization_id = company_id
WHERE organization_id IS NULL;

ALTER TABLE feedbacks
  ADD COLUMN IF NOT EXISTS organization_id uuid REFERENCES organizations(id) ON DELETE CASCADE;

UPDATE feedbacks
SET organization_id = company_id
WHERE organization_id IS NULL;

ALTER TABLE training_modules
  ADD COLUMN IF NOT EXISTS organization_id uuid REFERENCES organizations(id) ON DELETE CASCADE;

UPDATE training_modules
SET organization_id = company_id
WHERE organization_id IS NULL;

ALTER TABLE training_progress
  ADD COLUMN IF NOT EXISTS organization_id uuid REFERENCES organizations(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS company_id uuid REFERENCES companies(id) ON DELETE CASCADE;

UPDATE training_progress tp
SET organization_id = tm.organization_id
FROM training_modules tm
WHERE tm.id = tp.module_id
  AND tp.organization_id IS NULL;

ALTER TABLE audit_logs
  ADD COLUMN IF NOT EXISTS organization_id uuid REFERENCES organizations(id) ON DELETE CASCADE;

UPDATE audit_logs
SET organization_id = company_id
WHERE organization_id IS NULL;

ALTER TABLE integrations
  ADD COLUMN IF NOT EXISTS organization_id uuid REFERENCES organizations(id) ON DELETE CASCADE;

UPDATE integrations
SET organization_id = company_id
WHERE organization_id IS NULL;

CREATE TABLE IF NOT EXISTS organization_memberships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role text NOT NULL,
  is_primary boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, user_id)
);

ALTER TABLE organization_memberships ENABLE ROW LEVEL SECURITY;

INSERT INTO organization_memberships (organization_id, user_id, role, is_primary)
SELECT
  u.organization_id,
  u.id,
  CASE
    WHEN u.role = 'admin_saas' THEN 'admin'
    WHEN u.role = 'project_manager' THEN 'gestor'
    WHEN u.role = 'client_director' THEN 'cliente'
    ELSE 'consultor'
  END,
  true
FROM users u
WHERE u.organization_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1
    FROM organization_memberships om
    WHERE om.organization_id = u.organization_id
      AND om.user_id = u.id
  );

CREATE INDEX IF NOT EXISTS idx_organization_memberships_org ON organization_memberships(organization_id);
CREATE INDEX IF NOT EXISTS idx_organization_memberships_user ON organization_memberships(user_id);

CREATE TABLE IF NOT EXISTS clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  legacy_company_id uuid UNIQUE REFERENCES companies(id) ON DELETE SET NULL,
  company text NOT NULL,
  cnpj text,
  segment text,
  implanted_system text,
  responsible_name text,
  phone text,
  email text,
  status text NOT NULL DEFAULT 'active',
  metadata jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT clients_status_check CHECK (status IN ('lead', 'active', 'on_hold', 'inactive'))
);

ALTER TABLE clients ENABLE ROW LEVEL SECURITY;

INSERT INTO clients (
  organization_id,
  legacy_company_id,
  company,
  cnpj,
  segment,
  implanted_system,
  responsible_name,
  phone,
  email,
  status
)
SELECT
  c.organization_id,
  c.id,
  c.name,
  c.cnpj,
  c.segment,
  c.implanted_system,
  c.responsible_name,
  c.phone,
  c.email,
  CASE WHEN c.status IN ('lead', 'active', 'on_hold', 'inactive') THEN c.status ELSE 'active' END
FROM companies c
WHERE c.organization_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM clients cl WHERE cl.legacy_company_id = c.id
  );

CREATE INDEX IF NOT EXISTS idx_clients_organization_id ON clients(organization_id);
CREATE INDEX IF NOT EXISTS idx_clients_status ON clients(status);

CREATE TABLE IF NOT EXISTS implementation_methodologies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  is_default boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE implementation_methodologies ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS methodology_phases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  methodology_id uuid NOT NULL REFERENCES implementation_methodologies(id) ON DELETE CASCADE,
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  phase_order integer NOT NULL,
  guide_steps jsonb NOT NULL DEFAULT '[]',
  checklist_template jsonb NOT NULL DEFAULT '[]',
  training_template jsonb NOT NULL DEFAULT '[]',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (methodology_id, phase_order)
);

ALTER TABLE methodology_phases ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_methodology_phases_methodology ON methodology_phases(methodology_id);

CREATE TABLE IF NOT EXISTS implementation_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  methodology_id uuid REFERENCES implementation_methodologies(id) ON DELETE SET NULL,
  name text NOT NULL,
  category text NOT NULL,
  description text,
  system_name text,
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE implementation_templates ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS template_phase_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  template_id uuid NOT NULL REFERENCES implementation_templates(id) ON DELETE CASCADE,
  methodology_phase_id uuid REFERENCES methodology_phases(id) ON DELETE SET NULL,
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  phase_name text NOT NULL,
  title text NOT NULL,
  description text,
  priority text NOT NULL DEFAULT 'medium',
  training_payload jsonb NOT NULL DEFAULT '{}',
  checklist_payload jsonb NOT NULL DEFAULT '[]',
  estimated_hours numeric NOT NULL DEFAULT 0,
  sequence integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT template_phase_tasks_priority_check CHECK (priority IN ('low', 'medium', 'high', 'critical'))
);

ALTER TABLE template_phase_tasks ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_template_phase_tasks_template ON template_phase_tasks(template_id);

CREATE TABLE IF NOT EXISTS project_phases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  methodology_phase_id uuid REFERENCES methodology_phases(id) ON DELETE SET NULL,
  name text NOT NULL,
  description text,
  phase_order integer NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  progress_percentual integer NOT NULL DEFAULT 0,
  start_date date,
  target_date date,
  completed_at timestamptz,
  guide_steps jsonb NOT NULL DEFAULT '[]',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT project_phases_status_check CHECK (status IN ('pending', 'in_progress', 'completed', 'blocked')),
  CONSTRAINT project_phases_progress_check CHECK (progress_percentual >= 0 AND progress_percentual <= 100),
  UNIQUE (project_id, phase_order)
);

ALTER TABLE project_phases ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_project_phases_project ON project_phases(project_id);

CREATE TABLE IF NOT EXISTS project_checklists (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  project_id uuid NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  project_phase_id uuid REFERENCES project_phases(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  is_required boolean NOT NULL DEFAULT true,
  is_completed boolean NOT NULL DEFAULT false,
  completed_at timestamptz,
  completed_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE project_checklists ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_project_checklists_project ON project_checklists(project_id);

CREATE TABLE IF NOT EXISTS appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  client_id uuid REFERENCES clients(id) ON DELETE CASCADE,
  project_id uuid REFERENCES projects(id) ON DELETE CASCADE,
  consultant_id uuid REFERENCES users(id) ON DELETE SET NULL,
  type text NOT NULL,
  appointment_date date NOT NULL,
  appointment_time time NOT NULL,
  duration_minutes integer NOT NULL DEFAULT 60,
  observations text,
  status text NOT NULL DEFAULT 'scheduled',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT appointments_type_check CHECK (type IN ('visita', 'treinamento', 'reuniao', 'suporte')),
  CONSTRAINT appointments_status_check CHECK (status IN ('scheduled', 'confirmed', 'completed', 'cancelled'))
);

ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_appointments_org_date ON appointments(organization_id, appointment_date);

CREATE TABLE IF NOT EXISTS trainings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  client_id uuid REFERENCES clients(id) ON DELETE CASCADE,
  project_id uuid REFERENCES projects(id) ON DELETE CASCADE,
  consultant_id uuid REFERENCES users(id) ON DELETE SET NULL,
  module_name text NOT NULL,
  training_date date NOT NULL,
  duration_hours numeric NOT NULL DEFAULT 1,
  participants jsonb NOT NULL DEFAULT '[]',
  material_url text,
  recording_url text,
  status text NOT NULL DEFAULT 'scheduled',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT trainings_status_check CHECK (status IN ('scheduled', 'completed', 'cancelled'))
);

ALTER TABLE trainings ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  client_id uuid REFERENCES clients(id) ON DELETE CASCADE,
  project_id uuid REFERENCES projects(id) ON DELETE CASCADE,
  uploaded_by uuid REFERENCES users(id) ON DELETE SET NULL,
  title text NOT NULL,
  category text NOT NULL,
  file_name text NOT NULL,
  file_url text NOT NULL,
  mime_type text,
  file_size bigint,
  is_client_visible boolean NOT NULL DEFAULT false,
  metadata jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE documents ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS time_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  client_id uuid REFERENCES clients(id) ON DELETE CASCADE,
  project_id uuid REFERENCES projects(id) ON DELETE CASCADE,
  consultant_id uuid REFERENCES users(id) ON DELETE SET NULL,
  task_id uuid REFERENCES tasks(id) ON DELETE SET NULL,
  activity_type text NOT NULL,
  work_date date NOT NULL,
  hours numeric NOT NULL,
  description text,
  billable boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT time_logs_activity_type_check CHECK (activity_type IN ('implantacao', 'treinamento', 'suporte', 'customizacao'))
);

ALTER TABLE time_logs ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS idx_time_logs_org_date ON time_logs(organization_id, work_date);
CREATE INDEX IF NOT EXISTS idx_time_logs_project ON time_logs(project_id);

CREATE TABLE IF NOT EXISTS client_portal_access (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  client_id uuid NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  can_view_documents boolean NOT NULL DEFAULT true,
  can_view_tasks boolean NOT NULL DEFAULT true,
  can_view_trainings boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (client_id, user_id)
);

ALTER TABLE client_portal_access ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Organizations can view own organizations"
  ON organizations
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM organization_memberships om
      WHERE om.organization_id = organizations.id
        AND om.user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM users u WHERE u.id = auth.uid() AND u.role = 'admin_saas'
    )
  );

CREATE POLICY "Organization members can access own clients"
  ON clients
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

CREATE POLICY "Organization members can access own methodologies"
  ON implementation_methodologies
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

CREATE POLICY "Organization members can access own templates"
  ON implementation_templates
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

CREATE POLICY "Organization members can access appointments"
  ON appointments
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

CREATE POLICY "Organization members can access trainings"
  ON trainings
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

CREATE POLICY "Organization members can access documents"
  ON documents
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

CREATE POLICY "Organization members can access time logs"
  ON time_logs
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
