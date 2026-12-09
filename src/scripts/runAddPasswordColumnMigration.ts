import { query } from '../lib/database';

async function runMigration() {
  try {
    await query('ALTER TABLE users ADD COLUMN IF NOT EXISTS password TEXT;');
    console.log('Migration applied: added password column to users table.');
  } catch (err) {
    console.error('Error applying migration:', err);
  }
  process.exit();
}

runMigration();
