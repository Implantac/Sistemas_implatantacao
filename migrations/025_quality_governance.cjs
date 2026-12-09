exports.shorthands = undefined;

exports.up = (pgm) => {
  pgm.sql(`
    CREATE TABLE IF NOT EXISTS quality_audits (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      title text NOT NULL,
      scope text,
      audit_type text NOT NULL DEFAULT 'internal'
        CHECK (audit_type IN ('internal', 'external', 'process', 'client', 'security')),
      status text NOT NULL DEFAULT 'planned'
        CHECK (status IN ('planned', 'in_progress', 'completed', 'cancelled')),
      scheduled_date date,
      completed_at timestamptz,
      auditor_id uuid REFERENCES users(id) ON DELETE SET NULL,
      score integer CHECK (score IS NULL OR score BETWEEN 0 AND 100),
      findings_summary text,
      metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
      created_by uuid REFERENCES users(id) ON DELETE SET NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS quality_nonconformities (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      audit_id uuid REFERENCES quality_audits(id) ON DELETE SET NULL,
      client_id uuid REFERENCES clients(id) ON DELETE SET NULL,
      project_id uuid REFERENCES projects(id) ON DELETE SET NULL,
      product_id uuid REFERENCES products(id) ON DELETE SET NULL,
      source_ticket_id uuid REFERENCES support_tickets(id) ON DELETE SET NULL,
      title text NOT NULL,
      description text,
      severity text NOT NULL DEFAULT 'medium'
        CHECK (severity IN ('low', 'medium', 'high', 'critical')),
      status text NOT NULL DEFAULT 'open'
        CHECK (status IN ('open', 'investigating', 'action_plan', 'verified', 'closed', 'cancelled')),
      category text NOT NULL DEFAULT 'process',
      detected_at timestamptz NOT NULL DEFAULT now(),
      root_cause text,
      containment_action text,
      responsible_id uuid REFERENCES users(id) ON DELETE SET NULL,
      due_date date,
      closed_at timestamptz,
      metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
      created_by uuid REFERENCES users(id) ON DELETE SET NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS quality_actions (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      nonconformity_id uuid REFERENCES quality_nonconformities(id) ON DELETE CASCADE,
      action_type text NOT NULL DEFAULT 'corrective'
        CHECK (action_type IN ('corrective', 'preventive', 'improvement')),
      title text NOT NULL,
      description text,
      status text NOT NULL DEFAULT 'open'
        CHECK (status IN ('open', 'in_progress', 'completed', 'verified', 'cancelled')),
      owner_id uuid REFERENCES users(id) ON DELETE SET NULL,
      due_date date,
      completed_at timestamptz,
      verified_at timestamptz,
      effectiveness_notes text,
      metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
      created_by uuid REFERENCES users(id) ON DELETE SET NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );

    CREATE INDEX IF NOT EXISTS idx_quality_audits_org_status
      ON quality_audits(organization_id, status, scheduled_date);
    CREATE INDEX IF NOT EXISTS idx_quality_nonconformities_org_status
      ON quality_nonconformities(organization_id, status, severity);
    CREATE INDEX IF NOT EXISTS idx_quality_nonconformities_due
      ON quality_nonconformities(organization_id, due_date);
    CREATE INDEX IF NOT EXISTS idx_quality_actions_org_status
      ON quality_actions(organization_id, status, due_date);
    CREATE INDEX IF NOT EXISTS idx_quality_actions_nc
      ON quality_actions(nonconformity_id);
  `);
};

exports.down = (pgm) => {
  pgm.sql(`
    DROP TABLE IF EXISTS quality_actions;
    DROP TABLE IF EXISTS quality_nonconformities;
    DROP TABLE IF EXISTS quality_audits;
  `);
};
