exports.shorthands = undefined;

exports.up = (pgm) => {
  pgm.sql(`
    CREATE TABLE IF NOT EXISTS operational_automation_queue (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      automation_type text NOT NULL DEFAULT 'action_plan'
        CHECK (automation_type IN ('support_kb_article', 'release_notes', 'daily_report', 'action_plan', 'churn_alert', 'upsell_opportunity', 'training_update')),
      source_entity_type text,
      source_entity_id uuid,
      title text NOT NULL,
      recommendation text NOT NULL,
      status text NOT NULL DEFAULT 'suggested'
        CHECK (status IN ('suggested', 'queued', 'running', 'done', 'dismissed')),
      priority text NOT NULL DEFAULT 'medium'
        CHECK (priority IN ('low', 'medium', 'high', 'critical')),
      owner_role text,
      due_at timestamptz,
      generated_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
      created_by uuid REFERENCES users(id) ON DELETE SET NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );

    CREATE INDEX IF NOT EXISTS idx_operational_automation_queue_org_status
      ON operational_automation_queue(organization_id, status, priority, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_operational_automation_queue_source
      ON operational_automation_queue(source_entity_type, source_entity_id);
  `);
};

exports.down = (pgm) => {
  pgm.sql(`
    DROP TABLE IF EXISTS operational_automation_queue;
  `);
};
