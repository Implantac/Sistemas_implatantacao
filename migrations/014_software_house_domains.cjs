exports.shorthands = undefined;

exports.up = (pgm) => {
  pgm.sql(`
    CREATE TABLE IF NOT EXISTS products (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      name text NOT NULL,
      code text NOT NULL,
      version text,
      description text,
      status text NOT NULL DEFAULT 'active'
        CHECK (status IN ('active', 'inactive', 'deprecated')),
      technical_requirements jsonb NOT NULL DEFAULT '[]'::jsonb,
      implementation_checklist jsonb NOT NULL DEFAULT '[]'::jsonb,
      training_checklist jsonb NOT NULL DEFAULT '[]'::jsonb,
      standard_documents jsonb NOT NULL DEFAULT '[]'::jsonb,
      support_sla_hours integer NOT NULL DEFAULT 24,
      responsible_user_id uuid REFERENCES users(id) ON DELETE SET NULL,
      metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE (organization_id, code)
    );

    CREATE TABLE IF NOT EXISTS product_modules (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      product_id uuid NOT NULL REFERENCES products(id) ON DELETE CASCADE,
      name text NOT NULL,
      description text,
      module_order integer NOT NULL DEFAULT 0,
      is_required boolean NOT NULL DEFAULT true,
      metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
      created_at timestamptz NOT NULL DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS support_tickets (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      client_id uuid REFERENCES clients(id) ON DELETE SET NULL,
      product_id uuid REFERENCES products(id) ON DELETE SET NULL,
      project_id uuid REFERENCES projects(id) ON DELETE SET NULL,
      requester_id uuid REFERENCES users(id) ON DELETE SET NULL,
      assigned_to uuid REFERENCES users(id) ON DELETE SET NULL,
      title text NOT NULL,
      description text,
      category text NOT NULL DEFAULT 'geral',
      priority text NOT NULL DEFAULT 'medium'
        CHECK (priority IN ('low', 'medium', 'high', 'critical')),
      status text NOT NULL DEFAULT 'new'
        CHECK (status IN ('new', 'triage', 'in_progress', 'waiting_customer', 'waiting_development', 'resolved', 'closed', 'reopened')),
      sla_due_at timestamptz,
      first_response_at timestamptz,
      resolved_at timestamptz,
      closed_at timestamptz,
      recurrence_count integer NOT NULL DEFAULT 0,
      satisfaction_rating integer CHECK (satisfaction_rating IS NULL OR satisfaction_rating BETWEEN 1 AND 5),
      metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS ticket_interactions (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      ticket_id uuid NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
      author_id uuid REFERENCES users(id) ON DELETE SET NULL,
      interaction_type text NOT NULL DEFAULT 'comment'
        CHECK (interaction_type IN ('comment', 'internal_note', 'status_change', 'email', 'call')),
      content text NOT NULL,
      is_internal boolean NOT NULL DEFAULT false,
      metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
      created_at timestamptz NOT NULL DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS ticket_attachments (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      ticket_id uuid NOT NULL REFERENCES support_tickets(id) ON DELETE CASCADE,
      interaction_id uuid REFERENCES ticket_interactions(id) ON DELETE CASCADE,
      uploaded_by uuid REFERENCES users(id) ON DELETE SET NULL,
      file_name text NOT NULL,
      file_url text NOT NULL,
      mime_type text,
      file_size bigint,
      created_at timestamptz NOT NULL DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS customer_success_actions (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      organization_id uuid NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      client_id uuid REFERENCES clients(id) ON DELETE CASCADE,
      owner_id uuid REFERENCES users(id) ON DELETE SET NULL,
      title text NOT NULL,
      description text,
      action_type text NOT NULL DEFAULT 'follow_up',
      status text NOT NULL DEFAULT 'open'
        CHECK (status IN ('open', 'in_progress', 'completed', 'cancelled')),
      due_date date,
      completed_at timestamptz,
      health_signal text,
      metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );

    CREATE INDEX IF NOT EXISTS idx_products_organization ON products(organization_id);
    CREATE INDEX IF NOT EXISTS idx_product_modules_product ON product_modules(product_id);
    CREATE INDEX IF NOT EXISTS idx_support_tickets_organization ON support_tickets(organization_id);
    CREATE INDEX IF NOT EXISTS idx_support_tickets_status ON support_tickets(status);
    CREATE INDEX IF NOT EXISTS idx_support_tickets_priority ON support_tickets(priority);
    CREATE INDEX IF NOT EXISTS idx_support_tickets_client ON support_tickets(client_id);
    CREATE INDEX IF NOT EXISTS idx_ticket_interactions_ticket ON ticket_interactions(ticket_id);
    CREATE INDEX IF NOT EXISTS idx_customer_success_actions_client ON customer_success_actions(client_id);

  `);
};

exports.down = (pgm) => {
  pgm.sql(`
    DROP TABLE IF EXISTS customer_success_actions;
    DROP TABLE IF EXISTS ticket_attachments;
    DROP TABLE IF EXISTS ticket_interactions;
    DROP TABLE IF EXISTS support_tickets;
    DROP TABLE IF EXISTS product_modules;
    DROP TABLE IF EXISTS products;
  `);
};
