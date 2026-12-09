exports.shorthands = undefined;

exports.up = (pgm) => {
  pgm.sql(`
    CREATE TABLE IF NOT EXISTS contract_invoices (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      contract_id uuid NOT NULL REFERENCES client_contracts(id) ON DELETE CASCADE,
      client_id uuid REFERENCES clients(id) ON DELETE SET NULL,
      invoice_number text NOT NULL,
      reference_month date NOT NULL,
      due_date date NOT NULL,
      paid_at timestamptz,
      amount numeric NOT NULL DEFAULT 0,
      currency text NOT NULL DEFAULT 'BRL',
      status text NOT NULL DEFAULT 'open'
        CHECK (status IN ('draft', 'open', 'overdue', 'paid', 'cancelled')),
      payment_method text,
      notes text,
      metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
      created_by uuid REFERENCES users(id) ON DELETE SET NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE (organization_id, invoice_number)
    );

    CREATE INDEX IF NOT EXISTS idx_contract_invoices_org_status
      ON contract_invoices(organization_id, status, due_date);
    CREATE INDEX IF NOT EXISTS idx_contract_invoices_contract
      ON contract_invoices(contract_id, reference_month DESC);
    CREATE INDEX IF NOT EXISTS idx_contract_invoices_client
      ON contract_invoices(client_id, due_date DESC);
  `);
};

exports.down = (pgm) => {
  pgm.sql(`
    DROP TABLE IF EXISTS contract_invoices;
  `);
};
