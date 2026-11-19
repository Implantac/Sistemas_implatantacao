exports.shorthands = undefined;

exports.up = (pgm) => {
  pgm.createTable('visit_report_schedules', {
    id: { type: 'uuid', primaryKey: true, default: pgm.func('gen_random_uuid()') },
    config: { type: 'jsonb', notNull: true, default: pgm.func("'{}'::jsonb") },
    schedule: { type: 'text', notNull: true },
    email: { type: 'text', notNull: false },
    created_at: { type: 'timestamptz', notNull: true, default: pgm.func('now()') },
    next_run: { type: 'timestamptz', notNull: true },
    last_run: { type: 'timestamptz', notNull: false },
    active: { type: 'boolean', notNull: true, default: true }
  }, { ifNotExists: true });

  pgm.sql(`
    DO $$
    BEGIN
      IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'visit_report_schedules_schedule_check'
      ) THEN
        ALTER TABLE visit_report_schedules
        ADD CONSTRAINT visit_report_schedules_schedule_check
        CHECK (schedule IN ('daily', 'weekly', 'monthly'));
      END IF;
    END
    $$;
  `);

  pgm.createIndex('visit_report_schedules', 'active', { ifNotExists: true });
  pgm.createIndex('visit_report_schedules', 'next_run', { ifNotExists: true });
};

exports.down = (pgm) => {
  pgm.dropTable('visit_report_schedules', { ifExists: true });
};
