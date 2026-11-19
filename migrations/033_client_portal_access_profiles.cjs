exports.shorthands = undefined;

exports.up = (pgm) => {
  pgm.sql(`
    CREATE TABLE IF NOT EXISTS client_portal_access_profiles (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      client_id uuid REFERENCES clients(id) ON DELETE CASCADE,
      profile text NOT NULL DEFAULT 'client_user'
        CHECK (profile IN ('client_admin', 'client_manager', 'client_user')),
      project_scope text NOT NULL DEFAULT 'client'
        CHECK (project_scope IN ('client', 'assigned_projects')),
      project_ids jsonb NOT NULL DEFAULT '[]'::jsonb,
      is_active boolean NOT NULL DEFAULT true,
      metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
      created_by uuid REFERENCES users(id) ON DELETE SET NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE (organization_id, user_id, client_id)
    );

    CREATE INDEX IF NOT EXISTS idx_client_portal_access_profiles_user
      ON client_portal_access_profiles(organization_id, user_id, is_active);
    CREATE INDEX IF NOT EXISTS idx_client_portal_access_profiles_client
      ON client_portal_access_profiles(organization_id, client_id, profile);
  `);
};

exports.down = (pgm) => {
  pgm.sql(`
    DROP TABLE IF EXISTS client_portal_access_profiles;
  `);
};
