-- Validate historical rows before adding tenant-aware foreign keys. No data is
-- repaired automatically. ACCESS EXCLUSIVE closes the preflight/write gap;
-- apply in a maintenance window and retry if locks cannot be obtained promptly.
SET LOCAL lock_timeout = '5s';
LOCK TABLE projects, companies, implementation_methodologies, organization_memberships IN ACCESS EXCLUSIVE MODE;
DO $$
DECLARE invalid_count bigint;
BEGIN
  SELECT count(*) INTO invalid_count FROM projects p
  WHERE p.organization_id IS NULL
    OR NOT EXISTS (SELECT 1 FROM companies c WHERE c.id=p.company_id AND c.organization_id=p.organization_id)
    OR (p.client_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM companies c WHERE c.id=p.client_id AND c.organization_id=p.organization_id))
    OR (p.methodology_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM implementation_methodologies m WHERE m.id=p.methodology_id AND m.organization_id=p.organization_id))
    OR (p.manager_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM organization_memberships om WHERE om.user_id=p.manager_id AND om.organization_id=p.organization_id))
    OR (p.consultant_responsible_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM organization_memberships om WHERE om.user_id=p.consultant_responsible_id AND om.organization_id=p.organization_id));
  IF invalid_count > 0 THEN
    RAISE EXCEPTION 'Migracao interrompida: % projeto(s) com organizacao ou vinculos invalidos; investigar sem apagar dados.', invalid_count;
  END IF;
END $$;
ALTER TABLE companies ADD CONSTRAINT companies_org_id_id_unique UNIQUE (organization_id,id);
ALTER TABLE implementation_methodologies ADD CONSTRAINT methodologies_org_id_id_unique UNIQUE (organization_id,id);
ALTER TABLE projects
  ADD CONSTRAINT projects_organization_required CHECK (organization_id IS NOT NULL),
  ADD CONSTRAINT projects_company_tenant_fk FOREIGN KEY (organization_id,company_id) REFERENCES companies(organization_id,id),
  ADD CONSTRAINT projects_client_tenant_fk FOREIGN KEY (organization_id,client_id) REFERENCES companies(organization_id,id),
  ADD CONSTRAINT projects_methodology_tenant_fk FOREIGN KEY (organization_id,methodology_id) REFERENCES implementation_methodologies(organization_id,id),
  ADD CONSTRAINT projects_manager_membership_fk FOREIGN KEY (organization_id,manager_id) REFERENCES organization_memberships(organization_id,user_id),
  ADD CONSTRAINT projects_consultant_membership_fk FOREIGN KEY (organization_id,consultant_responsible_id) REFERENCES organization_memberships(organization_id,user_id);
