exports.shorthands = undefined;

exports.up = (pgm) => {
  pgm.sql(`
    CREATE TABLE IF NOT EXISTS product_quality_checks (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      backlog_item_id uuid NOT NULL REFERENCES product_backlog_items(id) ON DELETE CASCADE,
      release_id uuid REFERENCES product_releases(id) ON DELETE SET NULL,
      stage text NOT NULL DEFAULT 'qa'
        CHECK (stage IN ('qa', 'homologation')),
      status text NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending', 'running', 'passed', 'failed', 'blocked', 'approved')),
      test_plan text,
      evidence_url text,
      blocker_reason text,
      tested_by uuid REFERENCES users(id) ON DELETE SET NULL,
      homologated_by uuid REFERENCES users(id) ON DELETE SET NULL,
      started_at timestamptz,
      completed_at timestamptz,
      client_approved_at timestamptz,
      metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
      created_by uuid REFERENCES users(id) ON DELETE SET NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );

    CREATE INDEX IF NOT EXISTS idx_product_quality_checks_org_status
      ON product_quality_checks(organization_id, stage, status);
    CREATE INDEX IF NOT EXISTS idx_product_quality_checks_backlog
      ON product_quality_checks(backlog_item_id, created_at DESC);
    CREATE INDEX IF NOT EXISTS idx_product_quality_checks_release
      ON product_quality_checks(release_id, stage, status);
  `);
};

exports.down = (pgm) => {
  pgm.sql(`
    DROP TABLE IF EXISTS product_quality_checks;
  `);
};
