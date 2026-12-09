CREATE TABLE IF NOT EXISTS micro_automation_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  automation_type VARCHAR(50) NOT NULL CHECK (automation_type IN ('task_chain', 'sla_pause', 'client_followup')),
  trigger_event VARCHAR(100) NOT NULL,
  source_id UUID NOT NULL,
  action_taken TEXT NOT NULL,
  result_status VARCHAR(20) NOT NULL CHECK (result_status IN ('success', 'skipped', 'failed')),
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_micro_automation_logs_org ON micro_automation_logs(organization_id);
CREATE INDEX IF NOT EXISTS idx_micro_automation_logs_created ON micro_automation_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_micro_automation_logs_type ON micro_automation_logs(automation_type);

