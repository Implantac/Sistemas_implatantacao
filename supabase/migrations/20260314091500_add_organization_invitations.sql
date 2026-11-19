CREATE TABLE IF NOT EXISTS organization_invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  invited_email text NOT NULL,
  role text NOT NULL CHECK (role IN ('admin', 'gestor', 'consultor', 'cliente')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'cancelled', 'expired')),
  invited_by uuid REFERENCES users(id) ON DELETE SET NULL,
  invite_token uuid NOT NULL DEFAULT gen_random_uuid(),
  expires_at timestamptz NOT NULL DEFAULT (NOW() + INTERVAL '14 days'),
  accepted_at timestamptz,
  accepted_by uuid REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_organization_invitations_org
  ON organization_invitations(organization_id, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_organization_invitations_email
  ON organization_invitations(lower(invited_email), status);

CREATE UNIQUE INDEX IF NOT EXISTS uq_organization_invitations_pending_email
  ON organization_invitations(organization_id, lower(invited_email))
  WHERE status = 'pending';
