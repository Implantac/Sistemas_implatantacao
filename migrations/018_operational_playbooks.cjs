exports.shorthands = undefined;

exports.up = (pgm) => {
  pgm.sql(`
    CREATE TABLE IF NOT EXISTS operational_playbooks (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      name text NOT NULL,
      sector text NOT NULL DEFAULT 'operations'
        CHECK (sector IN ('support', 'implementation', 'customer_success', 'product', 'noc', 'pmo', 'operations')),
      trigger_type text NOT NULL,
      description text,
      conditions jsonb NOT NULL DEFAULT '{}'::jsonb,
      actions jsonb NOT NULL DEFAULT '[]'::jsonb,
      is_active boolean NOT NULL DEFAULT true,
      estimated_minutes_saved integer NOT NULL DEFAULT 0,
      success_rate numeric(5,2) NOT NULL DEFAULT 100,
      last_run_at timestamptz,
      created_by uuid REFERENCES users(id) ON DELETE SET NULL,
      metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE (organization_id, trigger_type)
    );

    CREATE TABLE IF NOT EXISTS operational_playbook_runs (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      playbook_id uuid NOT NULL REFERENCES operational_playbooks(id) ON DELETE CASCADE,
      status text NOT NULL DEFAULT 'completed'
        CHECK (status IN ('queued', 'running', 'completed', 'failed')),
      trigger_context jsonb NOT NULL DEFAULT '{}'::jsonb,
      actions_executed jsonb NOT NULL DEFAULT '[]'::jsonb,
      result_summary text,
      created_by uuid REFERENCES users(id) ON DELETE SET NULL,
      started_at timestamptz NOT NULL DEFAULT now(),
      completed_at timestamptz,
      created_at timestamptz NOT NULL DEFAULT now()
    );

    CREATE INDEX IF NOT EXISTS idx_operational_playbooks_org_sector
      ON operational_playbooks(organization_id, sector);
    CREATE INDEX IF NOT EXISTS idx_operational_playbooks_active
      ON operational_playbooks(organization_id, is_active);
    CREATE INDEX IF NOT EXISTS idx_operational_playbook_runs_org_date
      ON operational_playbook_runs(organization_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_operational_playbook_runs_playbook
      ON operational_playbook_runs(playbook_id, created_at DESC);
  `);
};

exports.down = (pgm) => {
  pgm.sql(`
    DROP TABLE IF EXISTS operational_playbook_runs;
    DROP TABLE IF EXISTS operational_playbooks;
  `);
};
