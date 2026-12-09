exports.shorthands = undefined;

exports.up = (pgm) => {
  pgm.sql(`
    CREATE TABLE IF NOT EXISTS support_ticket_escalations (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      ticket_id uuid NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
      escalation_level text NOT NULL
        CHECK (escalation_level IN ('supervisor', 'coordinator', 'management')),
      threshold_hours integer NOT NULL,
      escalated_to_role text NOT NULL,
      reason text NOT NULL,
      status text NOT NULL DEFAULT 'open'
        CHECK (status IN ('open', 'acknowledged', 'resolved')),
      metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
      created_by uuid REFERENCES users(id) ON DELETE SET NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      acknowledged_at timestamptz,
      resolved_at timestamptz,
      UNIQUE (ticket_id, escalation_level)
    );

    CREATE INDEX IF NOT EXISTS idx_support_ticket_escalations_org_status
      ON support_ticket_escalations(organization_id, status, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_support_ticket_escalations_ticket
      ON support_ticket_escalations(ticket_id, created_at DESC);
  `);
};

exports.down = (pgm) => {
  pgm.sql(`
    DROP TABLE IF EXISTS support_ticket_escalations;
  `);
};
