/*
  # Add dashboard preferences to organization memberships
*/

ALTER TABLE organization_memberships
  ADD COLUMN IF NOT EXISTS preferences jsonb NOT NULL DEFAULT '{}';
