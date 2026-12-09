import { query } from '../lib/database';

async function checkClean() {
  try {
    console.log('🔍 Checking if database is clean...');

    const tables = [
      'companies',
      'users',
      'projects',
      'tasks',
      'messages',
      'risks',
      'training_modules',
      'feedbacks',
      'notifications'
    ];

    for (const table of tables) {
      const result = await query(`SELECT COUNT(*) as count FROM ${table}`);
      const count = parseInt(result.rows[0].count);
      console.log(`${table}: ${count} records`);
    }

    console.log('✅ Database check completed!');
  } catch (error) {
    console.error('❌ Error checking database:', error);
    process.exit(1);
  }
}

checkClean();
