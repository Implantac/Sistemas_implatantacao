exports.shorthands = undefined;

exports.up = (pgm) => {
  pgm.sql(`
    CREATE TABLE IF NOT EXISTS corporate_learning_paths (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      product_id uuid REFERENCES products(id) ON DELETE SET NULL,
      name text NOT NULL,
      description text,
      audience text NOT NULL DEFAULT 'mixed'
        CHECK (audience IN ('internal', 'client', 'mixed')),
      required boolean NOT NULL DEFAULT false,
      skill_tags jsonb NOT NULL DEFAULT '[]'::jsonb,
      status text NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'inactive', 'archived')),
      created_by uuid REFERENCES users(id) ON DELETE SET NULL,
      metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS corporate_certifications (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      learning_path_id uuid REFERENCES corporate_learning_paths(id) ON DELETE SET NULL,
      name text NOT NULL,
      description text,
      required_score integer NOT NULL DEFAULT 70 CHECK (required_score BETWEEN 0 AND 100),
      validity_months integer NOT NULL DEFAULT 12,
      status text NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'inactive', 'archived')),
      created_by uuid REFERENCES users(id) ON DELETE SET NULL,
      metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS corporate_certification_awards (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      certification_id uuid NOT NULL REFERENCES corporate_certifications(id) ON DELETE CASCADE,
      user_id uuid REFERENCES users(id) ON DELETE SET NULL,
      client_id uuid REFERENCES clients(id) ON DELETE SET NULL,
      status text NOT NULL DEFAULT 'enrolled'
        CHECK (status IN ('enrolled', 'in_progress', 'certified', 'expired', 'revoked')),
      score integer CHECK (score IS NULL OR score BETWEEN 0 AND 100),
      issued_at timestamptz,
      expires_at timestamptz,
      metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS corporate_skill_assessments (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      user_id uuid REFERENCES users(id) ON DELETE SET NULL,
      client_id uuid REFERENCES clients(id) ON DELETE SET NULL,
      skill_name text NOT NULL,
      level integer NOT NULL DEFAULT 1 CHECK (level BETWEEN 1 AND 5),
      target_level integer NOT NULL DEFAULT 3 CHECK (target_level BETWEEN 1 AND 5),
      source text NOT NULL DEFAULT 'manual'
        CHECK (source IN ('manual', 'training', 'certification', 'assessment')),
      metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
      assessed_at timestamptz NOT NULL DEFAULT now(),
      created_at timestamptz NOT NULL DEFAULT now()
    );

    CREATE INDEX IF NOT EXISTS idx_corporate_learning_paths_org_status
      ON corporate_learning_paths(organization_id, status);
    CREATE INDEX IF NOT EXISTS idx_corporate_certifications_org_status
      ON corporate_certifications(organization_id, status);
    CREATE INDEX IF NOT EXISTS idx_corporate_certification_awards_org_status
      ON corporate_certification_awards(organization_id, status, expires_at);
    CREATE INDEX IF NOT EXISTS idx_corporate_skill_assessments_org_skill
      ON corporate_skill_assessments(organization_id, skill_name, assessed_at DESC);
  `);
};

exports.down = (pgm) => {
  pgm.sql(`
    DROP TABLE IF EXISTS corporate_skill_assessments;
    DROP TABLE IF EXISTS corporate_certification_awards;
    DROP TABLE IF EXISTS corporate_certifications;
    DROP TABLE IF EXISTS corporate_learning_paths;
  `);
};
