module.exports = {
  up: async (pgm) => {
    pgm.createTable('events_audit', {
      id: {
        type: 'uuid',
        primaryKey: true,
        default: pgm.func('gen_random_uuid()')
      },
      event_type: { type: 'varchar(100)', notNull: true },
      payload: 'jsonb',
      company_id: 'uuid',
      project_id: 'uuid',
      created_at: {
        type: 'timestamp with time zone',
        notNull: true,
        default: pgm.func('now()')
      }
    });

    pgm.createIndex('events_audit', 'company_id');
    pgm.createIndex('events_audit', 'project_id');
    pgm.createIndex('events_audit', 'event_type');
    pgm.createIndex('events_audit', ['company_id', 'created_at']);
  },

  down: (pgm) => {
    pgm.dropTable('events_audit');
  }
};

