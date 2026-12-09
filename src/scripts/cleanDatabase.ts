import { query } from '../lib/database';

async function cleanDatabase() {
  try {
    console.log('🧹 Cleaning database of all test data...');

    // Truncate tables in reverse dependency order to avoid foreign key constraints
    const tablesToTruncate = [
      'audit_logs',
      'notifications',
      'feedbacks',
      'training_progress',
      'training_modules',
      'message_mentions',
      'message_recipients',
      'messages',
      'risks',
      'task_comments',
      'tasks',
      'project_team',
      'projects',
      'users',
      'companies',
      'integrations'
    ];

    for (const table of tablesToTruncate) {
      console.log(`Truncating ${table}...`);
      await query(`TRUNCATE TABLE ${table} CASCADE`);
    }

    console.log('✅ Database cleaned successfully! All test data removed.');
  } catch (error) {
    console.error('❌ Error cleaning database:', error);
    process.exit(1);
  }
}

cleanDatabase();
