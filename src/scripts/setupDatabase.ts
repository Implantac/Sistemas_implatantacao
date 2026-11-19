import { query } from '../lib/database';
import fs from 'fs';
import path from 'path';

async function setupDatabase() {
  try {
    console.log('🔧 Setting up database...');

    // Read the SQL file
    const sqlPath = path.join(process.cwd(), 'database_setup.sql');
    const sql = fs.readFileSync(sqlPath, 'utf-8');

    // Split by semicolon and execute each statement
    const statements = sql.split(';').map(s => s.trim()).filter(s => s.length > 0);

    for (const statement of statements) {
      if (statement.toLowerCase().includes('create table') || statement.toLowerCase().includes('create index') || statement.toLowerCase().includes('alter table')) {
        console.log('Executing:', statement.substring(0, 50) + '...');
        await query(statement);
      }
    }

    console.log('✅ Database setup completed!');
  } catch (error) {
    console.error('❌ Error setting up database:', error);
    process.exit(1);
  }
}

setupDatabase();
