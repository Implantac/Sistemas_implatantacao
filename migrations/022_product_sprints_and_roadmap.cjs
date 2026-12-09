exports.shorthands = undefined;

exports.up = (pgm) => {
  pgm.sql(`
    CREATE TABLE IF NOT EXISTS product_sprints (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      name text NOT NULL,
      goal text,
      start_date date NOT NULL,
      end_date date NOT NULL,
      capacity_hours numeric NOT NULL DEFAULT 0,
      velocity_points integer NOT NULL DEFAULT 0,
      status text NOT NULL DEFAULT 'planned'
        CHECK (status IN ('planned', 'active', 'completed', 'cancelled')),
      created_by uuid REFERENCES users(id) ON DELETE SET NULL,
      metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS product_sprint_items (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      sprint_id uuid NOT NULL REFERENCES product_sprints(id) ON DELETE CASCADE,
      backlog_item_id uuid NOT NULL REFERENCES product_backlog_items(id) ON DELETE CASCADE,
      estimate_points integer NOT NULL DEFAULT 1 CHECK (estimate_points >= 0),
      status text NOT NULL DEFAULT 'planned'
        CHECK (status IN ('planned', 'in_progress', 'done', 'removed')),
      completed_at timestamptz,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE (sprint_id, backlog_item_id)
    );

    CREATE TABLE IF NOT EXISTS product_roadmap_items (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      title text NOT NULL,
      description text,
      horizon text NOT NULL DEFAULT 'quarterly'
        CHECK (horizon IN ('quarterly', 'semiannual', 'annual')),
      quarter text,
      year integer NOT NULL DEFAULT EXTRACT(YEAR FROM now())::integer,
      status text NOT NULL DEFAULT 'planned'
        CHECK (status IN ('planned', 'in_progress', 'delivered', 'cancelled')),
      priority text NOT NULL DEFAULT 'medium'
        CHECK (priority IN ('low', 'medium', 'high', 'critical')),
      target_release_id uuid REFERENCES product_releases(id) ON DELETE SET NULL,
      metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
      created_by uuid REFERENCES users(id) ON DELETE SET NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );

    CREATE INDEX IF NOT EXISTS idx_product_sprints_org_status
      ON product_sprints(organization_id, status, start_date DESC);
    CREATE INDEX IF NOT EXISTS idx_product_sprints_product
      ON product_sprints(product_id, start_date DESC);
    CREATE INDEX IF NOT EXISTS idx_product_sprint_items_sprint
      ON product_sprint_items(sprint_id, status);
    CREATE INDEX IF NOT EXISTS idx_product_sprint_items_backlog
      ON product_sprint_items(backlog_item_id);
    CREATE INDEX IF NOT EXISTS idx_product_roadmap_items_org_horizon
      ON product_roadmap_items(organization_id, horizon, year);
    CREATE INDEX IF NOT EXISTS idx_product_roadmap_items_product
      ON product_roadmap_items(product_id, year);
  `);
};

exports.down = (pgm) => {
  pgm.sql(`
    DROP TABLE IF EXISTS product_roadmap_items;
    DROP TABLE IF EXISTS product_sprint_items;
    DROP TABLE IF EXISTS product_sprints;
  `);
};
