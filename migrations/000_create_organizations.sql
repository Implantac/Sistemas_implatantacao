CREATE TABLE IF NOT EXISTS organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text UNIQUE,
  legal_name text,
  cnpj text,
  email text,
  phone text,
  plan text NOT NULL DEFAULT 'starter',
  status text NOT NULL DEFAULT 'active',
  settings jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO organizations (id, name, slug, legal_name, status)
VALUES (
  '00000000-0000-0000-0000-000000000001',
  'Default Organization',
  'default-organization',
  'Default Organization',
  'active'
)
ON CONFLICT (id) DO NOTHING;

