exports.shorthands = undefined;

exports.up = async (pgm) => {
  // Add preferences column if not exists
  pgm.sql(`
    ALTER TABLE organization_memberships 
    ADD COLUMN IF NOT EXISTS preferences JSONB DEFAULT '{}'::jsonb;
  `);
};

exports.down = async (pgm) => {
  pgm.sql(`
    ALTER TABLE organization_memberships 
    DROP COLUMN IF EXISTS preferences;
  `);
};

