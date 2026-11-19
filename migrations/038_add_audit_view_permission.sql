INSERT INTO permissions (name)
VALUES ('audit:view')
ON CONFLICT (name) DO NOTHING;

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
JOIN permissions p ON p.name = 'audit:view'
WHERE r.name IN ('super_admin', 'admin')
ON CONFLICT DO NOTHING;

