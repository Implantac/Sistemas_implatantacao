ALTER TABLE notifications
  ALTER COLUMN company_id DROP NOT NULL,
  ADD COLUMN IF NOT EXISTS metadata jsonb NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS read_at timestamptz;

CREATE INDEX IF NOT EXISTS idx_notifications_org_type_created
  ON notifications(organization_id, type, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_support_tickets_assignee_status
  ON support_tickets(organization_id, assigned_to, status);

CREATE UNIQUE INDEX IF NOT EXISTS idx_product_backlog_source_ticket_unique
  ON product_backlog_items(source_ticket_id)
  WHERE source_ticket_id IS NOT NULL;
