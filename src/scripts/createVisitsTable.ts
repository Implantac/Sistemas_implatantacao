import { query } from '../lib/database';

async function createVisitsTable() {
  try {
    console.log('Creating visits table...');
    
    // Create visits table
    await query(`
      CREATE TABLE IF NOT EXISTS visits (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        title text NOT NULL,
        description text,
        company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
        project_id uuid REFERENCES projects(id) ON DELETE SET NULL,
        client_name text NOT NULL,
        client_contact text,
        address text NOT NULL,
        scheduled_date timestamptz NOT NULL,
        duration integer DEFAULT 60,
        status text NOT NULL DEFAULT 'scheduled',
        priority text NOT NULL DEFAULT 'medium',
        assigned_to uuid REFERENCES users(id) ON DELETE SET NULL,
        created_by uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        notes text,
        checklist jsonb DEFAULT '[]',
        attachments jsonb DEFAULT '[]',
        location jsonb DEFAULT '{}',
        reminder_sent boolean DEFAULT false,
        completed_at timestamptz,
        cancelled_at timestamptz,
        cancellation_reason text,
        created_at timestamptz DEFAULT now(),
        updated_at timestamptz DEFAULT now()
      )
    `);
    
    console.log('✓ Visits table created');
    
    // Create indexes
    console.log('Creating indexes...');
    
    await query('CREATE INDEX IF NOT EXISTS idx_visits_company_id ON visits(company_id)');
    await query('CREATE INDEX IF NOT EXISTS idx_visits_project_id ON visits(project_id)');
    await query('CREATE INDEX IF NOT EXISTS idx_visits_status ON visits(status)');
    await query('CREATE INDEX IF NOT EXISTS idx_visits_assigned_to ON visits(assigned_to)');
    await query('CREATE INDEX IF NOT EXISTS idx_visits_scheduled_date ON visits(scheduled_date)');
    
    console.log('✓ Indexes created');
    console.log('✅ Visits table setup complete!');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Error creating visits table:', error);
    process.exit(1);
  }
}

createVisitsTable();
