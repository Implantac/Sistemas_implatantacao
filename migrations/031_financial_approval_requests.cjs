exports.shorthands = undefined;

exports.up = (pgm) => {
  pgm.sql(`
    CREATE TABLE IF NOT EXISTS financial_approval_requests (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      entity_type text NOT NULL DEFAULT 'contract'
        CHECK (entity_type IN ('contract', 'invoice', 'collection', 'cost', 'forecast', 'client')),
      entity_id uuid,
      request_type text NOT NULL DEFAULT 'discount'
        CHECK (request_type IN ('discount', 'write_off', 'cost_exception', 'renewal_exception', 'payment_terms', 'forecast_adjustment', 'other')),
      title text NOT NULL,
      priority text NOT NULL DEFAULT 'medium'
        CHECK (priority IN ('low', 'medium', 'high', 'critical')),
      status text NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled')),
      amount numeric,
      financial_impact numeric,
      justification text,
      decision_notes text,
      requested_by uuid REFERENCES users(id) ON DELETE SET NULL,
      approved_by uuid REFERENCES users(id) ON DELETE SET NULL,
      decided_at timestamptz,
      metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );

    CREATE INDEX IF NOT EXISTS idx_financial_approval_requests_org_status
      ON financial_approval_requests(organization_id, status, priority, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_financial_approval_requests_entity
      ON financial_approval_requests(entity_type, entity_id);
  `);
};

exports.down = (pgm) => {
  pgm.sql(`
    DROP TABLE IF EXISTS financial_approval_requests;
  `);
};
