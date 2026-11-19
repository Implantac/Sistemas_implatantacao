exports.shorthands = undefined;

exports.up = (pgm) => {
  pgm.sql(`
    CREATE TABLE IF NOT EXISTS contract_collection_actions (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      invoice_id uuid NOT NULL REFERENCES contract_invoices(id) ON DELETE CASCADE,
      contract_id uuid NOT NULL REFERENCES client_contracts(id) ON DELETE CASCADE,
      client_id uuid REFERENCES clients(id) ON DELETE SET NULL,
      action_type text NOT NULL DEFAULT 'reminder'
        CHECK (action_type IN ('reminder', 'email', 'phone', 'negotiation', 'suspension_notice', 'legal_notice', 'internal_note')),
      channel text NOT NULL DEFAULT 'email'
        CHECK (channel IN ('email', 'phone', 'whatsapp', 'meeting', 'portal', 'internal')),
      status text NOT NULL DEFAULT 'planned'
        CHECK (status IN ('planned', 'sent', 'answered', 'promised', 'resolved', 'cancelled')),
      title text NOT NULL,
      notes text,
      next_action_at timestamptz,
      promised_payment_date date,
      assigned_to uuid REFERENCES users(id) ON DELETE SET NULL,
      metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
      created_by uuid REFERENCES users(id) ON DELETE SET NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );

    CREATE INDEX IF NOT EXISTS idx_contract_collection_actions_org_status
      ON contract_collection_actions(organization_id, status, next_action_at);
    CREATE INDEX IF NOT EXISTS idx_contract_collection_actions_invoice
      ON contract_collection_actions(invoice_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_contract_collection_actions_client
      ON contract_collection_actions(client_id, status);
  `);
};

exports.down = (pgm) => {
  pgm.sql(`
    DROP TABLE IF EXISTS contract_collection_actions;
  `);
};
