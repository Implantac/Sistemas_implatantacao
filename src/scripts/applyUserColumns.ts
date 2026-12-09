import { query } from '../lib/database';

(async () => {
  try {
    const statements = [
      `ALTER TABLE users ADD COLUMN IF NOT EXISTS password text;`,
      `ALTER TABLE users ADD COLUMN IF NOT EXISTS phone text;`,
      `ALTER TABLE users ADD COLUMN IF NOT EXISTS department text;`,
      `ALTER TABLE users ADD COLUMN IF NOT EXISTS birth_date date;`
    ];

    for (const s of statements) {
      console.log('Executing:', s);
      await query(s);
    }

    console.log('ALTERs applied successfully');
    process.exit(0);
  } catch (err) {
    console.error('Error applying ALTERs:', err);
    process.exit(2);
  }
})();
