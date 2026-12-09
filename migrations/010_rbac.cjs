exports.shorthands = undefined;

exports.up = (pgm) => {
  pgm.sql(`
    CREATE TABLE IF NOT EXISTS tenants (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      name text NOT NULL,
      created_at timestamptz NOT NULL DEFAULT now()
    );

    INSERT INTO tenants (id, name)
    SELECT id, name
    FROM companies
    ON CONFLICT (id) DO NOTHING;

    CREATE TABLE IF NOT EXISTS roles (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      name text NOT NULL UNIQUE,
      tenant_id uuid REFERENCES tenants(id),
      created_at timestamptz NOT NULL DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS permissions (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      name text NOT NULL UNIQUE,
      created_at timestamptz NOT NULL DEFAULT now()
    );

    CREATE TABLE IF NOT EXISTS role_permissions (
      role_id uuid NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
      permission_id uuid NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
      PRIMARY KEY (role_id, permission_id)
    );

    ALTER TABLE users ADD COLUMN IF NOT EXISTS tenant_id uuid REFERENCES tenants(id);

    CREATE TABLE IF NOT EXISTS user_roles (
      user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      role_id uuid NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
      PRIMARY KEY (user_id, role_id)
    );

    CREATE INDEX IF NOT EXISTS idx_roles_tenant_id ON roles(tenant_id);
    CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON user_roles(user_id);
    CREATE INDEX IF NOT EXISTS idx_role_permissions_role_id ON role_permissions(role_id);
    CREATE INDEX IF NOT EXISTS idx_permissions_name ON permissions(name);

    INSERT INTO permissions (name)
    VALUES
      ('clients:view'), ('clients:create'), ('clients:update'), ('clients:delete'),
      ('products:view'), ('products:create'), ('products:update'), ('products:delete'),
      ('support:view'), ('support:create'), ('support:update'), ('support:assign'),
      ('customer_success:view'), ('customer_success:create'), ('customer_success:update'),
      ('orders:view'), ('orders:create'),
      ('dashboard:view'),
      ('projects:view'), ('projects:create'), ('projects:update'), ('projects:delete'),
      ('organization:view'), ('organization:update')
    ON CONFLICT (name) DO NOTHING;

    INSERT INTO roles (name, tenant_id)
    VALUES ('super_admin', NULL), ('admin', NULL), ('manager', NULL), ('user', NULL)
    ON CONFLICT (name) DO NOTHING;

    INSERT INTO role_permissions (role_id, permission_id)
    SELECT r.id, p.id
    FROM roles r
    CROSS JOIN permissions p
    WHERE r.name IN ('super_admin', 'admin')
    ON CONFLICT DO NOTHING;

    INSERT INTO role_permissions (role_id, permission_id)
    SELECT r.id, p.id
    FROM roles r
    JOIN permissions p ON p.name IN (
      'clients:view',
      'products:view',
      'support:view',
      'dashboard:view',
      'projects:view'
    )
    WHERE r.name IN ('manager', 'user')
    ON CONFLICT DO NOTHING;
  `);
};

exports.down = (pgm) => {
  pgm.sql(`
    DROP TABLE IF EXISTS user_roles;
    DROP TABLE IF EXISTS role_permissions;
    DROP TABLE IF EXISTS permissions;
    DROP TABLE IF EXISTS roles;
    ALTER TABLE users DROP COLUMN IF EXISTS tenant_id;
    DROP TABLE IF EXISTS tenants;
  `);
};
