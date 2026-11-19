exports.shorthands = undefined;

exports.up = (pgm) => {
  pgm.sql(`
    CREATE TABLE IF NOT EXISTS product_backlog_items (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      client_id uuid REFERENCES clients(id) ON DELETE SET NULL,
      project_id uuid REFERENCES projects(id) ON DELETE SET NULL,
      source_ticket_id uuid REFERENCES support_tickets(id) ON DELETE SET NULL,
      title text NOT NULL,
      description text,
      item_type text NOT NULL DEFAULT 'improvement'
        CHECK (item_type IN ('bug', 'improvement', 'feature', 'technical_debt', 'internal_project')),
      origin text NOT NULL DEFAULT 'internal'
        CHECK (origin IN ('support', 'implementation', 'customer_success', 'commercial', 'directorship', 'internal')),
      status text NOT NULL DEFAULT 'backlog'
        CHECK (status IN ('backlog', 'analysis', 'refinement', 'approved', 'sprint', 'development', 'qa', 'homologation', 'production', 'cancelled')),
      impact integer NOT NULL DEFAULT 3 CHECK (impact BETWEEN 1 AND 5),
      urgency integer NOT NULL DEFAULT 3 CHECK (urgency BETWEEN 1 AND 5),
      roi integer NOT NULL DEFAULT 3 CHECK (roi BETWEEN 1 AND 5),
      estimate_hours numeric NOT NULL DEFAULT 0,
      priority_score integer NOT NULL DEFAULT 0,
      responsible_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
      target_release_id uuid,
      metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
      created_by uuid REFERENCES users(id) ON DELETE SET NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS product_releases (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      version text NOT NULL,
      title text NOT NULL,
      description text,
      release_date date,
      status text NOT NULL DEFAULT 'planned'
        CHECK (status IN ('planned', 'in_progress', 'released', 'cancelled')),
      release_notes text,
      communication text,
      training_required boolean NOT NULL DEFAULT false,
      created_by uuid REFERENCES users(id) ON DELETE SET NULL,
      metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE (organization_id, product_id, version)
    );

    ALTER TABLE product_backlog_items
      ADD CONSTRAINT product_backlog_items_target_release_fk
      FOREIGN KEY (target_release_id) REFERENCES product_releases(id) ON DELETE SET NULL;

    CREATE INDEX IF NOT EXISTS idx_product_backlog_items_product ON product_backlog_items(product_id);
    CREATE INDEX IF NOT EXISTS idx_product_backlog_items_org_status ON product_backlog_items(organization_id, status);
    CREATE INDEX IF NOT EXISTS idx_product_backlog_items_release ON product_backlog_items(target_release_id);
    CREATE INDEX IF NOT EXISTS idx_product_releases_product ON product_releases(product_id);
    CREATE INDEX IF NOT EXISTS idx_product_releases_org_status ON product_releases(organization_id, status);
  `);
};

exports.down = (pgm) => {
  pgm.sql(`
    ALTER TABLE product_backlog_items DROP CONSTRAINT IF EXISTS product_backlog_items_target_release_fk;
    DROP TABLE IF EXISTS product_backlog_items;
    DROP TABLE IF EXISTS product_releases;
  `);
};
