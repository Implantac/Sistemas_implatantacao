exports.shorthands = undefined;

exports.up = (pgm) => {
  // create audit_logs table if not exists
  pgm.createTable('audit_logs', {
    id: { type: 'uuid', primaryKey: true, default: pgm.func('gen_random_uuid()') },
    user_id: { type: 'uuid', notNull: false },
    company_id: { type: 'uuid', notNull: true },
    action: { type: 'text', notNull: true },
    resource: { type: 'text', notNull: true },
    resource_id: { type: 'text', notNull: true },
    details: { type: 'jsonb', notNull: false, default: pgm.func("'{}'::jsonb") },
    ip_address: { type: 'text', notNull: false },
    user_agent: { type: 'text', notNull: false },
    timestamp: { type: 'timestamptz', notNull: true, default: pgm.func('now()') }
  }, { ifNotExists: true });

  // Ensure users table has columns (idempotent for already provisioned DBs)
  pgm.sql('ALTER TABLE users ADD COLUMN IF NOT EXISTS password text;');
  pgm.sql('ALTER TABLE users ADD COLUMN IF NOT EXISTS phone text;');
  pgm.sql('ALTER TABLE users ADD COLUMN IF NOT EXISTS department text;');
  pgm.sql('ALTER TABLE users ADD COLUMN IF NOT EXISTS birth_date date;');
};

exports.down = (pgm) => {
  // remove columns added
  pgm.sql('ALTER TABLE users DROP COLUMN IF EXISTS password;');
  pgm.sql('ALTER TABLE users DROP COLUMN IF EXISTS phone;');
  pgm.sql('ALTER TABLE users DROP COLUMN IF EXISTS department;');
  pgm.sql('ALTER TABLE users DROP COLUMN IF EXISTS birth_date;');
  pgm.dropTable('audit_logs', { ifExists: true });
};
