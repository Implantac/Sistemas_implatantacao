module.exports = {
  up: async (pgm) => {
    pgm.createTable('automation_rules', {
      id: {
        type: 'uuid',
        primaryKey: true,
        default: pgm.func('gen_random_uuid()')
      },
      company_id: { type: 'uuid', notNull: true },
      name: { type: 'varchar(255)', notNull: true },
      event_type: { type: 'varchar(100)', notNull: true },
      conditions: 'jsonb', // { status: ['completed'], role: ['consultant'] }
      actions: 'jsonb', // { notify: ['manager'], createTask: {title: 'Follow-up'} }
      is_active: { type: 'boolean', default: true, notNull: true },
      created_at: { type: 'timestamp with time zone', default: pgm.func('now()') },
      updated_at: { type: 'timestamp with time zone', default: pgm.func('now()') }
    });

    pgm.createIndex('automation_rules', 'company_id');
    pgm.createIndex('automation_rules', 'event_type');
    pgm.createIndex('automation_rules', ['company_id', 'event_type']);
  },

  down: (pgm) => {
    pgm.dropTable('automation_rules');
  }
};

