exports.shorthands = undefined;

exports.up = (pgm) => {
  pgm.sql(`
    CREATE TABLE IF NOT EXISTS knowledge_articles (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      client_id uuid REFERENCES clients(id) ON DELETE SET NULL,
      product_id uuid REFERENCES products(id) ON DELETE SET NULL,
      project_id uuid REFERENCES projects(id) ON DELETE SET NULL,
      ticket_id uuid UNIQUE REFERENCES support_tickets(id) ON DELETE SET NULL,
      title text NOT NULL,
      summary text NOT NULL,
      root_cause text,
      solution text NOT NULL,
      procedure_steps jsonb NOT NULL DEFAULT '[]'::jsonb,
      category text NOT NULL DEFAULT 'suporte',
      status text NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'review', 'published', 'archived')),
      visibility text NOT NULL DEFAULT 'internal'
        CHECK (visibility IN ('internal', 'client', 'public')),
      created_by uuid REFERENCES users(id) ON DELETE SET NULL,
      metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );

    CREATE INDEX IF NOT EXISTS idx_knowledge_articles_organization ON knowledge_articles(organization_id);
    CREATE INDEX IF NOT EXISTS idx_knowledge_articles_client ON knowledge_articles(client_id);
    CREATE INDEX IF NOT EXISTS idx_knowledge_articles_product ON knowledge_articles(product_id);
    CREATE INDEX IF NOT EXISTS idx_knowledge_articles_ticket ON knowledge_articles(ticket_id);
    CREATE INDEX IF NOT EXISTS idx_knowledge_articles_status ON knowledge_articles(status);
  `);
};

exports.down = (pgm) => {
  pgm.sql(`
    DROP TABLE IF EXISTS knowledge_articles;
  `);
};
