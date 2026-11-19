exports.shorthands = undefined;

exports.up = (pgm) => {
  pgm.sql(`
    CREATE TABLE IF NOT EXISTS contract_cost_allocations (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      contract_id uuid NOT NULL REFERENCES client_contracts(id) ON DELETE CASCADE,
      client_id uuid REFERENCES clients(id) ON DELETE SET NULL,
      cost_type text NOT NULL DEFAULT 'service'
        CHECK (cost_type IN ('service', 'support', 'infrastructure', 'license', 'commission', 'tax', 'other')),
      title text NOT NULL,
      amount numeric NOT NULL DEFAULT 0,
      currency text NOT NULL DEFAULT 'BRL',
      competence_month date NOT NULL DEFAULT date_trunc('month', CURRENT_DATE)::date,
      recurrence text NOT NULL DEFAULT 'one_time'
        CHECK (recurrence IN ('one_time', 'monthly', 'quarterly', 'annual')),
      notes text,
      metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
      created_by uuid REFERENCES users(id) ON DELETE SET NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );

    CREATE INDEX IF NOT EXISTS idx_contract_cost_allocations_org_month
      ON contract_cost_allocations(organization_id, competence_month DESC);
    CREATE INDEX IF NOT EXISTS idx_contract_cost_allocations_contract
      ON contract_cost_allocations(contract_id, competence_month DESC);
  `);
};

exports.down = (pgm) => {
  pgm.sql(`
    DROP TABLE IF EXISTS contract_cost_allocations;
  `);
};
