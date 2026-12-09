module.exports = {
  up: async (pgm) => {
    pgm.createTable('implementation_playbooks', {
      id: {
        type: 'uuid',
        primaryKey: true,
        default: pgm.func('gen_random_uuid()')
      },
      organization_id: { type: 'uuid', notNull: true },
      system_name: { type: 'varchar(100)', notNull: true },
      module: { type: 'varchar(100)', notNull: true },
      phases: { type: 'jsonb', default: '[]', notNull: true },
      tasks: { type: 'jsonb', default: '[]', notNull: true },
      estimated_hours: { type: 'numeric', default: 0 },
      is_active: { type: 'boolean', default: true, notNull: true },
      created_at: { type: 'timestamp with time zone', default: pgm.func('now()') },
      updated_at: { type: 'timestamp with time zone', default: pgm.func('now()') }
    });

    pgm.createIndex('implementation_playbooks', 'organization_id');
    pgm.createIndex('implementation_playbooks', 'system_name');
    pgm.createIndex('implementation_playbooks', 'module');
    pgm.createIndex('implementation_playbooks', ['system_name', 'module']);
  },

  down: (pgm) => {
    pgm.dropTable('implementation_playbooks');
  }
};

