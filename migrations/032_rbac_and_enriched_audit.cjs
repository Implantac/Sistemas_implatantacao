exports.shorthands = undefined;

exports.up = (pgm) => {
  pgm.sql(`
    ALTER TABLE audit_logs
      ADD COLUMN IF NOT EXISTS previous_value jsonb,
      ADD COLUMN IF NOT EXISTS new_value jsonb,
      ADD COLUMN IF NOT EXISTS severity text NOT NULL DEFAULT 'info'
        CHECK (severity IN ('info', 'warning', 'critical')),
      ADD COLUMN IF NOT EXISTS source text NOT NULL DEFAULT 'app';

    CREATE INDEX IF NOT EXISTS idx_audit_logs_resource
      ON audit_logs(organization_id, resource, resource_id);
    CREATE INDEX IF NOT EXISTS idx_audit_logs_severity
      ON audit_logs(organization_id, severity, timestamp DESC);

    CREATE TABLE IF NOT EXISTS operational_permission_policies (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid REFERENCES organizations(id) ON DELETE CASCADE,
      area text NOT NULL,
      action text NOT NULL,
      role text NOT NULL,
      can_execute boolean NOT NULL DEFAULT true,
      can_view_financial boolean NOT NULL DEFAULT false,
      metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE (organization_id, area, action, role)
    );

    CREATE INDEX IF NOT EXISTS idx_operational_permission_policies_lookup
      ON operational_permission_policies(organization_id, area, action, role);

    INSERT INTO operational_permission_policies (organization_id, area, action, role, can_execute, can_view_financial)
    VALUES
      (NULL, 'financial', 'view', 'admin', true, true),
      (NULL, 'financial', 'view', 'gestor', true, true),
      (NULL, 'financial', 'view', 'consultor', false, false),
      (NULL, 'financial', 'view', 'cliente', false, false),
      (NULL, 'financial', 'decide', 'admin', true, true),
      (NULL, 'financial', 'decide', 'gestor', true, true),
      (NULL, 'contract', 'manage', 'admin', true, true),
      (NULL, 'contract', 'manage', 'gestor', true, true),
      (NULL, 'portal', 'self_view', 'cliente', true, false)
    ON CONFLICT DO NOTHING;
  `);
};

exports.down = (pgm) => {
  pgm.sql(`
    DROP TABLE IF EXISTS operational_permission_policies;
    DROP INDEX IF EXISTS idx_audit_logs_severity;
    DROP INDEX IF EXISTS idx_audit_logs_resource;
    ALTER TABLE audit_logs
      DROP COLUMN IF EXISTS previous_value,
      DROP COLUMN IF EXISTS new_value,
      DROP COLUMN IF EXISTS severity,
      DROP COLUMN IF EXISTS source;
  `);
};
