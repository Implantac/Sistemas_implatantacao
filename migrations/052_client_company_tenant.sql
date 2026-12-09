-- Validate existing client/company bridge before enforcing tenant consistency.
-- No data is repaired or removed. Use a maintenance window and tested backup.
SET LOCAL lock_timeout = '5s';
LOCK TABLE companies, clients IN ACCESS EXCLUSIVE MODE;
DO $$
DECLARE invalid_count bigint;
BEGIN
  SELECT count(*) INTO invalid_count FROM clients c
  WHERE c.legacy_company_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM companies co WHERE co.id=c.legacy_company_id AND co.organization_id=c.organization_id
  );
  IF invalid_count > 0 THEN
    RAISE EXCEPTION 'Migracao interrompida: % cliente(s) com empresa legada de outra organizacao; investigar sem apagar dados.', invalid_count;
  END IF;
END $$;
ALTER TABLE clients ADD CONSTRAINT clients_legacy_company_tenant_fk
  FOREIGN KEY (organization_id, legacy_company_id) REFERENCES companies(organization_id,id)
  ON DELETE SET NULL (legacy_company_id);
