-- Reject inconsistent historical tasks rather than rewriting their project or tenant.
SET LOCAL lock_timeout = '5s';
LOCK TABLE projects, tasks IN ACCESS EXCLUSIVE MODE;
DO $$
DECLARE invalid_count bigint;
BEGIN
  SELECT count(*) INTO invalid_count FROM tasks t
  WHERE NOT EXISTS (SELECT 1 FROM projects p WHERE p.id=t.project_id AND p.organization_id=t.organization_id);
  IF invalid_count > 0 THEN
    RAISE EXCEPTION 'Migracao interrompida: % tarefa(s) com projeto ou organizacao divergentes; investigar sem apagar dados.', invalid_count;
  END IF;
END $$;
ALTER TABLE tasks ADD CONSTRAINT tasks_project_tenant_fk
  FOREIGN KEY (organization_id,project_id) REFERENCES projects(organization_id,id) ON DELETE CASCADE;
