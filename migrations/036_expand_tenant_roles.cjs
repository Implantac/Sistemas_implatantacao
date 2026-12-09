exports.shorthands = undefined;

const tenantRoles = "('admin', 'gestor', 'consultor', 'suporte', 'desenvolvimento', 'pos_venda', 'financeiro', 'cliente')";
const legacyTenantRoles = "('admin', 'gestor', 'consultor', 'cliente')";

const replaceColumnChecks = (tableName, columnName, constraintName, allowedValues) => `
DO $$
DECLARE
  existing_constraint text;
BEGIN
  IF to_regclass('${tableName}') IS NOT NULL THEN
    FOR existing_constraint IN
      SELECT c.conname
      FROM pg_constraint c
      JOIN pg_attribute a
        ON a.attrelid = c.conrelid
       AND a.attnum = ANY(c.conkey)
      WHERE c.contype = 'c'
        AND c.conrelid = '${tableName}'::regclass
        AND a.attname = '${columnName}'
    LOOP
      EXECUTE format('ALTER TABLE ${tableName} DROP CONSTRAINT %I', existing_constraint);
    END LOOP;

    EXECUTE $sql$ALTER TABLE ${tableName}
      ADD CONSTRAINT ${constraintName}
      CHECK (${columnName} IN ${allowedValues})$sql$;
  END IF;
END $$;
`;

exports.up = (pgm) => {
  pgm.sql(`
    ${replaceColumnChecks('organization_invitations', 'role', 'organization_invitations_role_check', tenantRoles)}
    ${replaceColumnChecks('client_portal_comments', 'author_role', 'client_portal_comments_author_role_check', tenantRoles)}
  `);
};

exports.down = (pgm) => {
  pgm.sql(`
    ${replaceColumnChecks('organization_invitations', 'role', 'organization_invitations_role_check', legacyTenantRoles)}
    ${replaceColumnChecks('client_portal_comments', 'author_role', 'client_portal_comments_author_role_check', legacyTenantRoles)}
  `);
};
