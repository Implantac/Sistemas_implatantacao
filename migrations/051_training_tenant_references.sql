-- Reject inconsistent historical rows without rewriting or deleting them.
-- Lock tables before preflight so non-cooperating writers cannot race validation.
-- Apply only with a tested backup and an appropriate maintenance window.
SET LOCAL lock_timeout = '5s';
LOCK TABLE companies, projects, training_modules, training_progress IN ACCESS EXCLUSIVE MODE;
DO $$
DECLARE invalid_modules bigint; invalid_progress bigint;
BEGIN
  SELECT count(*) INTO invalid_modules FROM training_modules tm
  WHERE NOT EXISTS (SELECT 1 FROM companies c WHERE c.organization_id=tm.organization_id AND c.id=tm.company_id)
     OR (tm.project_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM projects p WHERE p.organization_id=tm.organization_id AND p.id=tm.project_id));
  SELECT count(*) INTO invalid_progress FROM training_progress tp
  WHERE NOT EXISTS (SELECT 1 FROM training_modules tm WHERE tm.organization_id=tp.organization_id AND tm.id=tp.module_id)
     OR (tp.company_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM companies c WHERE c.organization_id=tp.organization_id AND c.id=tp.company_id));
  IF invalid_modules > 0 OR invalid_progress > 0 THEN
    RAISE EXCEPTION 'Migracao interrompida: % modulo(s) e % registro(s) de progresso com referencias de organizacao inconsistentes; investigar sem apagar dados.', invalid_modules, invalid_progress;
  END IF;
END $$;
ALTER TABLE training_modules ADD CONSTRAINT training_modules_org_id_id_unique UNIQUE (organization_id,id);
ALTER TABLE training_modules
  ADD CONSTRAINT training_modules_company_tenant_fk FOREIGN KEY (organization_id,company_id) REFERENCES companies(organization_id,id) ON DELETE CASCADE,
  ADD CONSTRAINT training_modules_project_tenant_fk FOREIGN KEY (organization_id,project_id) REFERENCES projects(organization_id,id) ON DELETE CASCADE;
ALTER TABLE training_progress
  ADD CONSTRAINT training_progress_module_tenant_fk FOREIGN KEY (organization_id,module_id) REFERENCES training_modules(organization_id,id) ON DELETE CASCADE,
  ADD CONSTRAINT training_progress_company_tenant_fk FOREIGN KEY (organization_id,company_id) REFERENCES companies(organization_id,id) ON DELETE CASCADE;
