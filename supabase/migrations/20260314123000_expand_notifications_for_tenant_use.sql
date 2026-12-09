ALTER TABLE notifications
  ADD COLUMN IF NOT EXISTS read_at timestamptz,
  ADD COLUMN IF NOT EXISTS metadata jsonb NOT NULL DEFAULT '{}';

UPDATE notifications
SET read_at = COALESCE(read_at, created_at)
WHERE is_read = true
  AND read_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_notifications_org_user_created
  ON notifications(organization_id, user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_notifications_org_user_unread
  ON notifications(organization_id, user_id, is_read);
