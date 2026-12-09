exports.shorthands = undefined;

exports.up = (pgm) => {
  pgm.sql(`
    CREATE TABLE IF NOT EXISTS dev_fire_incidents (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      ticket_id uuid NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
      product_id uuid REFERENCES products(id) ON DELETE SET NULL,
      client_id uuid REFERENCES clients(id) ON DELETE SET NULL,
      severity text NOT NULL DEFAULT 'production_down'
        CHECK (severity IN ('production_down', 'data_loss', 'security', 'financial_blocker', 'critical_degradation')),
      status text NOT NULL DEFAULT 'declared'
        CHECK (status IN ('declared', 'war_room', 'fixing', 'monitoring', 'resolved', 'cancelled')),
      impact_summary text NOT NULL,
      mitigation_plan text,
      root_cause text,
      resolution_summary text,
      commander_id uuid REFERENCES users(id) ON DELETE SET NULL,
      developer_owner_id uuid REFERENCES users(id) ON DELETE SET NULL,
      declared_by uuid REFERENCES users(id) ON DELETE SET NULL,
      declared_at timestamptz NOT NULL DEFAULT now(),
      mitigated_at timestamptz,
      resolved_at timestamptz,
      metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE (ticket_id)
    );

    CREATE INDEX IF NOT EXISTS idx_dev_fire_incidents_org_status
      ON dev_fire_incidents(organization_id, status, declared_at DESC);
    CREATE INDEX IF NOT EXISTS idx_dev_fire_incidents_ticket
      ON dev_fire_incidents(ticket_id);
    CREATE INDEX IF NOT EXISTS idx_dev_fire_incidents_product
      ON dev_fire_incidents(product_id, status);
  `);
};

exports.down = (pgm) => {
  pgm.sql(`
    DROP TABLE IF EXISTS dev_fire_incidents;
  `);
};
