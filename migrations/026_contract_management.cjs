exports.shorthands = undefined;

exports.up = (pgm) => {
  pgm.sql(`
    CREATE TABLE IF NOT EXISTS client_contracts (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      client_id uuid REFERENCES clients(id) ON DELETE SET NULL,
      product_id uuid REFERENCES products(id) ON DELETE SET NULL,
      contract_number text NOT NULL,
      title text NOT NULL,
      contract_type text NOT NULL DEFAULT 'subscription'
        CHECK (contract_type IN ('subscription', 'implementation', 'support', 'customization', 'service')),
      status text NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'active', 'suspended', 'expired', 'cancelled')),
      start_date date NOT NULL,
      end_date date NOT NULL,
      renewal_notice_days integer NOT NULL DEFAULT 60,
      value_monthly numeric,
      value_total numeric,
      currency text NOT NULL DEFAULT 'BRL',
      adjustment_index text,
      adjustment_month integer CHECK (adjustment_month IS NULL OR adjustment_month BETWEEN 1 AND 12),
      financial_visibility text NOT NULL DEFAULT 'restricted'
        CHECK (financial_visibility IN ('restricted', 'admin_only', 'management')),
      responsible_id uuid REFERENCES users(id) ON DELETE SET NULL,
      metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
      created_by uuid REFERENCES users(id) ON DELETE SET NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE (organization_id, contract_number)
    );

    CREATE TABLE IF NOT EXISTS client_contract_additives (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      contract_id uuid NOT NULL REFERENCES client_contracts(id) ON DELETE CASCADE,
      additive_number text NOT NULL,
      title text NOT NULL,
      additive_type text NOT NULL DEFAULT 'scope'
        CHECK (additive_type IN ('scope', 'value', 'term', 'sla', 'cancellation', 'other')),
      effective_date date NOT NULL DEFAULT CURRENT_DATE,
      value_delta numeric,
      description text,
      metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
      created_by uuid REFERENCES users(id) ON DELETE SET NULL,
      created_at timestamptz NOT NULL DEFAULT now()
    );

    CREATE INDEX IF NOT EXISTS idx_client_contracts_org_status
      ON client_contracts(organization_id, status, end_date);
    CREATE INDEX IF NOT EXISTS idx_client_contracts_client
      ON client_contracts(client_id, status);
    CREATE INDEX IF NOT EXISTS idx_client_contract_additives_contract
      ON client_contract_additives(contract_id, effective_date DESC);
  `);
};

exports.down = (pgm) => {
  pgm.sql(`
    DROP TABLE IF EXISTS client_contract_additives;
    DROP TABLE IF EXISTS client_contracts;
  `);
};
