-- Migration 012: Adiciona organization_id em todas as tabelas para enforcement multi-tenant
-- Executar com: npm run pg:migrate

BEGIN;

-- Companies
ALTER TABLE companies ADD COLUMN IF NOT EXISTS organization_id UUID;
UPDATE companies SET organization_id = COALESCE(
  (SELECT organization_id FROM users WHERE users.company_id = companies.id LIMIT 1),
  '00000000-0000-0000-0000-000000000001'
) WHERE organization_id IS NULL;
ALTER TABLE companies ALTER COLUMN organization_id SET NOT NULL;
CREATE INDEX IF NOT EXISTS idx_companies_organization_id ON companies(organization_id);

-- Tasks
ALTER TABLE tasks ADD COLUMN IF NOT EXISTS organization_id UUID;
UPDATE tasks SET organization_id = COALESCE(
  (SELECT organization_id FROM projects WHERE projects.id = tasks.project_id),
  '00000000-0000-0000-0000-000000000001'
) WHERE organization_id IS NULL;
ALTER TABLE tasks ALTER COLUMN organization_id SET NOT NULL;
CREATE INDEX IF NOT EXISTS idx_tasks_organization_id ON tasks(organization_id);

-- Risks
ALTER TABLE risks ADD COLUMN IF NOT EXISTS organization_id UUID;
UPDATE risks SET organization_id = COALESCE(
  (SELECT organization_id FROM projects WHERE projects.id = risks.project_id),
  '00000000-0000-0000-0000-000000000001'
) WHERE organization_id IS NULL;
ALTER TABLE risks ALTER COLUMN organization_id SET NOT NULL;
CREATE INDEX IF NOT EXISTS idx_risks_organization_id ON risks(organization_id);

-- Messages
ALTER TABLE messages ADD COLUMN IF NOT EXISTS organization_id UUID;
UPDATE messages SET organization_id = COALESCE(
  (SELECT organization_id FROM companies WHERE companies.id = messages.company_id),
  '00000000-0000-0000-0000-000000000001'
) WHERE organization_id IS NULL;
ALTER TABLE messages ALTER COLUMN organization_id SET NOT NULL;
CREATE INDEX IF NOT EXISTS idx_messages_organization_id ON messages(organization_id);

-- Notifications
ALTER TABLE notifications ADD COLUMN IF NOT EXISTS organization_id UUID;
UPDATE notifications SET organization_id = COALESCE(
  (SELECT organization_id FROM companies WHERE companies.id = notifications.company_id),
  '00000000-0000-0000-0000-000000000001'
) WHERE organization_id IS NULL;
ALTER TABLE notifications ALTER COLUMN organization_id SET NOT NULL;
CREATE INDEX IF NOT EXISTS idx_notifications_organization_id ON notifications(organization_id);

-- Training modules
ALTER TABLE training_modules ADD COLUMN IF NOT EXISTS organization_id UUID;
UPDATE training_modules SET organization_id = COALESCE(
  (SELECT organization_id FROM companies WHERE companies.id = training_modules.company_id),
  '00000000-0000-0000-0000-000000000001'
) WHERE organization_id IS NULL;
ALTER TABLE training_modules ALTER COLUMN organization_id SET NOT NULL;
CREATE INDEX IF NOT EXISTS idx_training_modules_organization_id ON training_modules(organization_id);

-- Training progress
ALTER TABLE training_progress ADD COLUMN IF NOT EXISTS organization_id UUID;
UPDATE training_progress SET organization_id = COALESCE(
  (SELECT organization_id FROM training_modules WHERE training_modules.id = training_progress.module_id),
  '00000000-0000-0000-0000-000000000001'
) WHERE organization_id IS NULL;
ALTER TABLE training_progress ALTER COLUMN organization_id SET NOT NULL;
CREATE INDEX IF NOT EXISTS idx_training_progress_organization_id ON training_progress(organization_id);

-- Audit logs
ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS organization_id UUID;
UPDATE audit_logs SET organization_id = COALESCE(
  (SELECT organization_id FROM companies WHERE companies.id = audit_logs.company_id),
  '00000000-0000-0000-0000-000000000001'
) WHERE organization_id IS NULL;
ALTER TABLE audit_logs ALTER COLUMN organization_id SET NOT NULL;
CREATE INDEX IF NOT EXISTS idx_audit_logs_organization_id ON audit_logs(organization_id);

-- Feedbacks
ALTER TABLE feedbacks ADD COLUMN IF NOT EXISTS organization_id UUID;
UPDATE feedbacks SET organization_id = COALESCE(
  (SELECT organization_id FROM companies WHERE companies.id = feedbacks.company_id),
  '00000000-0000-0000-0000-000000000001'
) WHERE organization_id IS NULL;
ALTER TABLE feedbacks ALTER COLUMN organization_id SET NOT NULL;
CREATE INDEX IF NOT EXISTS idx_feedbacks_organization_id ON feedbacks(organization_id);

-- Integrations
ALTER TABLE integrations ADD COLUMN IF NOT EXISTS organization_id UUID;
UPDATE integrations SET organization_id = COALESCE(
  (SELECT organization_id FROM companies WHERE companies.id = integrations.company_id),
  '00000000-0000-0000-0000-000000000001'
) WHERE organization_id IS NULL;
ALTER TABLE integrations ALTER COLUMN organization_id SET NOT NULL;
CREATE INDEX IF NOT EXISTS idx_integrations_organization_id ON integrations(organization_id);

-- Visits
ALTER TABLE visits ADD COLUMN IF NOT EXISTS organization_id UUID;
UPDATE visits SET organization_id = COALESCE(
  (SELECT organization_id FROM companies WHERE companies.id = visits.company_id),
  '00000000-0000-0000-0000-000000000001'
) WHERE organization_id IS NULL;
ALTER TABLE visits ALTER COLUMN organization_id SET NOT NULL;
CREATE INDEX IF NOT EXISTS idx_visits_organization_id ON visits(organization_id);

-- Automation rules
ALTER TABLE automation_rules ADD COLUMN IF NOT EXISTS organization_id UUID;
UPDATE automation_rules SET organization_id = COALESCE(
  company_id,
  '00000000-0000-0000-0000-000000000001'
) WHERE organization_id IS NULL;
ALTER TABLE automation_rules ALTER COLUMN organization_id SET NOT NULL;
CREATE INDEX IF NOT EXISTS idx_automation_rules_organization_id ON automation_rules(organization_id);

COMMIT;

