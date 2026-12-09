import { randomUUID } from 'crypto';
import { assertStorageEnabled, privateDocumentUpload, validatePrivateDocument, storePrivateDocument, removePrivateDocument, readVerifiedDocument } from '../services/privateDocumentStorage';
import { Router } from 'express';
import type { Request, Response } from 'express';
import type { PoolClient } from 'pg';
import { asyncHandler } from '../utils/asyncHandler';
import { query, transaction } from '../lib/database';
import { updatePhase, promotePhase, approvePhase, PhaseConflict } from '../services/phaseWorkflow';
import { reopenPhase } from '../services/reopenPhase';
import { createTemplateWithTasks, applyProjectTemplate } from '../services/templateWorkflow';
import { acceptDocument, requestDocumentReview } from '../services/documentAcceptance';
import { resolvePortalProjectProfile } from '../utils/portalProjectAccess';
import { assertTaskAssignee } from '../services/taskAssignee';
import { visitManagementAccess } from '../middlewares/visitManagementAccess';
import { deleteVisitSafely } from '../services/deleteVisit';
import { notificationAccess, notificationIdentitySql } from '../middlewares/notificationAccess';
import { z } from 'zod';
import { badRequest, forbidden } from '../utils/ApiResponse';
import type { AuthenticatedRequest } from '../middlewares/requireAuth';

const router = Router();

const ROLE_PERMISSIONS: Record<string, string[]> = {
  admin: ['all'],
  gestor: [
    'dashboard:view',
    'clients:view',
    'products:view',
    'support:view',
    'support:create',
    'support:update',
    'methodologies:view',
    'templates:view',
    'documents:view',
    'documents:write',
    'documents:approve',
    'documents:delete',
    'projects:view',
    'appointments:view',
    'time_logs:view',
    'portal:view',
    'organization:view',
    'organization:update',
  ],
  consultor: [
    'dashboard:view',
    'clients:view',
    'products:view',
    'support:view',
    'support:create',
    'support:update',
    'documents:view',
    'documents:write',
    'projects:view',
    'appointments:view',
    'time_logs:view',
    'portal:view',
  ],
  suporte: ['support:view', 'support:create', 'support:update'],
  desenvolvimento: [
    'development:view',
    'products:view',
    'projects:view',
    'reports:view',
  ],
  pos_venda: [
    'customer_success:view',
    'clients:view',
    'portal:view',
    'feedback:view',
    'feedback:write',
    'training:view',
    'appointments:view',
  ],
  financeiro: [
    'financial:view',
    'reports:view',
    'dashboard:view',
  ],
  cliente: ['portal:view', 'support:view', 'support:create'],
};

const TENANT_ROLE_VALUES = new Set(Object.keys(ROLE_PERMISSIONS));

const getUser = (req: AuthenticatedRequest) => req.user;

const ensureOrganizationAccess = async (userId: string, organizationId: string) => {
  const { rows } = await query(
    `SELECT id, role, is_primary
     FROM organization_memberships
     WHERE user_id = $1 AND organization_id = $2
     LIMIT 1`,
    [userId, organizationId]
  );

  return rows[0] || null;
};

const requireOrganizationAccess = async (req: AuthenticatedRequest, organizationId: string) => {
  const user = getUser(req);
  if (!user?.id) {
    return null;
  }

  if (user.role === 'admin_saas') {
    const membership = await ensureOrganizationAccess(user.id, organizationId);
    return membership || { role: 'admin', is_primary: true };
  }

  return ensureOrganizationAccess(user.id, organizationId);
};

// Project-bound support data is visible only to assigned consultants; clients use the portal.
const supportTicketAllowed = (alias: string, actor: string) => `EXISTS (
  SELECT 1 FROM users au LEFT JOIN organization_memberships am ON am.user_id=au.id AND am.organization_id=${alias}.organization_id
  WHERE au.id=${actor} AND au.is_active=true AND au.role<>'client_director' AND (
    au.role='admin_saas' OR am.role IN ('admin','gestor') OR
    (am.role='suporte' AND au.role NOT IN ('consultant','developer')) OR
    (am.role='consultor' AND ${alias}.project_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM project_memberships pm WHERE pm.organization_id=${alias}.organization_id AND pm.project_id=${alias}.project_id AND pm.user_id=au.id
    ))
  ))`;
const hasSupportAccess = async (userId: string, organizationId: string) => {
  if (!z.string().uuid().safeParse(organizationId).success) return false;
  const {rows}=await query(`SELECT 1 FROM users u JOIN organizations o ON o.id=$2
    LEFT JOIN organization_memberships m ON m.organization_id=o.id AND m.user_id=u.id
    WHERE u.id=$1 AND u.is_active=true AND u.role<>'client_director' AND
    (u.role='admin_saas' OR m.role IN ('admin','gestor','consultor') OR (m.role='suporte' AND u.role NOT IN ('consultant','developer')))`,[userId,organizationId]);
  return Boolean(rows[0]);
};

// Product catalog is shared within an organization; backlog is project-scoped for delivery roles.
const productIdentityAllowed = (org: string, actor: string) => `EXISTS (
  SELECT 1 FROM users bu LEFT JOIN organization_memberships bm ON bm.user_id=bu.id AND bm.organization_id=${org}
  WHERE bu.id=${actor} AND bu.is_active=true AND bu.role<>'client_director'
    AND (bu.role='admin_saas' OR bm.role IN ('admin','gestor','consultor','desenvolvimento'))
)`;
const productManagementAllowed = (org:string,actor:string) => `EXISTS (
  SELECT 1 FROM users mu LEFT JOIN organization_memberships mm ON mm.user_id=mu.id AND mm.organization_id=${org}
  WHERE mu.id=${actor} AND mu.is_active=true AND mu.role<>'client_director'
    AND (mu.role='admin_saas' OR mm.role IN ('admin','gestor'))
)`;
const backlogItemAllowed = (alias: string, actor: string) => `EXISTS (
  SELECT 1 FROM users bu LEFT JOIN organization_memberships bm ON bm.user_id=bu.id AND bm.organization_id=${alias}.organization_id
  WHERE bu.id=${actor} AND bu.is_active=true AND bu.role<>'client_director' AND (
    bu.role='admin_saas' OR bm.role IN ('admin','gestor') OR
    (bm.role IN ('consultor','desenvolvimento') AND ${alias}.project_id IS NOT NULL
      AND EXISTS (SELECT 1 FROM project_memberships bpm WHERE bpm.organization_id=${alias}.organization_id AND bpm.project_id=${alias}.project_id AND bpm.user_id=bu.id)
      AND (${alias}.source_ticket_id IS NULL OR EXISTS (SELECT 1 FROM support_tickets st WHERE st.id=${alias}.source_ticket_id AND st.organization_id=${alias}.organization_id AND st.project_id=${alias}.project_id))
    )
  ))`;
const backlogWriteRoleAllowed = (org:string,actor:string) => `EXISTS (
  SELECT 1 FROM users wu LEFT JOIN organization_memberships wm ON wm.user_id=wu.id AND wm.organization_id=${org}
  WHERE wu.id=${actor} AND wu.is_active=true AND wu.role<>'client_director'
    AND (wu.role='admin_saas' OR wm.role IN ('admin','gestor','desenvolvimento'))
)`;
const hasProductAccess = async (userId:string,org:string) => {
  if (!z.string().uuid().safeParse(org).success) return false;
  const {rows}=await query(`SELECT 1 FROM organizations o WHERE o.id=$1 AND ${productIdentityAllowed('o.id','$2')}`,[org,userId]);
  return Boolean(rows[0]);
};

// Organization-wide operations summaries are limited to currently authorized leaders.
const hasOrganizationManagementAccess = async (req: AuthenticatedRequest, organizationId: string) => {
  if (!z.string().uuid().safeParse(organizationId).success) return false;
  const { rows } = await query(`SELECT 1 FROM users u JOIN organizations o ON o.id=$2
    LEFT JOIN organization_memberships m ON m.organization_id=o.id AND m.user_id=u.id
    WHERE u.id=$1 AND u.is_active=true AND u.role<>'client_director'
      AND (u.role='admin_saas' OR m.role IN ('admin','gestor'))`,[req.user.id,organizationId]);
  return Boolean(rows[0]);
};

// Temporary fence for consolidated legacy flows until project-scoped authorization is implemented.
// Resource names are fixed in code; no SQL identifier comes from request input.
const legacyOrganizationGuard = (resource: 'organization'|'client'|'product'|'sprint'|'backlog'|'quality'|'ticket'|'incident', supportAllowed=false) => asyncHandler(async (req,res,next) => {
  const id=String(req.params.id);
  if (!z.string().uuid().safeParse(id).success) { badRequest(res,'Identificador inválido.'); return; }
  const tables={client:'clients',product:'products',sprint:'product_sprints',backlog:'product_backlog_items',quality:'product_quality_checks',ticket:'support_tickets',incident:'dev_fire_incidents'} as const;
  const organizationId=resource==='organization' ? id : (await query(`SELECT organization_id FROM ${tables[resource]} WHERE id=$1`,[id])).rows[0]?.organization_id;
  if (!organizationId) {res.status(404).json({error:'Registro não encontrado.'});return;}
  const actor=(req as AuthenticatedRequest).user;
  let allowed=await hasOrganizationManagementAccess(req as AuthenticatedRequest,organizationId);
  if (!allowed && supportAllowed) {
    const {rows}=await query(`SELECT 1 FROM users u JOIN organization_memberships m ON m.user_id=u.id AND m.organization_id=$2
      WHERE u.id=$1 AND u.is_active=true AND u.role='support' AND m.role='suporte'`,[actor.id,organizationId]);
    allowed=Boolean(rows[0]);
  }
  if (!allowed) {res.status(403).json({success:false,code:'LEGACY_SCOPE_UNAVAILABLE',message:'Este fluxo consolidado está restrito até haver escopo seguro por projeto.'});return;}
  next();
});

// Document access is based on the current database identity, never an old JWT role.
type InternalDocumentScope = { role: string; scopedUserId: string | null };
const getInternalDocumentScope = async (req: AuthenticatedRequest, organizationId: string, permission: 'documents:view' | 'documents:write' | 'documents:approve' | 'documents:delete' = 'documents:view'): Promise<InternalDocumentScope | null> => {
  const { rows } = await query(`SELECT u.role AS user_role,u.is_active,m.role AS membership_role FROM users u
    LEFT JOIN organization_memberships m ON m.organization_id=$2 AND m.user_id=u.id WHERE u.id=$1`,[req.user.id,organizationId]);
  const user=rows[0];
  if (!user || user.is_active === false || user.user_role === 'client_director' || user.membership_role === 'cliente') return null;
  const role = user.user_role === 'admin_saas' ? 'admin' : String(user.membership_role || '');
  const allowed = permission === 'documents:view' || permission === 'documents:write' ? ['admin','gestor','consultor'] : ['admin','gestor'];
  return allowed.includes(role) ? {role, scopedUserId: role === 'consultor' ? req.user.id : null} : null;
};
const documentProjectAllowed = async (scope: InternalDocumentScope, organizationId: string, projectId: string | null) => {
  if (!scope.scopedUserId) return true;
  if (!projectId) return false;
  const { rows }=await query('SELECT 1 FROM project_memberships WHERE organization_id=$1 AND project_id=$2 AND user_id=$3',[organizationId,projectId,scope.scopedUserId]);
  return Boolean(rows[0]);
};
const requireDocumentProjectAccess = async (res: Response, scope: InternalDocumentScope, organizationId: string, projectId: string | null) => {
  if (await documentProjectAllowed(scope,organizationId,projectId)) return true;
  forbidden(res, 'Documento exige projeto atribuido ao usuario.'); return false;
};

const canViewFinancialData = (req: AuthenticatedRequest, membership: { role?: string } | null) => {
  const user = getUser(req);
  return user?.role === 'admin_saas' || ['admin', 'gestor', 'financeiro'].includes(String(membership?.role || ''));
};

const hasTenantPermission = (
  req: AuthenticatedRequest,
  membership: { role?: string } | null,
  requiredPermissions: string | string[]
) => {
  const user = getUser(req);
  if (user?.role === 'admin_saas') {
    return true;
  }

  const permissions = ROLE_PERMISSIONS[String(membership?.role || '')] || [];
  if (permissions.includes('all')) {
    return true;
  }

  const required = Array.isArray(requiredPermissions) ? requiredPermissions : [requiredPermissions];
  return required.some((permission) => permissions.includes(permission));
};

const requireTenantPermission = async (
  req: AuthenticatedRequest,
  res: Response,
  organizationId: string,
  requiredPermissions: string | string[],
  message = 'Sem permissao para acessar este modulo'
) => {
  if (!organizationId) {
    forbidden(res, 'Organizacao nao informada para validar permissao');
    return null;
  }

  const membership = await requireOrganizationAccess(req, organizationId);
  if (!membership) {
    forbidden(res, 'Sem acesso a organizacao informada');
    return null;
  }

  if (!hasTenantPermission(req, membership, requiredPermissions)) {
    forbidden(res, message);
    return null;
  }

  return membership;
};

const auditPlatformEvent = async (
  req: AuthenticatedRequest,
  event: {
    organizationId: string;
    action: string;
    resource: string;
    resourceId?: string | null;
    details?: Record<string, unknown>;
    previousValue?: unknown;
    newValue?: unknown;
    severity?: 'info' | 'warning' | 'critical';
  }
) => {
  const user = getUser(req);
  await query(
    `INSERT INTO audit_logs (
       user_id, company_id, organization_id, action, resource, resource_id, details,
       previous_value, new_value, severity, source, ip_address, user_agent, timestamp
     )
     VALUES ($1, $2, $3, $4, $5, $6, COALESCE($7::jsonb, '{}'::jsonb),
             $8::jsonb, $9::jsonb, COALESCE($10, 'info'), 'platform',
             $11, $12, NOW())`,
    [
      user?.id || null,
      event.organizationId,
      event.organizationId,
      event.action,
      event.resource,
      event.resourceId || null,
      JSON.stringify(event.details || {}),
      event.previousValue === undefined ? null : JSON.stringify(event.previousValue),
      event.newValue === undefined ? null : JSON.stringify(event.newValue),
      event.severity || 'info',
      req.ip || null,
      req.get?.('user-agent') || null,
    ]
  );
};

const hasOperationalPermission = async (
  organizationId: string,
  membership: { role?: string } | null,
  area: string,
  action: string
) => {
  if (!membership?.role) return false;
  if (membership.role === 'admin') return true;
  const { rows } = await query(
    `SELECT can_execute AS "canExecute"
     FROM operational_permission_policies
     WHERE (organization_id = $1 OR organization_id IS NULL)
       AND area = $2
       AND action = $3
       AND role = $4
     ORDER BY organization_id NULLS LAST
     LIMIT 1`,
    [organizationId, area, action, membership.role]
  );
  return Boolean(rows[0]?.canExecute);
};

const listRows = async (sql: string, params: unknown[]) => {
  const { rows } = await query(sql, params);
  return rows;
};

const getBody = (req: AuthenticatedRequest) => req.body || {};

type TicketTriage = {
  category: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'new' | 'triage';
  tags: string[];
  routeToDevelopment: boolean;
  confidence: number;
  reason: string;
};

const classifySupportTicket = (body: Record<string, any>): TicketTriage => {
  const text = `${body.title || ''} ${body.description || ''} ${body.category || ''}`.toLowerCase();
  const tags = new Set<string>();
  let category = body.category || 'geral';
  let priority = body.priority || 'medium';
  let routeToDevelopment = false;
  let confidence = 0.62;

  if (/(fora do ar|produção|producao|parado|indispon[ií]vel|erro fiscal|n[ãa]o emite|nfe|nf-e|cupom|pdv trav)/i.test(text)) {
    priority = 'critical';
    category = category === 'geral' ? 'produção' : category;
    tags.add('producao');
    confidence += 0.18;
  }

  if (/(bug|erro|falha|exception|stack|crash|quebra|incorreto|n[ãa]o funciona)/i.test(text)) {
    routeToDevelopment = true;
    category = category === 'geral' ? 'bug' : category;
    tags.add('bug');
    confidence += 0.12;
  }

  if (/(melhoria|solicita[cç][aã]o|customiza[cç][aã]o|nova tela|novo campo|integra[cç][aã]o)/i.test(text)) {
    routeToDevelopment = true;
    category = category === 'geral' ? 'melhoria' : category;
    tags.add('solicitacao');
    if (priority === 'medium') priority = 'high';
    confidence += 0.08;
  }

  if (/(treinamento|agenda|implanta[cç][aã]o|fase|homologa[cç][aã]o|go-live|golive)/i.test(text)) {
    category = category === 'geral' ? 'implantação' : category;
    tags.add('implantacao');
    confidence += 0.06;
  }

  return {
    category,
    priority,
    status: 'triage',
    tags: Array.from(tags),
    routeToDevelopment,
    confidence: Math.min(0.95, confidence),
    reason: routeToDevelopment
      ? 'IA classificou como demanda com possível encaminhamento ao desenvolvimento.'
      : 'IA classificou para atendimento inicial pelo suporte.',
  };
};

const findAvailableSupportAgent = async (organizationId: string, projectId: string | null) => {
  const { rows } = await query(
    `SELECT u.id, u.name, COUNT(t.id)::int AS open_count
     FROM users u
     JOIN organization_memberships om ON om.user_id = u.id AND om.organization_id = $1
     LEFT JOIN support_tickets t
       ON t.assigned_to = u.id
      AND t.organization_id = $1
      AND t.status NOT IN ('resolved', 'closed')
     WHERE u.is_active = true AND u.role<>'client_director'
       AND (om.role IN ('suporte','gestor','admin') OR
         (om.role='consultor' AND $2::uuid IS NOT NULL AND EXISTS
            (SELECT 1 FROM project_memberships pm WHERE pm.organization_id=$1 AND pm.project_id=$2 AND pm.user_id=u.id)))
     GROUP BY u.id, u.name
     ORDER BY open_count ASC, u.last_login DESC NULLS LAST, u.name ASC
     LIMIT 1`,
    [organizationId, projectId]
  );
  return rows[0] || null;
};

const createOperationalNotification = async (payload: {
  organizationId: string;
  userId?: string | null;
  type: string;
  title: string;
  message: string;
  actionUrl?: string | null;
  metadata?: Record<string, unknown>;
}, db?: PoolClient) => {
  if (!payload.userId) return;
  const execute = db ? db.query.bind(db) : query;
  await execute(
    `INSERT INTO notifications (id, user_id, company_id, organization_id, type, title, message, is_read, action_url, metadata)
     VALUES ($1, $2, NULL, $3, $4, $5, $6, false, $7, COALESCE($8::jsonb, '{}'::jsonb))`,
    [
      randomUUID(),
      payload.userId,
      payload.organizationId,
      payload.type,
      payload.title,
      payload.message,
      payload.actionUrl || null,
      JSON.stringify(payload.metadata || {}),
    ]
  );
};

const getTicketClientRecipientIds = async (ticket: { organizationId: string; clientId?: string | null; requesterId?: string | null }, db?: PoolClient) => {
  const ids = new Set<string>();
  if (ticket.requesterId) ids.add(ticket.requesterId);
  if (ticket.clientId) {
    const execute = db ? db.query.bind(db) : query;
    const { rows } = await execute(
      `SELECT user_id
       FROM client_portal_access_profiles
       WHERE organization_id = $1
         AND client_id = $2
         AND is_active = true`,
      [ticket.organizationId, ticket.clientId]
    );
    rows.forEach((row) => row.user_id && ids.add(row.user_id));
  }
  return Array.from(ids);
};

const notifyTicketStatusChanged = async (ticket: {
  id: string;
  organizationId: string;
  clientId?: string | null;
  requesterId?: string | null;
  title: string;
  status: string;
}, previousStatus?: string | null, db?: PoolClient) => {
  const recipients = await getTicketClientRecipientIds(ticket, db);
  await Promise.all(recipients.map((userId) => createOperationalNotification({
    organizationId: ticket.organizationId,
    userId,
    type: 'ticket_status_changed',
    title: `Chamado atualizado: ${ticket.title}`,
    message: previousStatus
      ? `Seu chamado mudou de ${previousStatus} para ${ticket.status}.`
      : `Seu chamado foi registrado com status ${ticket.status}.`,
    actionUrl: `/portal/tickets/${ticket.id}`,
    metadata: { ticketId: ticket.id, previousStatus: previousStatus || null, status: ticket.status, audience: 'client' },
  }, db)));
};

router.get('/organizations', asyncHandler(async (req, res) => {
  const user = getUser(req as AuthenticatedRequest);
  if (!user?.id) {
    res.json([]);
    return;
  }

  const rows = await listRows(
    `SELECT
       o.id AS "organizationId",
       o.name AS "organizationName",
       o.slug AS "organizationSlug",
       om.role,
       om.is_primary AS "isPrimary"
     FROM organization_memberships om
     JOIN organizations o ON o.id = om.organization_id
     WHERE om.user_id = $1
     ORDER BY om.is_primary DESC, o.name ASC`,
    [user.id]
  );

  res.json(rows);
}));

router.post('/organizations/active', asyncHandler(async (req, res) => {
  const organizationId = String(getBody(req as AuthenticatedRequest).organizationId || '');
  if (!organizationId) {
    badRequest(res, 'organizationId obrigatorio');
    return;
  }

  // The current JWT binds all legacy requests to its organization. This endpoint
  // does not issue a replacement token, so claiming a tenant switch would create
  // a misleading and potentially mixed context. Permit only checking the current
  // tenant until session renewal and isolation are designed and tested.
  if (organizationId !== (req as AuthenticatedRequest).user.organizationId) {
    res.status(503).json({ success: false, code: 'ORGANIZATION_SWITCH_UNAVAILABLE', message: 'Troca de organização indisponível até que a sessão seja renovada com segurança.' });
    return;
  }

  const membership = await requireOrganizationAccess(req as AuthenticatedRequest, organizationId);
  if (!membership) {
    forbidden(res, 'Sem acesso a organizacao informada');
    return;
  }

  res.json({ organizationId, role: membership.role, isPrimary: Boolean(membership.is_primary) });
}));

router.get('/organizations/:id/access', asyncHandler(async (req, res) => {
  const membership = await requireOrganizationAccess(req as AuthenticatedRequest, String(req.params.id));
  if (!membership) {
    forbidden(res, 'Sem acesso a organizacao informada');
    return;
  }

  res.json({
    organizationId: req.params.id,
    userId: getUser(req as AuthenticatedRequest)?.id,
    role: membership.role,
    permissions: ROLE_PERMISSIONS[membership.role] || [],
  });
}));

router.get('/organizations/:id/memberships', asyncHandler(async (req, res) => {
  const user = getUser(req as AuthenticatedRequest);
  const organizationId = String(req.params.id);
  // Membership lists include personal data; only active management in the
  // organization of the authenticated session may consult them.
  if (!z.string().uuid().safeParse(user?.id).success || !z.string().uuid().safeParse(organizationId).success || organizationId !== user?.organizationId) {
    forbidden(res, 'Sem permissão para consultar membros desta organização');
    return;
  }
  const { rows: allowed } = await query(`SELECT 1 FROM users u JOIN organizations o ON o.id=$2
    LEFT JOIN organization_memberships m ON m.organization_id=o.id AND m.user_id=u.id
    WHERE u.id=$1 AND u.is_active=true AND u.role<>'client_director' AND (u.role='admin_saas' OR m.role IN ('admin','gestor'))`, [user.id, organizationId]);
  if (!allowed[0]) {
    forbidden(res, 'Sem permissão para consultar membros desta organização');
    return;
  }

  const rows = await listRows(
    `SELECT
       om.id,
       om.organization_id AS "organizationId",
       om.user_id AS "userId",
       om.role,
       om.is_primary AS "isPrimary",
       om.created_at AS "createdAt",
       u.name AS "userName",
       u.email AS "userEmail",
       u.avatar AS "userAvatar",
       u.is_active AS "isActive"
     FROM organization_memberships om
     JOIN users u ON u.id = om.user_id
     WHERE om.organization_id = $1
     ORDER BY om.is_primary DESC, u.name ASC`,
    [req.params.id]
  );

  res.json(rows.map((row: any) => ({
    ...row,
    permissions: ROLE_PERMISSIONS[row.role] || [],
  })));
}));

// Membership changes and invitations need a reviewed delegation policy,
// server-side identity checks, transactional audit and a secure invite lifecycle.
// Refuse these operations until that design is implemented; never report success.
const membershipManagementUnavailable = (_req: Request, res: Response) => {
  res.status(503).json({ success: false, code: 'MEMBERSHIP_MANAGEMENT_UNAVAILABLE', message: 'Alterações de membros indisponíveis até validação da política de autorização.' });
};
const invitationsUnavailable = (_req: Request, res: Response) => {
  res.status(503).json({ success: false, code: 'INVITATIONS_UNAVAILABLE', message: 'Convites indisponíveis até implementação segura.' });
};
router.post('/organizations/:id/memberships', membershipManagementUnavailable);
router.patch('/organizations/:orgId/memberships/:id', membershipManagementUnavailable);
router.get('/organizations/:id/invitations', invitationsUnavailable);
router.post('/organizations/:id/invitations', invitationsUnavailable);

router.get('/clients', asyncHandler(async (req, res) => {
  const organizationId = String(req.query.organizationId || req.organizationId || '');
  if (!organizationId) {
    res.json([]);
    return;
  }
  const membership = await requireTenantPermission(
    req as AuthenticatedRequest,
    res,
    organizationId,
    'clients:view',
    'Sem permissao para visualizar clientes'
  );
  if (!membership) return;

  const rows = await listRows(
    `SELECT
       id,
       organization_id AS "organizationId",
       legacy_company_id AS "legacyCompanyId",
       company,
       cnpj,
       segment,
       implanted_system AS "implantedSystem",
       responsible_name AS "responsibleName",
       phone,
       email,
       status,
       metadata,
       created_at AS "createdAt",
       updated_at AS "updatedAt"
     FROM clients
     WHERE organization_id = $1
     ORDER BY company ASC`,
    [organizationId]
  );

  res.json(rows);
}));

router.post('/clients', asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  const organizationId = body.organizationId || req.organizationId;
  if (!organizationId || !body.company) {
    badRequest(res, 'organizationId e company sao obrigatorios');
    return;
  }
  const membership = await requireTenantPermission(
    req as AuthenticatedRequest,
    res,
    organizationId,
    'clients:view',
    'Sem permissao para gerenciar clientes'
  );
  if (!membership) return;

  const rows = await listRows(
    `INSERT INTO clients (id, organization_id, company, cnpj, segment, implanted_system, responsible_name, phone, email, status, metadata)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, COALESCE($10, 'active'), COALESCE($11::jsonb, '{}'::jsonb))
     RETURNING id, organization_id AS "organizationId", legacy_company_id AS "legacyCompanyId", company, cnpj,
               segment, implanted_system AS "implantedSystem", responsible_name AS "responsibleName",
               phone, email, status, metadata, created_at AS "createdAt", updated_at AS "updatedAt"`,
    [
      randomUUID(),
      organizationId,
      body.company,
      body.cnpj || null,
      body.segment || null,
      body.implantedSystem || null,
      body.responsibleName || null,
      body.phone || null,
      body.email || null,
      body.status || null,
      JSON.stringify(body.metadata || {}),
    ]
  );

  res.status(201).json(rows[0]);
}));

// Linking exposes existing company projects to the client portal: this is an
// explicit, one-way administrative action, never an inferred match by name/CNPJ.
router.post('/clients/:id/company-link', asyncHandler(async (req, res) => {
  const clientId = String(req.params.id);
  const companyId = getBody(req as AuthenticatedRequest).companyId;
  if (!z.string().uuid().safeParse(clientId).success || !z.string().uuid().safeParse(companyId).success) {
    badRequest(res, 'Cliente ou empresa inválida.'); return;
  }
  const actor=(req as AuthenticatedRequest).user;
  const existing = await query('SELECT organization_id FROM clients WHERE id=$1', [clientId]);
  const org=existing.rows[0]?.organization_id;
  if (!org) { res.status(404).json({error:'Cliente não encontrado.'}); return; }
  const membership=await requireOrganizationAccess(req as AuthenticatedRequest,org);
  if (!membership) { forbidden(res,'Sem acesso à organização.'); return; }
  const result=await transaction(async db=>{
    const identity=(await db.query(`SELECT u.role AS user_role,u.is_active,m.role AS membership_role FROM users u
      LEFT JOIN organization_memberships m ON m.user_id=u.id AND m.organization_id=$2 WHERE u.id=$1 FOR SHARE OF u`,[actor.id,org])).rows[0];
    if (!identity || identity.is_active===false || identity.user_role!==actor.role ||
      !(identity.user_role==='admin_saas' || ['admin','gestor'].includes(identity.membership_role))) {
      throw Object.assign(new Error('Somente administrador ou gestor pode vincular empresas.'),{status:403,code:'CLIENT_COMPANY_FORBIDDEN'});
    }
    if (identity.user_role!=='admin_saas') {
      const role=await db.query("SELECT 1 FROM organization_memberships WHERE organization_id=$1 AND user_id=$2 AND role IN ('admin','gestor') FOR SHARE",[org,actor.id]);
      if (!role.rows[0]) throw Object.assign(new Error('Somente administrador ou gestor pode vincular empresas.'),{status:403,code:'CLIENT_COMPANY_FORBIDDEN'});
    }
    const client=(await db.query('SELECT id,legacy_company_id FROM clients WHERE id=$1 AND organization_id=$2 FOR UPDATE',[clientId,org])).rows[0];
    if (!client) throw Object.assign(new Error('Cliente não encontrado.'),{status:404,code:'NOT_FOUND'});
    const company=(await db.query('SELECT id FROM companies WHERE id=$1 AND organization_id=$2 FOR KEY SHARE',[companyId,org])).rows[0];
    if (!company) throw Object.assign(new Error('Empresa não pertence à organização.'),{status:404,code:'NOT_FOUND'});
    if (client.legacy_company_id===companyId) return {clientId, companyId, alreadyLinked:true};
    if (client.legacy_company_id) throw Object.assign(new Error('Cliente já possui vínculo. A troca exige revisão dos projetos e acessos existentes.'),{status:409,code:'CLIENT_COMPANY_ALREADY_LINKED'});
    await db.query('UPDATE clients SET legacy_company_id=$1,updated_at=NOW() WHERE id=$2',[companyId,clientId]);
    await db.query(`INSERT INTO audit_logs(user_id,company_id,organization_id,action,resource,resource_id,details,ip_address,user_agent,timestamp)
      VALUES($1,$2,$3,'link_client_company','clients',$4,$5::jsonb,$6,$7,NOW())`,[actor.id,companyId,org,clientId,JSON.stringify({companyId}),req.ip||null,req.get('user-agent')||null]);
    return {clientId,companyId,alreadyLinked:false};
  });
  res.json(result);
}));

router.get('/clients/:id/360', legacyOrganizationGuard('client'), asyncHandler(async (req, res) => {
  const { rows: clientRows } = await query(
    `SELECT
       id,
       organization_id AS "organizationId",
       legacy_company_id AS "legacyCompanyId",
       company,
       cnpj,
       segment,
       implanted_system AS "implantedSystem",
       responsible_name AS "responsibleName",
       phone,
       email,
       status,
       metadata,
       created_at AS "createdAt",
       updated_at AS "updatedAt"
     FROM clients
     WHERE id = $1
     LIMIT 1`,
    [req.params.id]
  );

  const client = clientRows[0];
  if (!client) {
    res.status(404).json({ error: 'Cliente nao encontrado' });
    return;
  }

  const membership = await requireTenantPermission(
    req as AuthenticatedRequest,
    res,
    client.organizationId,
    'clients:view',
    'Sem permissao para visualizar o Cliente 360'
  );
  if (!membership) return;
  const documentScope = await getInternalDocumentScope(req as AuthenticatedRequest,client.organizationId);
  const scopedProjectUserId = membership.role === 'consultor' ? (req as AuthenticatedRequest).user.id : null;

  const [
    products,
    projects,
    supportTickets,
    trainings,
    documents,
    csActions,
    knowledgeArticles,
  ] = await Promise.all([
    listRows(
      `SELECT DISTINCT p.id, p.name, p.code, p.version, p.status
       FROM products p
       JOIN support_tickets t ON t.product_id = p.id
       WHERE t.client_id = $1 AND t.organization_id = $2
         AND ($3::uuid IS NULL OR t.project_id IS NULL OR EXISTS (SELECT 1 FROM project_memberships pm WHERE pm.organization_id=t.organization_id AND pm.project_id=t.project_id AND pm.user_id=$3))
       ORDER BY p.name ASC`,
      [req.params.id, client.organizationId, scopedProjectUserId]
    ),
    listRows(
      `SELECT
         p.id,
         p.name,
         p.status,
         COALESCE(p.progress, 0) AS "progressPercentual",
         p.forecast_date AS "forecastDate",
         ph.name AS "currentPhaseName",
         COALESCE(task_counts.delayed_tasks, 0)::int AS "delayedTasks",
         COALESCE(task_counts.blocked_tasks, 0)::int AS "blockedTasks"
       FROM projects p
       LEFT JOIN LATERAL (
         SELECT name
         FROM project_phases
         WHERE project_id = p.id
         ORDER BY phase_order ASC
         LIMIT 1
       ) ph ON true
       LEFT JOIN LATERAL (
         SELECT
           COUNT(*) FILTER (WHERE due_date IS NOT NULL AND due_date < CURRENT_DATE AND status <> 'completed') AS delayed_tasks,
           COUNT(*) FILTER (WHERE status = 'blocked') AS blocked_tasks
         FROM tasks
         WHERE project_id = p.id
       ) task_counts ON true
       WHERE p.client_id = $1::uuid AND p.organization_id = $2
         AND ($3::uuid IS NULL OR EXISTS (SELECT 1 FROM project_memberships pm WHERE pm.organization_id=p.organization_id AND pm.project_id=p.id AND pm.user_id=$3))
       ORDER BY p.updated_at DESC`,
      [client.legacyCompanyId || null, client.organizationId, scopedProjectUserId]
    ),
    listRows(
      `SELECT
         t.id,
         t.organization_id AS "organizationId",
         t.client_id AS "clientId",
         c.company AS "clientName",
         t.product_id AS "productId",
         p.name AS "productName",
         t.project_id AS "projectId",
         t.requester_id AS "requesterId",
         requester.name AS "requesterName",
         t.assigned_to AS "assignedTo",
         assignee.name AS "assignedToName",
         t.title,
         t.description,
         t.category,
         t.priority,
         t.status,
         t.sla_due_at AS "slaDueAt",
         t.first_response_at AS "firstResponseAt",
         t.resolved_at AS "resolvedAt",
         t.closed_at AS "closedAt",
         t.recurrence_count AS "recurrenceCount",
         t.satisfaction_rating AS "satisfactionRating",
         t.metadata,
         t.created_at AS "createdAt",
         t.updated_at AS "updatedAt"
       FROM support_tickets t
       LEFT JOIN clients c ON c.id = t.client_id
       LEFT JOIN products p ON p.id = t.product_id
       LEFT JOIN users requester ON requester.id = t.requester_id
       LEFT JOIN users assignee ON assignee.id = t.assigned_to
       WHERE t.client_id = $1 AND t.organization_id = $2
         AND ($3::uuid IS NULL OR t.project_id IS NULL OR EXISTS (SELECT 1 FROM project_memberships pm WHERE pm.organization_id=t.organization_id AND pm.project_id=t.project_id AND pm.user_id=$3))
       ORDER BY t.created_at DESC`,
      [req.params.id, client.organizationId, scopedProjectUserId]
    ),
    listRows(
      `SELECT id, organization_id AS "organizationId", client_id AS "clientId", project_id AS "projectId",
              consultant_id AS "consultantId", module_name AS "moduleName", training_date AS "trainingDate",
              duration_hours AS "durationHours", participants, material_url AS "materialUrl",
              recording_url AS "recordingUrl", status, created_at AS "createdAt", updated_at AS "updatedAt"
       FROM trainings tr
       WHERE tr.client_id = $1 AND tr.organization_id=$2
         AND ($3::uuid IS NULL OR tr.project_id IS NULL OR EXISTS (SELECT 1 FROM project_memberships pm WHERE pm.organization_id=tr.organization_id AND pm.project_id=tr.project_id AND pm.user_id=$3))
       ORDER BY training_date DESC`,
      [req.params.id, client.organizationId, scopedProjectUserId]
    ),
    documentScope ? listRows(
      `SELECT id, organization_id AS "organizationId", client_id AS "clientId", project_id AS "projectId",
              uploaded_by AS "uploadedBy", title, category, file_name AS "fileName", file_url AS "fileUrl",
              mime_type AS "mimeType", file_size AS "fileSize", is_client_visible AS "isClientVisible",
              1 AS "versionNumber", 'pending' AS "approvalStatus", metadata, created_at AS "createdAt"
       FROM documents d
       WHERE client_id = $1 AND organization_id = $2
         AND ($3::uuid IS NULL OR EXISTS (SELECT 1 FROM project_memberships pm WHERE pm.organization_id=d.organization_id AND pm.project_id=d.project_id AND pm.user_id=$3))
       ORDER BY created_at DESC`,
      [req.params.id,client.organizationId,documentScope.scopedUserId]
    ) : Promise.resolve([]),
    listRows(
      `SELECT
         a.id,
         a.organization_id AS "organizationId",
         a.client_id AS "clientId",
         c.company AS "clientName",
         a.owner_id AS "ownerId",
         u.name AS "ownerName",
         a.title,
         a.description,
         a.action_type AS "actionType",
         a.status,
         a.due_date AS "dueDate",
         a.completed_at AS "completedAt",
         a.health_signal AS "healthSignal",
         a.metadata,
         a.created_at AS "createdAt",
         a.updated_at AS "updatedAt"
       FROM customer_success_actions a
       LEFT JOIN clients c ON c.id = a.client_id
       LEFT JOIN users u ON u.id = a.owner_id
       WHERE a.client_id = $1
       ORDER BY a.created_at DESC`,
      [req.params.id]
    ),
    listRows(
      `SELECT
         a.id,
         a.organization_id AS "organizationId",
         a.client_id AS "clientId",
         a.product_id AS "productId",
         p.name AS "productName",
         a.project_id AS "projectId",
         pr.name AS "projectName",
         a.ticket_id AS "ticketId",
         a.title,
         a.summary,
         a.root_cause AS "rootCause",
         a.solution,
         a.procedure_steps AS "procedureSteps",
         a.category,
         a.status,
         a.visibility,
         a.created_by AS "createdBy",
         a.metadata,
         a.created_at AS "createdAt",
         a.updated_at AS "updatedAt"
       FROM knowledge_articles a
       LEFT JOIN products p ON p.id = a.product_id
       LEFT JOIN projects pr ON pr.id = a.project_id
       WHERE a.client_id = $1 AND a.organization_id = $2
         AND ($3::uuid IS NULL OR a.project_id IS NULL OR EXISTS (SELECT 1 FROM project_memberships pm WHERE pm.organization_id=a.organization_id AND pm.project_id=a.project_id AND pm.user_id=$3))
       ORDER BY a.updated_at DESC`,
      [req.params.id, client.organizationId, scopedProjectUserId]
    ),
  ]);

  const now = Date.now();
  const openTickets = supportTickets.filter((ticket: any) => !['resolved', 'closed'].includes(ticket.status));
  const resolvedTickets = supportTickets.filter((ticket: any) => ['resolved', 'closed'].includes(ticket.status)).slice(0, 10);
  const overdueSla = openTickets.filter((ticket: any) => ticket.slaDueAt && new Date(ticket.slaDueAt).getTime() < now).length;
  const criticalOpen = openTickets.filter((ticket: any) => ticket.priority === 'critical').length;
  const delayedProjects = projects.filter((project: any) => {
    if (project.status === 'delayed') return true;
    if (!project.forecastDate) return false;
    return new Date(project.forecastDate).getTime() < now && project.status !== 'completed';
  }).length;
  const completedTrainings = trainings.filter((training: any) => training.status === 'completed').length;
  const openCsActions = csActions.filter((action: any) => !['completed', 'cancelled'].includes(action.status)).length;
  const healthScore = Math.max(
    0,
    Math.min(
      100,
      Math.round(100 - openTickets.length * 4 - overdueSla * 12 - criticalOpen * 10 - delayedProjects * 10 - openCsActions * 3 + completedTrainings * 2)
    )
  );
  const classification = healthScore < 55 ? 'critico' : healthScore < 75 ? 'atencao' : 'saudavel';
  const signals = [
    `${openTickets.length} chamados abertos`,
    `${overdueSla} SLA vencidos`,
    `${delayedProjects} projetos atrasados`,
    `${completedTrainings} treinamentos concluídos`,
    `${knowledgeArticles.length} artigos vinculados`,
  ];

  const timeline = [
    ...projects.map((project: any) => ({
      id: `project-${project.id}`,
      type: 'project' as const,
      title: project.name,
      description: `Projeto ${project.status} - ${Math.round(Number(project.progressPercentual || 0))}%`,
      occurredAt: project.forecastDate || new Date().toISOString(),
    })),
    ...supportTickets.slice(0, 12).map((ticket: any) => ({
      id: `ticket-${ticket.id}`,
      type: 'support' as const,
      title: ticket.title,
      description: `Chamado ${ticket.status} - prioridade ${ticket.priority}`,
      occurredAt: ticket.updatedAt || ticket.createdAt,
    })),
    ...trainings.slice(0, 8).map((training: any) => ({
      id: `training-${training.id}`,
      type: 'training' as const,
      title: training.moduleName,
      description: `Treinamento ${training.status}`,
      occurredAt: training.trainingDate,
    })),
    ...documents.slice(0, 8).map((document: any) => ({
      id: `document-${document.id}`,
      type: 'document' as const,
      title: document.title,
      description: document.category,
      occurredAt: document.createdAt,
    })),
    ...csActions.slice(0, 8).map((action: any) => ({
      id: `cs-${action.id}`,
      type: 'cs' as const,
      title: action.title,
      description: action.healthSignal || action.actionType,
      occurredAt: action.updatedAt || action.createdAt,
    })),
    ...knowledgeArticles.slice(0, 8).map((article: any) => ({
      id: `knowledge-${article.id}`,
      type: 'knowledge' as const,
      title: article.title,
      description: article.status,
      occurredAt: article.updatedAt || article.createdAt,
    })),
  ].sort((left, right) => new Date(right.occurredAt).getTime() - new Date(left.occurredAt).getTime()).slice(0, 25);

  res.json({
    client,
    products,
    projects,
    support: {
      openTickets,
      resolvedTickets,
      overdueSla,
      criticalOpen,
    },
    trainings,
    documents,
    customerSuccess: {
      healthScore,
      classification,
      actions: csActions,
      signals,
    },
    knowledgeArticles,
    timeline,
  });
}));

router.get('/organizations/:id/customer-health', legacyOrganizationGuard('organization'), asyncHandler(async (req, res) => {
  const organizationId = String(req.params.id);
  const membership = await requireTenantPermission(req as AuthenticatedRequest, res, organizationId, ['customer_success:view', 'clients:view'], 'Sem permissao para visualizar health score');
  if (!membership) return;

  const [
    clientResult,
    supportResult,
    projectResult,
    trainingResult,
    csActionResult,
    productResult,
  ] = await Promise.all([
    query(
      `SELECT
         id,
         organization_id AS "organizationId",
         legacy_company_id AS "legacyCompanyId",
         company,
         cnpj,
         segment,
         implanted_system AS "implantedSystem",
         responsible_name AS "responsibleName",
         phone,
         email,
         status,
         metadata,
         created_at AS "createdAt",
         updated_at AS "updatedAt"
       FROM clients
       WHERE organization_id = $1
       ORDER BY company ASC`,
      [organizationId]
    ),
    query(
      `SELECT
         client_id AS "clientId",
         COUNT(*) FILTER (WHERE status NOT IN ('resolved', 'closed'))::int AS "openTickets",
         COUNT(*) FILTER (WHERE status NOT IN ('resolved', 'closed') AND priority = 'critical')::int AS "criticalTickets",
         COUNT(*) FILTER (WHERE status NOT IN ('resolved', 'closed') AND sla_due_at IS NOT NULL AND sla_due_at < NOW())::int AS "overdueSla",
         COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '30 days')::int AS "tickets30d",
         COUNT(DISTINCT product_id) FILTER (WHERE product_id IS NOT NULL)::int AS "productCount"
       FROM support_tickets t
       WHERE organization_id = $1 AND client_id IS NOT NULL
         AND ($2::uuid IS NULL OR t.project_id IS NULL OR EXISTS (SELECT 1 FROM project_memberships pm WHERE pm.organization_id=t.organization_id AND pm.project_id=t.project_id AND pm.user_id=$2))
       GROUP BY client_id`,
      [organizationId, membership.role === 'consultor' ? (req as AuthenticatedRequest).user.id : null]
    ),
    query(
      `SELECT
         c.id AS "clientId",
         COUNT(*) FILTER (WHERE p.status <> 'completed')::int AS "activeProjects",
         COUNT(*) FILTER (
           WHERE p.status = 'delayed'
              OR (p.forecast_date IS NOT NULL AND p.forecast_date < CURRENT_DATE AND p.status <> 'completed')
         )::int AS "delayedProjects"
       FROM clients c JOIN projects p ON p.client_id=c.legacy_company_id AND p.organization_id=c.organization_id
       WHERE c.organization_id = $1
         AND ($2::uuid IS NULL OR EXISTS (SELECT 1 FROM project_memberships pm WHERE pm.organization_id=p.organization_id AND pm.project_id=p.id AND pm.user_id=$2))
       GROUP BY c.id`,
      [organizationId, membership.role === 'consultor' ? (req as AuthenticatedRequest).user.id : null]
    ),
    query(
      `SELECT
         client_id AS "clientId",
         COUNT(*) FILTER (WHERE status = 'completed')::int AS "completedTrainings",
         COUNT(*) FILTER (WHERE training_date >= CURRENT_DATE - INTERVAL '90 days')::int AS "recentTrainings"
       FROM trainings t
       WHERE organization_id = $1 AND client_id IS NOT NULL
         AND ($2::uuid IS NULL OR t.project_id IS NULL OR EXISTS (SELECT 1 FROM project_memberships pm WHERE pm.organization_id=t.organization_id AND pm.project_id=t.project_id AND pm.user_id=$2))
       GROUP BY client_id`,
      [organizationId, membership.role === 'consultor' ? (req as AuthenticatedRequest).user.id : null]
    ),
    query(
      `SELECT
         client_id AS "clientId",
         COUNT(*) FILTER (WHERE status IN ('open', 'in_progress'))::int AS "openCsActions",
         COUNT(*) FILTER (WHERE status IN ('open', 'in_progress') AND health_signal IN ('critico', 'critical', 'churn', 'risco'))::int AS "criticalSignals"
       FROM customer_success_actions
       WHERE organization_id = $1 AND client_id IS NOT NULL
       GROUP BY client_id`,
      [organizationId]
    ),
    query(
      `SELECT COUNT(*)::int AS "activeProducts"
       FROM products
       WHERE organization_id = $1 AND status = 'active'`,
      [organizationId]
    ),
  ]);

  const byClient = (rows: any[]) => new Map(rows.map((row) => [row.clientId, row]));
  const supportByClient = byClient(supportResult.rows);
  const projectByClient = byClient(projectResult.rows);
  const trainingByClient = byClient(trainingResult.rows);
  const csByClient = byClient(csActionResult.rows);
  const activeProducts = Number(productResult.rows[0]?.activeProducts || 0);
  const now = Date.now();
  const dayMs = 1000 * 60 * 60 * 24;
  const clamp = (value: number) => Math.max(0, Math.min(100, Math.round(value)));

  const clients = clientResult.rows.map((client) => {
    const support = supportByClient.get(client.id) || {};
    const project = projectByClient.get(client.id) || {};
    const training = trainingByClient.get(client.id) || {};
    const cs = csByClient.get(client.id) || {};
    const metadata = client.metadata || {};
    const nps = metadata.nps === undefined ? undefined : Number(metadata.nps);
    const lastAccessAt = metadata.lastAccessAt || metadata.last_access_at || metadata.ultimoAcesso || metadata.ultimo_acesso;
    const monthlyActiveUsers = metadata.monthlyActiveUsers === undefined ? undefined : Number(metadata.monthlyActiveUsers);
    const contractValue = metadata.contractValue === undefined ? undefined : Number(metadata.contractValue);
    const daysWithoutAccess = lastAccessAt ? Math.max(0, Math.floor((now - new Date(String(lastAccessAt)).getTime()) / dayMs)) : null;
    const openTickets = Number(support.openTickets || 0);
    const overdueSla = Number(support.overdueSla || 0);
    const criticalTickets = Number(support.criticalTickets || 0);
    const tickets30d = Number(support.tickets30d || 0);
    const productCount = Number(support.productCount || 0);
    const delayedProjects = Number(project.delayedProjects || 0);
    const completedTrainings = Number(training.completedTrainings || 0);
    const recentTrainings = Number(training.recentTrainings || 0);
    const openCsActions = Number(cs.openCsActions || 0);
    const criticalSignals = Number(cs.criticalSignals || 0);
    const accessPenalty = daysWithoutAccess === null ? 8 : daysWithoutAccess > 45 ? 18 : daysWithoutAccess > 20 ? 10 : 0;
    const npsPenalty = nps === undefined ? 0 : nps <= 6 ? 18 : nps <= 8 ? 6 : -4;
    const usageBoost = monthlyActiveUsers === undefined ? 0 : monthlyActiveUsers >= 20 ? 6 : monthlyActiveUsers >= 5 ? 2 : -8;
    const healthScore = clamp(
      100 -
        openTickets * 4 -
        overdueSla * 12 -
        criticalTickets * 12 -
        delayedProjects * 10 -
        openCsActions * 3 -
        criticalSignals * 10 -
        accessPenalty -
        npsPenalty +
        completedTrainings * 2 +
        recentTrainings * 2 +
        usageBoost
    );
    const classification = healthScore < 55 ? 'critico' as const : healthScore < 75 ? 'atencao' as const : 'saudavel' as const;
    const churnRisk = clamp(
      100 - healthScore + overdueSla * 8 + criticalTickets * 8 + criticalSignals * 10 + (nps !== undefined && nps <= 6 ? 14 : 0) + (daysWithoutAccess !== null && daysWithoutAccess > 45 ? 16 : 0)
    );
    const churnRiskLevel = churnRisk >= 80 ? 'critical' as const : churnRisk >= 60 ? 'high' as const : churnRisk >= 35 ? 'medium' as const : 'low' as const;
    const upsellScore = clamp(
      healthScore * 0.55 +
        (nps !== undefined && nps >= 9 ? 18 : nps !== undefined && nps >= 8 ? 10 : 0) +
        (monthlyActiveUsers !== undefined && monthlyActiveUsers >= 20 ? 12 : 0) +
        (contractValue !== undefined && contractValue > 0 ? 6 : 0) -
        openTickets * 3
    );
    const crossSellScore = clamp(
      healthScore * 0.5 +
        Math.max(0, activeProducts - productCount) * 8 +
        (completedTrainings > 0 ? 8 : 0) +
        (nps !== undefined && nps >= 8 ? 8 : 0) -
        criticalTickets * 10
    );

    const signals = [
      `${openTickets} chamados abertos`,
      `${overdueSla} SLA vencidos`,
      `${criticalTickets} críticos`,
      `${delayedProjects} projetos atrasados`,
      `${completedTrainings} treinamentos concluídos`,
      nps === undefined ? 'NPS não informado' : `NPS ${nps}`,
      daysWithoutAccess === null ? 'Acesso não informado' : `${daysWithoutAccess} dias sem acesso`,
      monthlyActiveUsers === undefined ? 'Usuários ativos não informados' : `${monthlyActiveUsers} usuários ativos/mês`,
    ];

    const recommendedActions = [
      ...(churnRisk >= 60 ? [{
        title: 'Executar plano anti-churn',
        actionType: 'risk_review' as const,
        priority: churnRisk >= 80 ? 'critical' as const : 'high' as const,
        healthSignal: 'churn',
      }] : []),
      ...(overdueSla > 0 || criticalTickets > 0 ? [{
        title: 'Revisar chamados críticos e SLA',
        actionType: 'follow_up' as const,
        priority: criticalTickets > 0 ? 'critical' as const : 'high' as const,
        healthSignal: 'suporte',
      }] : []),
      ...(completedTrainings === 0 ? [{
        title: 'Agendar treinamento de adoção',
        actionType: 'training' as const,
        priority: 'medium' as const,
        healthSignal: 'adocao',
      }] : []),
      ...(upsellScore >= 75 ? [{
        title: 'Avaliar expansão de contrato',
        actionType: 'upsell' as const,
        priority: 'medium' as const,
        healthSignal: 'upsell',
      }] : []),
      ...(crossSellScore >= 75 ? [{
        title: 'Mapear módulos complementares',
        actionType: 'upsell' as const,
        priority: 'medium' as const,
        healthSignal: 'cross_sell',
      }] : []),
    ].slice(0, 5);

    return {
      client,
      healthScore,
      classification,
      churnRisk,
      churnRiskLevel,
      upsellScore,
      crossSellScore,
      nps,
      lastAccessAt: lastAccessAt ? String(lastAccessAt) : undefined,
      monthlyActiveUsers,
      contractValue,
      openTickets,
      overdueSla,
      criticalTickets,
      delayedProjects,
      completedTrainings,
      openCsActions,
      signals,
      recommendedActions,
    };
  }).sort((left, right) => left.healthScore - right.healthScore);

  const activeClients = clients.filter((item) => item.client.status === 'active').length;
  const averageHealthScore = clients.length
    ? Math.round(clients.reduce((total, item) => total + item.healthScore, 0) / clients.length)
    : null;
  const riskRadar = clients
    .filter((item) => item.churnRisk >= 35 || item.classification !== 'saudavel')
    .map((item) => ({
      clientId: item.client.id,
      clientName: item.client.company,
      title: `${item.client.company}: risco ${item.churnRiskLevel}`,
      severity: item.churnRiskLevel === 'critical' ? 'critical' as const : item.churnRiskLevel === 'high' ? 'high' as const : 'medium' as const,
      description: item.signals.slice(0, 4).join(' · '),
    }))
    .slice(0, 10);
  const opportunityRadar = clients
    .flatMap((item) => [
      ...(item.upsellScore >= 70 ? [{
        clientId: item.client.id,
        clientName: item.client.company,
        title: `${item.client.company}: expansão`,
        opportunityType: 'upsell' as const,
        score: item.upsellScore,
        description: `Health ${item.healthScore}/100 com sinais favoráveis para expansão.`,
      }] : []),
      ...(item.crossSellScore >= 70 ? [{
        clientId: item.client.id,
        clientName: item.client.company,
        title: `${item.client.company}: módulos complementares`,
        opportunityType: 'cross_sell' as const,
        score: item.crossSellScore,
        description: `Cliente usa ${item.signals.find((signal) => signal.includes('usuários ativos')) || 'produto atual'} e pode adotar novas ofertas.`,
      }] : []),
    ])
    .sort((left, right) => right.score - left.score)
    .slice(0, 10);
  const actionPlan = clients
    .flatMap((item) => item.recommendedActions.map((action) => ({
      clientId: item.client.id,
      clientName: item.client.company,
      title: action.title,
      ownerRole: action.actionType === 'training' ? 'Customer Success / Treinamento' : 'Customer Success',
      deadline: action.priority === 'critical' ? 'Hoje' : action.priority === 'high' ? 'Próximas 48h' : 'Esta semana',
      priority: action.priority,
      actionType: action.actionType,
      healthSignal: action.healthSignal,
    })))
    .slice(0, 12);

  res.json({
    organizationId,
    generatedAt: new Date().toISOString(),
    summary: {
      activeClients,
      averageHealthScore,
      healthyClients: clients.filter((item) => item.classification === 'saudavel').length,
      attentionClients: clients.filter((item) => item.classification === 'atencao').length,
      criticalClients: clients.filter((item) => item.classification === 'critico').length,
      highChurnRisk: clients.filter((item) => ['high', 'critical'].includes(item.churnRiskLevel)).length,
      upsellOpportunities: opportunityRadar.filter((item) => item.opportunityType === 'upsell').length,
      crossSellOpportunities: opportunityRadar.filter((item) => item.opportunityType === 'cross_sell').length,
      openCsActions: clients.reduce((total, item) => total + item.openCsActions, 0),
    },
    clients,
    riskRadar,
    opportunityRadar,
    actionPlan,
  });
}));

router.get('/organizations/:id/post-sales-operations', asyncHandler(async (req, res) => {
  const organizationId = String(req.params.id);
  const membership = await requireTenantPermission(
    req as AuthenticatedRequest,
    res,
    organizationId,
    ['customer_success:view', 'support:view', 'financial:view'],
    'Sem permissao para visualizar pos-vendas'
  );
  if (!membership) return;
  const canViewFinancial = canViewFinancialData(req as AuthenticatedRequest, membership);

  const [healthResult, ticketResult, lifecycleResult, moduleHotspotResult] = await Promise.all([
    query(
      `SELECT
         c.id AS "clientId",
         c.company AS "clientName",
         COALESCE(c.segment, c.metadata->>'segment', 'B2B PME') AS segment,
         c.status,
         c.metadata,
         MAX(ct.status_recorrencia) AS "recurrenceStatus",
         MAX(ct.data_renovacao) AS "renewalDate",
         SUM(COALESCE(ct.valor_mensal_recorrente, ct.value_monthly, 0)) AS "mrr",
         COUNT(t.id) FILTER (WHERE t.status NOT IN ('resolved', 'closed'))::int AS "openTickets",
         COUNT(t.id) FILTER (WHERE t.status NOT IN ('resolved', 'closed') AND t.sla_due_at < NOW())::int AS "overdueSla"
       FROM clients c
       LEFT JOIN client_contracts ct ON ct.client_id = c.id AND ct.status IN ('active', 'suspended')
       LEFT JOIN support_tickets t ON t.client_id = c.id
       WHERE c.organization_id = $1
       GROUP BY c.id
       ORDER BY c.company ASC`,
      [organizationId]
    ),
    query(
      `${supportTicketSelect}
       LEFT JOIN LATERAL (
         SELECT
           COALESCE(c2.segment, c2.metadata->>'segment', 'B2B PME') AS segment,
           SUM(COALESCE(ct.valor_mensal_recorrente, ct.value_monthly, 0)) AS mrr
         FROM clients c2
         LEFT JOIN client_contracts ct ON ct.client_id = c2.id AND ct.status IN ('active', 'suspended')
         WHERE c2.id = t.client_id
         GROUP BY c2.id
       ) contract_context ON true
       WHERE t.organization_id = $1
         AND t.status NOT IN ('resolved', 'closed')
       ORDER BY
         CASE WHEN contract_context.segment = 'B2B Enterprise' THEN 0 ELSE 1 END,
         COALESCE(contract_context.mrr, 0) DESC,
         t.sla_due_at ASC NULLS LAST,
         CASE t.priority WHEN 'critical' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 ELSE 4 END
       LIMIT 80`,
      [organizationId]
    ),
    query(
      `SELECT
         c.id AS "clientId",
         c.company AS "clientName",
         COALESCE(c.segment, c.metadata->>'segment', 'B2B PME') AS segment,
         c.metadata,
         MAX(ct.data_renovacao) AS "renewalDate",
         MAX(ct.status_recorrencia) AS "recurrenceStatus",
         SUM(COALESCE(ct.valor_mensal_recorrente, ct.value_monthly, 0)) AS "mrr",
         COUNT(a.id) FILTER (WHERE a.status IN ('open', 'in_progress') AND a.action_type = 'health_check')::int AS "openAudits",
         COUNT(a.id) FILTER (WHERE a.status IN ('open', 'in_progress') AND a.action_type = 'follow_up' AND a.health_signal = 'qbr')::int AS "scheduledQbrs",
         COUNT(a.id) FILTER (WHERE a.status IN ('open', 'in_progress') AND a.action_type = 'upsell')::int AS "upsellActions"
       FROM clients c
       LEFT JOIN client_contracts ct ON ct.client_id = c.id AND ct.status IN ('active', 'suspended')
       LEFT JOIN customer_success_actions a ON a.client_id = c.id
       WHERE c.organization_id = $1
       GROUP BY c.id
       ORDER BY c.company ASC`,
      [organizationId]
    ),
    query(
      `WITH module_sources AS (
         SELECT
           COALESCE(NULLIF(t.metadata->>'failedModuleName', ''), NULLIF(t.metadata->>'failedModule', '')) AS "moduleName",
           t.id AS "ticketId",
           NULL::uuid AS "backlogItemId",
           t.client_id AS "clientId",
           t.created_at AS "lastEventAt",
           CASE WHEN t.priority IN ('critical', 'high') THEN 1 ELSE 0 END AS "criticalSignal"
         FROM support_tickets t
         WHERE t.organization_id = $1
           AND COALESCE(NULLIF(t.metadata->>'failedModuleName', ''), NULLIF(t.metadata->>'failedModule', '')) IS NOT NULL
         UNION ALL
         SELECT
           COALESCE(NULLIF(bi.metadata->>'failedModule', ''), NULLIF(bi.metadata->>'failedModuleName', '')) AS "moduleName",
           NULL::uuid AS "ticketId",
           bi.id AS "backlogItemId",
           bi.client_id AS "clientId",
           bi.created_at AS "lastEventAt",
           CASE WHEN bi.item_type = 'bug' AND (bi.impact >= 4 OR bi.urgency >= 4) THEN 1 ELSE 0 END AS "criticalSignal"
         FROM product_backlog_items bi
         WHERE bi.organization_id = $1
           AND COALESCE(NULLIF(bi.metadata->>'failedModule', ''), NULLIF(bi.metadata->>'failedModuleName', '')) IS NOT NULL
       )
       SELECT
         "moduleName",
         COUNT(DISTINCT "ticketId")::int AS "ticketCount",
         COUNT(DISTINCT "backlogItemId")::int AS "backlogCount",
         COUNT(DISTINCT "clientId") FILTER (WHERE "clientId" IS NOT NULL)::int AS "affectedClients",
         SUM("criticalSignal")::int AS "criticalSignals",
         MAX("lastEventAt") AS "lastEventAt"
       FROM module_sources
       WHERE "moduleName" IS NOT NULL
       GROUP BY "moduleName"
       ORDER BY COUNT(DISTINCT "ticketId") DESC, COUNT(DISTINCT "backlogItemId") DESC, SUM("criticalSignal") DESC
       LIMIT 12`,
      [organizationId]
    ),
  ]);

  const now = Date.now();
  const dayMs = 1000 * 60 * 60 * 24;
  const toNumber = (value: unknown, fallback = 0) => {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : fallback;
  };
  const getUsageIndex = (metadata: Record<string, any>) => {
    const usageIndex = metadata.usageIndex ?? metadata.indiceUso;
    if (usageIndex !== undefined) return Math.max(0, Math.min(100, Math.round(Number(usageIndex))));
    const activeUsers = toNumber(metadata.monthlyActiveUsers ?? metadata.activeUsers);
    const contractedUsers = toNumber(metadata.contractedUsers ?? metadata.userLimit, 0);
    if (contractedUsers > 0) return Math.max(0, Math.min(100, Math.round((activeUsers / contractedUsers) * 100)));
    return activeUsers > 0 ? 65 : 25;
  };
  const getUsageAlerts = (metadata: Record<string, any>, recurrenceStatus?: string | null) => {
    const alerts: string[] = [];
    const lastAccessAt = metadata.lastAccessAt || metadata.last_access_at || metadata.ultimoAcesso || metadata.ultimo_acesso;
    if (lastAccessAt) {
      const days = Math.floor((now - new Date(String(lastAccessAt)).getTime()) / dayMs);
      if (days >= 30) alerts.push(`${days} dias sem acesso`);
    } else {
      alerts.push('telemetria sem ultimo acesso');
    }
    if (recurrenceStatus === 'inadimplente' || metadata.financialRisk) alerts.push('inadimplente');
    const storageUse = toNumber(metadata.storageUsedGb ?? metadata.storageUsed);
    const storageLimit = toNumber(metadata.storageLimitGb ?? metadata.storageLimit);
    if (storageLimit > 0 && storageUse / storageLimit >= 0.8) alerts.push('80% do armazenamento');
    const activeUsers = toNumber(metadata.monthlyActiveUsers ?? metadata.activeUsers);
    const userLimit = toNumber(metadata.contractedUsers ?? metadata.userLimit);
    if (userLimit > 0 && activeUsers / userLimit >= 0.8) alerts.push('80% dos usuarios');
    return alerts;
  };
  const getSlaCountdown = (ticket: any) => {
    if (!ticket.slaDueAt) return null;
    const ms = new Date(ticket.slaDueAt).getTime() - now;
    const absHours = Math.abs(Math.round(ms / (1000 * 60 * 60)));
    return ms < 0 ? `vencido ha ${absHours}h` : `${absHours}h restantes`;
  };

  const healthClients = healthResult.rows.map((row) => {
    const metadata = row.metadata || {};
    const usageIndex = getUsageIndex(metadata);
    const alerts = getUsageAlerts(metadata, row.recurrenceStatus);
    return {
      clientId: row.clientId,
      clientName: row.clientName,
      segment: row.segment,
      usageIndex,
      lastAccessAt: metadata.lastAccessAt || metadata.last_access_at || metadata.ultimoAcesso || metadata.ultimo_acesso || null,
      churnAlerts: alerts,
      recurrenceStatus: row.recurrenceStatus || 'adimplente',
      mrr: canViewFinancial ? Number(row.mrr || 0) : null,
      openTickets: row.openTickets,
      overdueSla: row.overdueSla,
    };
  }).sort((left, right) => {
    const enterprise = (item: any) => item.segment === 'B2B Enterprise' ? 0 : 1;
    return enterprise(left) - enterprise(right) || right.churnAlerts.length - left.churnAlerts.length || left.usageIndex - right.usageIndex;
  });

  const supportQueue = ticketResult.rows.map((ticket) => ({
    ...ticket,
    segment: ticket.metadata?.segment || healthClients.find((client) => client.clientId === ticket.clientId)?.segment || 'B2B PME',
    slaCountdown: getSlaCountdown(ticket),
    highValue: healthClients.find((client) => client.clientId === ticket.clientId)?.segment === 'B2B Enterprise',
  }));

  const lifecycle = lifecycleResult.rows.map((row) => {
    const metadata = row.metadata || {};
    const alerts = getUsageAlerts(metadata, row.recurrenceStatus);
    return {
      clientId: row.clientId,
      clientName: row.clientName,
      segment: row.segment,
      renewalDate: row.renewalDate,
      recurrenceStatus: row.recurrenceStatus || 'adimplente',
      mrr: canViewFinancial ? Number(row.mrr || 0) : null,
      openAudits: row.openAudits,
      scheduledQbrs: row.scheduledQbrs,
      upsellActions: row.upsellActions,
      storageUsagePercent: toNumber(metadata.storageLimitGb ?? metadata.storageLimit) > 0
        ? Math.round((toNumber(metadata.storageUsedGb ?? metadata.storageUsed) / toNumber(metadata.storageLimitGb ?? metadata.storageLimit)) * 100)
        : null,
      userUsagePercent: toNumber(metadata.contractedUsers ?? metadata.userLimit) > 0
        ? Math.round((toNumber(metadata.monthlyActiveUsers ?? metadata.activeUsers) / toNumber(metadata.contractedUsers ?? metadata.userLimit)) * 100)
        : null,
      expansionAlerts: alerts.filter((alert) => alert.includes('80%')),
    };
  }).sort((left, right) => Number(Boolean(right.expansionAlerts.length)) - Number(Boolean(left.expansionAlerts.length)));

  res.json({
    organizationId,
    generatedAt: new Date().toISOString(),
    canViewFinancial,
    summary: {
      monitoredClients: healthClients.length,
      financialRiskClients: healthClients.filter((client) => client.recurrenceStatus === 'inadimplente' || client.churnAlerts.includes('inadimplente')).length,
      enterpriseTickets: supportQueue.filter((ticket) => ticket.highValue).length,
      overdueSla: supportQueue.filter((ticket) => ticket.slaDueAt && new Date(ticket.slaDueAt).getTime() < now).length,
      upsellAlerts: lifecycle.reduce((total, client) => total + client.expansionAlerts.length + Number(client.upsellActions || 0), 0),
      mrr: canViewFinancial ? healthClients.reduce((total, client) => total + Number(client.mrr || 0), 0) : null,
    },
    healthClients,
    supportQueue,
    lifecycle,
    moduleHotspots: moduleHotspotResult.rows.map((row) => ({
      moduleName: row.moduleName,
      ticketCount: row.ticketCount,
      backlogCount: row.backlogCount,
      affectedClients: row.affectedClients,
      criticalSignals: row.criticalSignals,
      lastEventAt: row.lastEventAt,
    })),
  });
}));

router.get('/methodologies', asyncHandler(async (req, res) => {
  const organizationId = String(req.query.organizationId || req.organizationId || '');
  if (organizationId) {
    const membership = await requireTenantPermission(req as AuthenticatedRequest, res, organizationId, 'methodologies:view', 'Sem permissao para visualizar metodologias');
    if (!membership) return;
  }
  const rows = await listRows(
    `SELECT
       m.id,
       m.organization_id AS "organizationId",
       m.name,
       m.description,
       m.is_default AS "isDefault",
       m.created_by AS "createdBy",
       m.created_at AS "createdAt",
       m.updated_at AS "updatedAt",
       COALESCE(json_agg(json_build_object(
         'id', p.id,
         'methodologyId', p.methodology_id,
         'organizationId', p.organization_id,
         'name', p.name,
         'description', p.description,
         'phaseOrder', p.phase_order,
         'guideSteps', p.guide_steps,
         'checklistTemplate', p.checklist_template,
         'trainingTemplate', p.training_template,
         'createdAt', p.created_at
       ) ORDER BY p.phase_order) FILTER (WHERE p.id IS NOT NULL), '[]'::json) AS phases
     FROM implementation_methodologies m
     LEFT JOIN methodology_phases p ON p.methodology_id = m.id
     WHERE ($1::uuid IS NULL OR m.organization_id = $1::uuid)
     GROUP BY m.id
     ORDER BY m.is_default DESC, m.name ASC`,
    [organizationId || null]
  );

  res.json(rows);
}));

router.post('/methodologies', asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  const organizationId = body.organizationId || req.organizationId;
  if (!organizationId || !body.name) {
    badRequest(res, 'organizationId e name sao obrigatorios');
    return;
  }
  const membership = await requireTenantPermission(req as AuthenticatedRequest, res, organizationId, 'methodologies:view', 'Sem permissao para criar metodologias');
  if (!membership) return;

  const { rows } = await query(
    `INSERT INTO implementation_methodologies (id, organization_id, name, description, is_default, created_by)
     VALUES ($1, $2, $3, $4, COALESCE($5, false), $6)
     RETURNING id, organization_id AS "organizationId", name, description, is_default AS "isDefault",
               created_by AS "createdBy", created_at AS "createdAt", updated_at AS "updatedAt"`,
    [randomUUID(), organizationId, body.name, body.description || null, body.isDefault || false, getUser(req as AuthenticatedRequest)?.id || null]
  );

  res.status(201).json({ ...rows[0], phases: [] });
}));

router.get('/templates', asyncHandler(async (req, res) => {
  const organizationId = String(req.query.organizationId || req.organizationId || '');
  if (!organizationId) { badRequest(res, 'organizationId e obrigatorio.'); return; }
  const membership = await requireTenantPermission(req as AuthenticatedRequest, res, organizationId, 'templates:view', 'Sem permissao para visualizar templates');
  if (!membership) return;
  if ((req as AuthenticatedRequest).user.role === 'client_director' || membership.role === 'cliente') { forbidden(res, 'Clientes devem usar o portal.'); return; }
  const rows = await listRows(
    `SELECT
       t.id,
       t.organization_id AS "organizationId",
       t.methodology_id AS "methodologyId",
       t.name,
       t.category,
       t.description,
       t.system_name AS "systemName",
       t.is_active AS "isActive",
       t.created_by AS "createdBy",
       t.created_at AS "createdAt",
       t.updated_at AS "updatedAt",
       COALESCE(json_agg(json_build_object(
         'id', tt.id,
         'templateId', tt.template_id,
         'methodologyPhaseId', tt.methodology_phase_id,
         'organizationId', tt.organization_id,
         'phaseName', tt.phase_name,
         'title', tt.title,
         'description', tt.description,
         'priority', tt.priority,
         'trainingPayload', tt.training_payload,
         'checklistPayload', tt.checklist_payload,
         'estimatedHours', tt.estimated_hours,
         'sequence', tt.sequence,
         'createdAt', tt.created_at
       ) ORDER BY tt.sequence) FILTER (WHERE tt.id IS NOT NULL), '[]'::json) AS tasks
     FROM implementation_templates t
     LEFT JOIN template_phase_tasks tt ON tt.template_id = t.id AND tt.organization_id = t.organization_id
     WHERE t.organization_id = $1::uuid
     GROUP BY t.id
     ORDER BY t.created_at DESC`,
    [organizationId]
  );

  res.json(rows);
}));

router.post('/templates', asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  const organizationId = String(body.organizationId || req.organizationId || '');
  if (!organizationId) { badRequest(res, 'organizationId e obrigatorio'); return; }
  const membership = await requireTenantPermission(req as AuthenticatedRequest, res, organizationId, 'templates:view', 'Sem permissao para criar templates');
  if (!membership) return;
  if ((req as AuthenticatedRequest).user.role === 'client_director' || !['admin','gestor'].includes(String(membership.role))) {
    forbidden(res, 'Somente gestor ou administrador pode criar templates.'); return;
  }
  const created = await transaction(db => createTemplateWithTasks(db, organizationId, (req as AuthenticatedRequest).user.id, body));
  res.status(201).json(created);
}));

router.get('/products', asyncHandler(async (req, res) => {
  const organizationId = String(req.query.organizationId || req.organizationId || '');
  const actor=(req as AuthenticatedRequest).user;
  if (!await hasProductAccess(actor.id,organizationId)) { forbidden(res,'Sem acesso ao catálogo de produtos.'); return; }
  const rows = await listRows(
    `SELECT
       p.id,
       p.organization_id AS "organizationId",
       p.name,
       p.code,
       p.version,
       p.description,
       p.status,
       p.technical_requirements AS "technicalRequirements",
       p.implementation_checklist AS "implementationChecklist",
       p.training_checklist AS "trainingChecklist",
       p.standard_documents AS "standardDocuments",
       p.support_sla_hours AS "supportSlaHours",
       p.responsible_user_id AS "responsibleUserId",
       p.metadata,
       p.created_at AS "createdAt",
       p.updated_at AS "updatedAt",
       COALESCE(json_agg(json_build_object(
         'id', pm.id,
         'organizationId', pm.organization_id,
         'productId', pm.product_id,
         'name', pm.name,
         'description', pm.description,
         'moduleOrder', pm.module_order,
         'isRequired', pm.is_required,
         'metadata', pm.metadata,
         'createdAt', pm.created_at
       ) ORDER BY pm.module_order, pm.name) FILTER (WHERE pm.id IS NOT NULL), '[]'::json) AS modules
       ,
       COALESCE(backlog.items, '[]'::jsonb) AS "backlogItems",
       COALESCE(releases.items, '[]'::jsonb) AS releases
     FROM products p
     LEFT JOIN product_modules pm ON pm.product_id = p.id AND pm.organization_id=p.organization_id
     LEFT JOIN LATERAL (
       SELECT jsonb_agg(jsonb_build_object(
         'id', bi.id,
         'organizationId', bi.organization_id,
         'productId', bi.product_id,
         'productName', p.name,
         'clientId', bi.client_id,
         'clientName', c.company,
         'projectId', bi.project_id,
         'sourceTicketId', bi.source_ticket_id,
         'title', bi.title,
         'description', bi.description,
         'itemType', bi.item_type,
         'origin', bi.origin,
         'status', bi.status,
         'impact', bi.impact,
         'urgency', bi.urgency,
         'roi', bi.roi,
         'estimateHours', bi.estimate_hours,
         'priorityScore', bi.priority_score,
         'responsibleUserId', bi.responsible_user_id,
         'targetReleaseId', bi.target_release_id,
         'metadata', bi.metadata,
         'createdBy', bi.created_by,
         'createdAt', bi.created_at,
         'updatedAt', bi.updated_at
       ) ORDER BY bi.priority_score DESC, bi.created_at DESC) AS items
       FROM product_backlog_items bi
       LEFT JOIN clients c ON c.id = bi.client_id AND c.organization_id=bi.organization_id
       WHERE bi.product_id = p.id AND bi.organization_id=p.organization_id AND ${backlogItemAllowed('bi','$2')}
     ) backlog ON true
     LEFT JOIN LATERAL (
       SELECT jsonb_agg(jsonb_build_object(
         'id', r.id,
         'organizationId', r.organization_id,
         'productId', r.product_id,
         'productName', p.name,
         'version', r.version,
         'title', r.title,
         'description', r.description,
         'releaseDate', r.release_date,
         'status', r.status,
         'releaseNotes', r.release_notes,
         'communication', r.communication,
         'trainingRequired', r.training_required,
         'createdBy', r.created_by,
         'metadata', r.metadata,
         'createdAt', r.created_at,
         'updatedAt', r.updated_at
       ) ORDER BY r.release_date DESC NULLS LAST, r.created_at DESC) AS items
       FROM product_releases r
       WHERE r.product_id = p.id AND r.organization_id=p.organization_id AND ${productManagementAllowed('p.organization_id','$2')}
     ) releases ON true
     WHERE p.organization_id = $1::uuid AND ${productIdentityAllowed('p.organization_id','$2')}
     GROUP BY p.id, backlog.items, releases.items
     ORDER BY p.name ASC`,
    [organizationId, actor.id]
  );

  res.json(rows);
}));

router.post('/products', asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  const organizationId = body.organizationId || req.organizationId;
  if (!organizationId || !body.name) {
    badRequest(res, 'organizationId e name sao obrigatorios');
    return;
  }
  const membership = await requireTenantPermission(
    req as AuthenticatedRequest,
    res,
    organizationId,
    'products:view',
    'Sem permissao para gerenciar produtos'
  );
  if (!membership) return;

  const code = body.code || String(body.name).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const rows = await listRows(
    `INSERT INTO products (
       id, organization_id, name, code, version, description, status, technical_requirements,
       implementation_checklist, training_checklist, standard_documents, support_sla_hours,
       responsible_user_id, metadata
     )
     VALUES ($1, $2, $3, $4, $5, $6, COALESCE($7, 'active'), COALESCE($8::jsonb, '[]'::jsonb),
             COALESCE($9::jsonb, '[]'::jsonb), COALESCE($10::jsonb, '[]'::jsonb),
             COALESCE($11::jsonb, '[]'::jsonb), COALESCE($12, 24), $13, COALESCE($14::jsonb, '{}'::jsonb))
     ON CONFLICT (organization_id, code) DO UPDATE
     SET name = EXCLUDED.name,
         version = EXCLUDED.version,
         description = EXCLUDED.description,
         status = EXCLUDED.status,
         technical_requirements = EXCLUDED.technical_requirements,
         implementation_checklist = EXCLUDED.implementation_checklist,
         training_checklist = EXCLUDED.training_checklist,
         standard_documents = EXCLUDED.standard_documents,
         support_sla_hours = EXCLUDED.support_sla_hours,
         responsible_user_id = EXCLUDED.responsible_user_id,
         metadata = EXCLUDED.metadata,
         updated_at = NOW()
     RETURNING id, organization_id AS "organizationId", name, code, version, description, status,
               technical_requirements AS "technicalRequirements",
               implementation_checklist AS "implementationChecklist",
               training_checklist AS "trainingChecklist",
               standard_documents AS "standardDocuments",
               support_sla_hours AS "supportSlaHours",
               responsible_user_id AS "responsibleUserId",
               metadata, created_at AS "createdAt", updated_at AS "updatedAt"`,
    [
      randomUUID(),
      organizationId,
      body.name,
      code,
      body.version || null,
      body.description || null,
      body.status || null,
      JSON.stringify(body.technicalRequirements || []),
      JSON.stringify(body.implementationChecklist || []),
      JSON.stringify(body.trainingChecklist || []),
      JSON.stringify(body.standardDocuments || []),
      body.supportSlaHours || 24,
      body.responsibleUserId || null,
      JSON.stringify(body.metadata || {}),
    ]
  );

  res.status(201).json({ ...rows[0], modules: [] });
}));

router.post('/products/:id/modules', asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  if (!body.name) {
    badRequest(res, 'name obrigatorio');
    return;
  }

  const { rows: productRows } = await query('SELECT organization_id FROM products WHERE id = $1 LIMIT 1', [req.params.id]);
  const organizationId = productRows[0]?.organization_id || req.organizationId;
  const membership = await requireTenantPermission(
    req as AuthenticatedRequest,
    res,
    organizationId,
    'products:view',
    'Sem permissao para gerenciar modulos de produto'
  );
  if (!membership) return;
  const rows = await listRows(
    `INSERT INTO product_modules (id, organization_id, product_id, name, description, module_order, is_required, metadata)
     VALUES ($1, $2, $3, $4, $5, COALESCE($6, 0), COALESCE($7, true), COALESCE($8::jsonb, '{}'::jsonb))
     RETURNING id, organization_id AS "organizationId", product_id AS "productId", name, description,
               module_order AS "moduleOrder", is_required AS "isRequired", metadata, created_at AS "createdAt"`,
    [
      randomUUID(),
      organizationId,
      req.params.id,
      body.name,
      body.description || null,
      body.moduleOrder || 0,
      body.isRequired !== false,
      JSON.stringify(body.metadata || {}),
    ]
  );

  res.status(201).json(rows[0]);
}));

router.post('/products/:id/backlog', asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  if (body.status==='production') {res.status(409).json({success:false,code:'PRODUCTION_TRANSITION_UNAVAILABLE',message:'A conclusão em produção está indisponível até existir validação verificável.'});return;}
  if (!body.title) {
    badRequest(res, 'title obrigatorio');
    return;
  }

  const actor=(req as AuthenticatedRequest).user;
  if (!z.string().uuid().safeParse(req.params.id).success) {badRequest(res,'Produto inválido.');return;}
  if (body.sourceTicketId || body.origin==='support') {res.status(409).json({success:false,code:'USE_SUPPORT_HANDOFF',message:'Para vincular suporte, use o encaminhamento do chamado.'});return;}
  for (const value of [body.clientId,body.projectId,body.responsibleUserId,body.targetReleaseId]) if (value && !z.string().uuid().safeParse(value).success) {badRequest(res,'Referência inválida.');return;}
  const {rows: productRows}=await query('SELECT organization_id,name FROM products WHERE id=$1',[req.params.id]);
  const product=productRows[0];
  if (!product || !await hasProductAccess(actor.id,product.organization_id)) {res.status(404).json({error:'Produto não encontrado.'});return;}
  const organizationId=product.organization_id;

  const impact = Number(body.impact || 3);
  const urgency = Number(body.urgency || 3);
  const roi = Number(body.roi || 3);
  const priorityScore = Math.max(0, Math.min(100, Math.round((impact * 0.4 + urgency * 0.35 + roi * 0.25) * 20)));

  const rows = await listRows(
    `INSERT INTO product_backlog_items (
       id, organization_id, product_id, client_id, project_id, source_ticket_id, title, description,
       item_type, origin, status, impact, urgency, roi, estimate_hours, priority_score,
       responsible_user_id, target_release_id, metadata, created_by
     )
     SELECT
       $1, $2, p.id, $4, $5, $6::uuid, $7, $8, COALESCE($9, 'improvement'), COALESCE($10, 'internal'),
       COALESCE($11, 'backlog'), $12, $13, $14, COALESCE($15, 0), $16, $17, $18, COALESCE($19::jsonb, '{}'::jsonb), $20
     FROM products p CROSS JOIN LATERAL (SELECT p.organization_id,$5::uuid AS project_id,NULL::uuid AS source_ticket_id) bi
     WHERE p.id=$3 AND p.organization_id=$2 AND ${backlogItemAllowed('bi','$20')}
       AND ($4::uuid IS NULL OR EXISTS (SELECT 1 FROM clients c WHERE c.id=$4 AND c.organization_id=$2))
       AND ($5::uuid IS NULL OR EXISTS (SELECT 1 FROM projects pr WHERE pr.id=$5 AND pr.organization_id=$2))
       AND ($4::uuid IS NULL OR $5::uuid IS NULL OR EXISTS (SELECT 1 FROM clients c JOIN projects pr ON pr.organization_id=c.organization_id AND pr.client_id=c.legacy_company_id WHERE c.id=$4 AND pr.id=$5 AND c.organization_id=$2))
       AND ($18::uuid IS NULL OR EXISTS (SELECT 1 FROM product_releases r WHERE r.id=$18 AND r.organization_id=$2 AND r.product_id=p.id))
       AND ($17::uuid IS NULL OR EXISTS (SELECT 1 FROM organization_memberships m JOIN users u ON u.id=m.user_id AND u.is_active=true AND u.role<>'client_director' WHERE m.organization_id=$2 AND m.user_id=$17 AND (m.role IN ('admin','gestor') OR (m.role IN ('consultor','desenvolvimento') AND EXISTS (SELECT 1 FROM project_memberships pm WHERE pm.organization_id=$2 AND pm.project_id=$5 AND pm.user_id=$17)))))
     RETURNING id, organization_id AS "organizationId", product_id AS "productId", client_id AS "clientId",
               project_id AS "projectId", source_ticket_id AS "sourceTicketId", title, description,
               item_type AS "itemType", origin, status, impact, urgency, roi, estimate_hours AS "estimateHours",
               priority_score AS "priorityScore", responsible_user_id AS "responsibleUserId",
               target_release_id AS "targetReleaseId", metadata, created_by AS "createdBy",
               created_at AS "createdAt", updated_at AS "updatedAt"`,
    [
      randomUUID(),
      organizationId,
      req.params.id,
      body.clientId || null,
      body.projectId || null,
      body.sourceTicketId || null,
      body.title,
      body.description || null,
      body.itemType || null,
      body.origin || null,
      body.status || null,
      impact,
      urgency,
      roi,
      body.estimateHours || 0,
      priorityScore,
      body.responsibleUserId || null,
      body.targetReleaseId || null,
      JSON.stringify(body.metadata || {}),
      getUser(req as AuthenticatedRequest)?.id || null,
    ]
  );

  if (!rows[0]) {res.status(409).json({success:false,code:'BACKLOG_REFERENCE_CONFLICT',message:'Projeto não atribuído ou referência inválida para a organização.'});return;}
  res.status(201).json({ ...rows[0], productName: product.name });
}));

router.patch('/product-backlog/:id', asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  if (body.status==='production') {res.status(409).json({success:false,code:'PRODUCTION_TRANSITION_UNAVAILABLE',message:'A conclusão em produção está indisponível até existir validação verificável.'});return;}
  const actor=(req as AuthenticatedRequest).user;
  if (!z.string().uuid().safeParse(req.params.id).success) {badRequest(res,'Item inválido.');return;}
  for (const value of [body.responsibleUserId,body.targetReleaseId]) if (value && !z.string().uuid().safeParse(value).success) {badRequest(res,'Referência inválida.');return;}

  const impact = body.impact === undefined ? null : Number(body.impact);
  const urgency = body.urgency === undefined ? null : Number(body.urgency);
  const roi = body.roi === undefined ? null : Number(body.roi);

  const { rows } = await query(
    `UPDATE product_backlog_items bi
     SET title = COALESCE($1, title),
         description = COALESCE($2, description),
         item_type = COALESCE($3, item_type),
         origin = COALESCE($4, origin),
         status = COALESCE($5, status),
         impact = COALESCE($6, impact),
         urgency = COALESCE($7, urgency),
         roi = COALESCE($8, roi),
         estimate_hours = COALESCE($9, estimate_hours),
         priority_score = ROUND((COALESCE($6, impact) * 0.4 + COALESCE($7, urgency) * 0.35 + COALESCE($8, roi) * 0.25) * 20),
         responsible_user_id = COALESCE($10, responsible_user_id),
         target_release_id = COALESCE($11, target_release_id),
         metadata = COALESCE($12::jsonb, metadata),
         updated_at = NOW()
     WHERE bi.id = $13 AND ${backlogItemAllowed('bi','$14')} AND ${backlogWriteRoleAllowed('bi.organization_id','$14')}
       AND ($4::text IS NULL OR (bi.source_ticket_id IS NULL AND $4 <> 'support') OR (bi.source_ticket_id IS NOT NULL AND $4=bi.origin))
       AND ($11::uuid IS NULL OR EXISTS (SELECT 1 FROM product_releases r WHERE r.id=$11 AND r.organization_id=bi.organization_id AND r.product_id=bi.product_id))
       AND ($10::uuid IS NULL OR EXISTS (SELECT 1 FROM organization_memberships m JOIN users u ON u.id=m.user_id AND u.is_active=true AND u.role<>'client_director'
         WHERE m.organization_id=bi.organization_id AND m.user_id=$10 AND (m.role IN ('admin','gestor') OR (m.role IN ('consultor','desenvolvimento') AND EXISTS (SELECT 1 FROM project_memberships pm WHERE pm.organization_id=bi.organization_id AND pm.project_id=bi.project_id AND pm.user_id=$10)))))
     RETURNING id, organization_id AS "organizationId", product_id AS "productId", client_id AS "clientId",
               project_id AS "projectId", source_ticket_id AS "sourceTicketId", title, description,
               item_type AS "itemType", origin, status, impact, urgency, roi, estimate_hours AS "estimateHours",
               priority_score AS "priorityScore", responsible_user_id AS "responsibleUserId",
               target_release_id AS "targetReleaseId", metadata, created_by AS "createdBy",
               created_at AS "createdAt", updated_at AS "updatedAt"`,
    [
      body.title || null,
      body.description || null,
      body.itemType || null,
      body.origin || null,
      body.status || null,
      impact,
      urgency,
      roi,
      body.estimateHours ?? null,
      body.responsibleUserId || null,
      body.targetReleaseId || null,
      body.metadata ? JSON.stringify(body.metadata) : null,
      req.params.id,
      actor.id,
    ]
  );

  if (!rows[0]) {res.status(404).json({error:'Item não encontrado ou referência não elegível.'});return;}
  res.json(rows[0]);
}));

router.post('/products/:id/releases', legacyOrganizationGuard('product'), asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  if (!body.version || !body.title) {
    badRequest(res, 'version e title sao obrigatorios');
    return;
  }

  const { rows: productRows } = await query('SELECT organization_id, name FROM products WHERE id = $1 LIMIT 1', [req.params.id]);
  const product = productRows[0];
  const organizationId = product?.organization_id || req.organizationId;
  if (!organizationId) {
    badRequest(res, 'produto sem organizacao');
    return;
  }
  const membership = await requireOrganizationAccess(req as AuthenticatedRequest, organizationId);
  if (!membership) return;

  const releaseId = randomUUID();
  const selectedBacklogIds = Array.isArray(body.backlogItemIds) ? body.backlogItemIds : [];
  const releaseNotes = body.releaseNotes || `# ${body.title}\n\nVersao ${body.version} de ${product?.name || 'produto'}.\n\n## Destaques\n- ${body.description || 'Release planejada para evolucao do produto.'}\n\n## Comunicacao\n- Revisar impactos com suporte, implantacao e customer success antes da publicacao.`;
  const communication = body.communication || `Nova versao ${body.version} de ${product?.name || 'produto'}: ${body.description || body.title}`;

  const rows = await listRows(
    `INSERT INTO product_releases (
       id, organization_id, product_id, version, title, description, release_date, status,
       release_notes, communication, training_required, created_by, metadata
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, COALESCE($8, 'planned'), $9, $10, COALESCE($11, false), $12, COALESCE($13::jsonb, '{}'::jsonb))
     ON CONFLICT (organization_id, product_id, version) DO UPDATE
     SET title = EXCLUDED.title,
         description = EXCLUDED.description,
         release_date = EXCLUDED.release_date,
         status = EXCLUDED.status,
         release_notes = EXCLUDED.release_notes,
         communication = EXCLUDED.communication,
         training_required = EXCLUDED.training_required,
         metadata = EXCLUDED.metadata,
         updated_at = NOW()
     RETURNING id, organization_id AS "organizationId", product_id AS "productId", version, title,
               description, release_date AS "releaseDate", status, release_notes AS "releaseNotes",
               communication, training_required AS "trainingRequired", created_by AS "createdBy",
               metadata, created_at AS "createdAt", updated_at AS "updatedAt"`,
    [
      releaseId,
      organizationId,
      req.params.id,
      body.version,
      body.title,
      body.description || null,
      body.releaseDate || null,
      body.status || null,
      releaseNotes,
      communication,
      body.trainingRequired || false,
      getUser(req as AuthenticatedRequest)?.id || null,
      JSON.stringify(body.metadata || {}),
    ]
  );

  if (selectedBacklogIds.length > 0) {
    await query(
      `UPDATE product_backlog_items
       SET target_release_id = $1,
           status = CASE WHEN status IN ('backlog', 'analysis', 'refinement') THEN 'approved' ELSE status END,
           updated_at = NOW()
       WHERE product_id = $2 AND id = ANY($3::uuid[])`,
      [rows[0].id, req.params.id, selectedBacklogIds]
    );
  }

  res.status(201).json({ ...rows[0], productName: product?.name });
}));

const sprintSelect = `
  SELECT
    s.id,
    s.organization_id AS "organizationId",
    s.product_id AS "productId",
    p.name AS "productName",
    s.name,
    s.goal,
    s.start_date AS "startDate",
    s.end_date AS "endDate",
    s.capacity_hours AS "capacityHours",
    s.velocity_points AS "velocityPoints",
    s.status,
    s.created_by AS "createdBy",
    s.metadata,
    s.created_at AS "createdAt",
    s.updated_at AS "updatedAt"
  FROM product_sprints s
  JOIN products p ON p.id = s.product_id
`;

const sprintItemSelect = `
  SELECT
    si.id,
    si.organization_id AS "organizationId",
    si.sprint_id AS "sprintId",
    si.backlog_item_id AS "backlogItemId",
    bi.title AS "backlogTitle",
    bi.status AS "backlogStatus",
    bi.product_id AS "productId",
    p.name AS "productName",
    bi.estimate_hours AS "estimateHours",
    si.estimate_points AS "estimatePoints",
    si.status,
    si.completed_at AS "completedAt",
    si.created_at AS "createdAt",
    si.updated_at AS "updatedAt"
  FROM product_sprint_items si
  JOIN product_backlog_items bi ON bi.id = si.backlog_item_id
  JOIN products p ON p.id = bi.product_id
`;

const roadmapSelect = `
  SELECT
    r.id,
    r.organization_id AS "organizationId",
    r.product_id AS "productId",
    p.name AS "productName",
    r.title,
    r.description,
    r.horizon,
    r.quarter,
    r.year,
    r.status,
    r.priority,
    r.target_release_id AS "targetReleaseId",
    pr.version AS "targetReleaseVersion",
    r.metadata,
    r.created_by AS "createdBy",
    r.created_at AS "createdAt",
    r.updated_at AS "updatedAt"
  FROM product_roadmap_items r
  JOIN products p ON p.id = r.product_id
  LEFT JOIN product_releases pr ON pr.id = r.target_release_id
`;

const readyBacklogSelect = `
  SELECT
    bi.id,
    bi.organization_id AS "organizationId",
    bi.product_id AS "productId",
    p.name AS "productName",
    bi.client_id AS "clientId",
    c.company AS "clientName",
    bi.project_id AS "projectId",
    bi.source_ticket_id AS "sourceTicketId",
    bi.title,
    bi.description,
    bi.item_type AS "itemType",
    bi.origin,
    bi.status,
    bi.impact,
    bi.urgency,
    bi.roi,
    bi.estimate_hours AS "estimateHours",
    bi.priority_score AS "priorityScore",
    bi.responsible_user_id AS "responsibleUserId",
    bi.target_release_id AS "targetReleaseId",
    bi.metadata,
    bi.created_by AS "createdBy",
    bi.created_at AS "createdAt",
    bi.updated_at AS "updatedAt"
  FROM product_backlog_items bi
  JOIN products p ON p.id = bi.product_id
  LEFT JOIN clients c ON c.id = bi.client_id
`;

const loadSprintById = async (sprintId: string) => {
  const { rows } = await query(`${sprintSelect} WHERE s.id = $1 LIMIT 1`, [sprintId]);
  const sprint = rows[0];
  if (!sprint) return null;
  const items = await listRows(
    `${sprintItemSelect}
     WHERE si.sprint_id = $1
     ORDER BY CASE si.status WHEN 'in_progress' THEN 1 WHEN 'planned' THEN 2 WHEN 'done' THEN 3 ELSE 4 END,
              si.created_at ASC`,
    [sprintId]
  );
  return { ...sprint, items };
};

router.get('/organizations/:id/product-planning', legacyOrganizationGuard('organization'), asyncHandler(async (req, res) => {
  const organizationId = String(req.params.id);
  const membership = await requireOrganizationAccess(req as AuthenticatedRequest, organizationId);
  if (!membership) {
    forbidden(res, 'Sem acesso a organizacao informada');
    return;
  }

  const [sprintResult, sprintItemResult, roadmapResult, backlogResult] = await Promise.all([
    query(
      `${sprintSelect}
       WHERE s.organization_id = $1
       ORDER BY
         CASE s.status WHEN 'active' THEN 1 WHEN 'planned' THEN 2 WHEN 'completed' THEN 3 ELSE 4 END,
         s.start_date DESC
       LIMIT 20`,
      [organizationId]
    ),
    query(
      `${sprintItemSelect}
       JOIN product_sprints s ON s.id = si.sprint_id
       WHERE si.organization_id = $1
       ORDER BY si.created_at ASC`,
      [organizationId]
    ),
    query(
      `${roadmapSelect}
       WHERE r.organization_id = $1
       ORDER BY r.year ASC,
                CASE r.horizon WHEN 'quarterly' THEN 1 WHEN 'semiannual' THEN 2 ELSE 3 END,
                CASE r.priority WHEN 'critical' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 ELSE 4 END,
                r.created_at DESC
       LIMIT 40`,
      [organizationId]
    ),
    query(
      `${readyBacklogSelect}
       WHERE bi.organization_id = $1
         AND bi.status IN ('refinement', 'approved', 'sprint')
         AND NOT EXISTS (
           SELECT 1 FROM product_sprint_items si
           WHERE si.backlog_item_id = bi.id
             AND si.status <> 'removed'
         )
       ORDER BY bi.priority_score DESC, bi.updated_at DESC
       LIMIT 30`,
      [organizationId]
    ),
  ]);

  const itemsBySprint = new Map<string, typeof sprintItemResult.rows>();
  sprintItemResult.rows.forEach((item) => {
    const list = itemsBySprint.get(item.sprintId) || [];
    list.push(item);
    itemsBySprint.set(item.sprintId, list);
  });

  const sprints = sprintResult.rows.map((sprint) => ({
    ...sprint,
    items: itemsBySprint.get(sprint.id) || [],
  }));
  const activeSprints = sprints.filter((sprint) => sprint.status === 'active');
  const sprintScope = activeSprints.length > 0 ? activeSprints : sprints.filter((sprint) => sprint.status === 'planned').slice(0, 2);
  const scopedItems = sprintScope.flatMap((sprint) => sprint.items).filter((item) => item.status !== 'removed');
  const committedPoints = scopedItems.reduce((total, item) => total + Number(item.estimatePoints || 0), 0);
  const completedPoints = scopedItems.filter((item) => item.status === 'done').reduce((total, item) => total + Number(item.estimatePoints || 0), 0);
  const capacityHours = sprintScope.reduce((total, sprint) => total + Number(sprint.capacityHours || 0), 0);
  const committedHours = scopedItems.reduce((total, item) => total + Number(item.estimateHours || 0), 0);
  const velocityPoints = sprints
    .filter((sprint) => sprint.status === 'completed')
    .slice(0, 4)
    .reduce((total, sprint) => total + Number(sprint.velocityPoints || 0), 0);
  const roadmapItems = roadmapResult.rows;
  const backlogReady = backlogResult.rows;

  const riskRadar = [
    ...(committedHours > capacityHours && capacityHours > 0
      ? [{
          title: 'Capacidade excedida',
          severity: 'high' as const,
          description: `Sprints selecionadas somam ${committedHours}h comprometidas para ${capacityHours}h de capacidade.`,
        }]
      : []),
    ...(activeSprints.length === 0 && sprints.some((sprint) => sprint.status === 'planned')
      ? [{
          title: 'Sprint sem ativação',
          severity: 'medium' as const,
          description: 'Há sprint planejada, mas nenhuma sprint ativa para acompanhar burndown.',
        }]
      : []),
    ...(backlogReady.length > 10
      ? [{
          title: 'Fila pronta crescendo',
          severity: 'medium' as const,
          description: `${backlogReady.length} itens refinados/aprovados ainda não entraram em sprint.`,
        }]
      : []),
    ...(roadmapItems.filter((item) => item.priority === 'critical' && item.status === 'planned').length > 0
      ? [{
          title: 'Roadmap crítico sem execução',
          severity: 'high' as const,
          description: 'Há iniciativas críticas ainda planejadas, sem início registrado.',
        }]
      : []),
  ].slice(0, 8);

  const actionPlan = [
    ...riskRadar.map((risk) => ({
      title: risk.title,
      ownerRole: risk.severity === 'high' ? 'Gestão de Produto / Desenvolvimento' : 'Product Owner',
      deadline: risk.severity === 'high' ? 'Próxima planning' : 'Próxima semana',
      priority: risk.severity,
    })),
    ...(activeSprints.length === 0
      ? [{
          title: 'Definir sprint ativa',
          ownerRole: 'Product Owner',
          deadline: 'Hoje',
          priority: 'medium' as const,
        }]
      : []),
  ].slice(0, 8);

  res.json({
    organizationId,
    generatedAt: new Date().toISOString(),
    summary: {
      activeSprints: activeSprints.length,
      capacityHours,
      committedHours,
      committedPoints,
      completedPoints,
      velocityPoints,
      burndownRemainingPoints: Math.max(0, committedPoints - completedPoints),
      backlogReadyCount: backlogReady.length,
      roadmapQuarterly: roadmapItems.filter((item) => item.horizon === 'quarterly').length,
      roadmapSemiannual: roadmapItems.filter((item) => item.horizon === 'semiannual').length,
      roadmapAnnual: roadmapItems.filter((item) => item.horizon === 'annual').length,
    },
    sprints,
    roadmapItems,
    backlogReady,
    riskRadar,
    actionPlan,
  });
}));

router.post('/products/:id/sprints', legacyOrganizationGuard('product'), asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  if (!body.name || !body.startDate || !body.endDate) {
    badRequest(res, 'name, startDate e endDate sao obrigatorios');
    return;
  }

  const { rows: productRows } = await query('SELECT organization_id FROM products WHERE id = $1 LIMIT 1', [req.params.id]);
  const product = productRows[0];
  const organizationId = product?.organization_id || req.organizationId;
  if (!organizationId) {
    badRequest(res, 'produto sem organizacao');
    return;
  }

  const membership = await requireOrganizationAccess(req as AuthenticatedRequest, organizationId);
  if (!membership) {
    forbidden(res, 'Sem acesso ao produto informado');
    return;
  }

  const { rows } = await query(
    `INSERT INTO product_sprints (
       id, organization_id, product_id, name, goal, start_date, end_date,
       capacity_hours, velocity_points, status, created_by, metadata
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, COALESCE($8, 0), COALESCE($9, 0), COALESCE($10, 'planned'), $11, COALESCE($12::jsonb, '{}'::jsonb))
     RETURNING id`,
    [
      randomUUID(),
      organizationId,
      req.params.id,
      body.name,
      body.goal || null,
      body.startDate,
      body.endDate,
      body.capacityHours ?? 0,
      body.velocityPoints ?? 0,
      body.status || null,
      getUser(req as AuthenticatedRequest)?.id || null,
      JSON.stringify(body.metadata || {}),
    ]
  );

  res.status(201).json(await loadSprintById(rows[0].id));
}));

router.patch('/product-sprints/:id', legacyOrganizationGuard('sprint'), asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  const current = await query('SELECT organization_id FROM product_sprints WHERE id = $1 LIMIT 1', [req.params.id]);
  if (!current.rows[0]) {
    res.status(404).json({ error: 'Sprint nao encontrada' });
    return;
  }

  const membership = await requireOrganizationAccess(req as AuthenticatedRequest, current.rows[0].organization_id);
  if (!membership) {
    forbidden(res, 'Sem acesso a sprint informada');
    return;
  }

  await query(
    `UPDATE product_sprints
     SET name = COALESCE($1, name),
         goal = COALESCE($2, goal),
         start_date = COALESCE($3, start_date),
         end_date = COALESCE($4, end_date),
         capacity_hours = COALESCE($5, capacity_hours),
         velocity_points = COALESCE($6, velocity_points),
         status = COALESCE($7, status),
         metadata = COALESCE($8::jsonb, metadata),
         updated_at = NOW()
     WHERE id = $9`,
    [
      body.name || null,
      body.goal || null,
      body.startDate || null,
      body.endDate || null,
      body.capacityHours ?? null,
      body.velocityPoints ?? null,
      body.status || null,
      body.metadata ? JSON.stringify(body.metadata) : null,
      req.params.id,
    ]
  );

  res.json(await loadSprintById(String(req.params.id)));
}));

router.post('/product-sprints/:id/items', legacyOrganizationGuard('sprint'), asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  if (!body.backlogItemId) {
    badRequest(res, 'backlogItemId obrigatorio');
    return;
  }

  const { rows: sprintRows } = await query(
    'SELECT id, organization_id, product_id FROM product_sprints WHERE id = $1 LIMIT 1',
    [req.params.id]
  );
  const sprint = sprintRows[0];
  if (!sprint) {
    res.status(404).json({ error: 'Sprint nao encontrada' });
    return;
  }

  const membership = await requireOrganizationAccess(req as AuthenticatedRequest, sprint.organization_id);
  if (!membership) {
    forbidden(res, 'Sem acesso a sprint informada');
    return;
  }

  const { rows: backlogRows } = await query(
    `SELECT id, product_id, estimate_hours
     FROM product_backlog_items
     WHERE id = $1 AND organization_id = $2
     LIMIT 1`,
    [body.backlogItemId, sprint.organization_id]
  );
  const backlog = backlogRows[0];
  if (!backlog) {
    res.status(404).json({ error: 'Item de backlog nao encontrado' });
    return;
  }

  if (backlog.product_id!==sprint.product_id) {res.status(409).json({success:false,code:'SPRINT_PRODUCT_MISMATCH',message:'O item precisa pertencer ao produto da sprint.'});return;}

  const estimatePoints = body.estimatePoints ?? Math.max(1, Math.ceil(Number(backlog.estimate_hours || 1) / 8));
  const { rows } = await query(
    `INSERT INTO product_sprint_items (id, organization_id, sprint_id, backlog_item_id, estimate_points, status, completed_at)
     VALUES ($1, $2, $3, $4, $5, COALESCE($6, 'planned'), CASE WHEN $6 = 'done' THEN NOW() ELSE NULL END)
     ON CONFLICT (sprint_id, backlog_item_id) DO UPDATE
     SET estimate_points = EXCLUDED.estimate_points,
         status = EXCLUDED.status,
         completed_at = CASE WHEN EXCLUDED.status = 'done' THEN COALESCE(product_sprint_items.completed_at, NOW()) ELSE NULL END,
         updated_at = NOW()
     RETURNING id`,
    [
      randomUUID(),
      sprint.organization_id,
      sprint.id,
      backlog.id,
      estimatePoints,
      body.status || null,
    ]
  );

  await query(
    `UPDATE product_backlog_items
     SET status = CASE WHEN status IN ('backlog', 'analysis', 'refinement', 'approved') THEN 'sprint' ELSE status END,
         updated_at = NOW()
     WHERE id = $1`,
    [backlog.id]
  );

  const item = await query(`${sprintItemSelect} WHERE si.id = $1 LIMIT 1`, [rows[0].id]);
  res.status(201).json(item.rows[0]);
}));

router.post('/products/:id/roadmap', legacyOrganizationGuard('product'), asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  if (!body.title) {
    badRequest(res, 'title obrigatorio');
    return;
  }

  const { rows: productRows } = await query('SELECT organization_id FROM products WHERE id = $1 LIMIT 1', [req.params.id]);
  const product = productRows[0];
  const organizationId = product?.organization_id || req.organizationId;
  if (!organizationId) {
    badRequest(res, 'produto sem organizacao');
    return;
  }

  const membership = await requireOrganizationAccess(req as AuthenticatedRequest, organizationId);
  if (!membership) {
    forbidden(res, 'Sem acesso ao produto informado');
    return;
  }

  const { rows } = await query(
    `INSERT INTO product_roadmap_items (
       id, organization_id, product_id, title, description, horizon, quarter, year,
       status, priority, target_release_id, metadata, created_by
     )
     VALUES ($1, $2, $3, $4, $5, COALESCE($6, 'quarterly'), $7, COALESCE($8, EXTRACT(YEAR FROM NOW())::integer),
             COALESCE($9, 'planned'), COALESCE($10, 'medium'), $11, COALESCE($12::jsonb, '{}'::jsonb), $13)
     RETURNING id`,
    [
      randomUUID(),
      organizationId,
      req.params.id,
      body.title,
      body.description || null,
      body.horizon || null,
      body.quarter || null,
      body.year || null,
      body.status || null,
      body.priority || null,
      body.targetReleaseId || null,
      JSON.stringify(body.metadata || {}),
      getUser(req as AuthenticatedRequest)?.id || null,
    ]
  );

  const created = await query(`${roadmapSelect} WHERE r.id = $1 LIMIT 1`, [rows[0].id]);
  res.status(201).json(created.rows[0]);
}));

const productQualitySelect = `
  SELECT
    q.id,
    q.organization_id AS "organizationId",
    q.product_id AS "productId",
    p.name AS "productName",
    q.backlog_item_id AS "backlogItemId",
    bi.title AS "backlogTitle",
    bi.status AS "backlogStatus",
    q.release_id AS "releaseId",
    r.version AS "releaseVersion",
    q.stage,
    q.status,
    q.test_plan AS "testPlan",
    q.evidence_url AS "evidenceUrl",
    q.blocker_reason AS "blockerReason",
    q.tested_by AS "testedBy",
    tester.name AS "testedByName",
    q.homologated_by AS "homologatedBy",
    homologator.name AS "homologatedByName",
    q.started_at AS "startedAt",
    q.completed_at AS "completedAt",
    q.client_approved_at AS "clientApprovedAt",
    q.metadata,
    q.created_by AS "createdBy",
    q.created_at AS "createdAt",
    q.updated_at AS "updatedAt"
  FROM product_quality_checks q
  JOIN product_backlog_items bi ON bi.id = q.backlog_item_id
  JOIN products p ON p.id = q.product_id
  LEFT JOIN product_releases r ON r.id = q.release_id
  LEFT JOIN users tester ON tester.id = q.tested_by
  LEFT JOIN users homologator ON homologator.id = q.homologated_by
`;

router.get('/organizations/:id/product-quality', legacyOrganizationGuard('organization'), asyncHandler(async (req, res) => {
  const organizationId = String(req.params.id);
  const membership = await requireOrganizationAccess(req as AuthenticatedRequest, organizationId);
  if (!membership) {
    forbidden(res, 'Sem acesso a organizacao informada');
    return;
  }

  const [checkResult, backlogResult] = await Promise.all([
    query(
      `${productQualitySelect}
       WHERE q.organization_id = $1
       ORDER BY
         CASE q.status WHEN 'blocked' THEN 1 WHEN 'failed' THEN 2 WHEN 'running' THEN 3 WHEN 'pending' THEN 4 ELSE 5 END,
         q.updated_at DESC`,
      [organizationId]
    ),
    query(
      `SELECT
         bi.id,
         bi.organization_id AS "organizationId",
         bi.product_id AS "productId",
         p.name AS "productName",
         bi.client_id AS "clientId",
         c.company AS "clientName",
         bi.project_id AS "projectId",
         bi.source_ticket_id AS "sourceTicketId",
         bi.title,
         bi.description,
         bi.item_type AS "itemType",
         bi.origin,
         bi.status,
         bi.impact,
         bi.urgency,
         bi.roi,
         bi.estimate_hours AS "estimateHours",
         bi.priority_score AS "priorityScore",
         bi.responsible_user_id AS "responsibleUserId",
         bi.target_release_id AS "targetReleaseId",
         bi.metadata,
         bi.created_by AS "createdBy",
         bi.created_at AS "createdAt",
         bi.updated_at AS "updatedAt"
       FROM product_backlog_items bi
       JOIN products p ON p.id = bi.product_id
       LEFT JOIN clients c ON c.id = bi.client_id
       WHERE bi.organization_id = $1
         AND bi.status IN ('qa', 'homologation')
         AND NOT EXISTS (
           SELECT 1 FROM product_quality_checks q
           WHERE q.backlog_item_id = bi.id
             AND q.stage = CASE WHEN bi.status = 'homologation' THEN 'homologation' ELSE 'qa' END
         )
       ORDER BY bi.priority_score DESC, bi.updated_at DESC
       LIMIT 30`,
      [organizationId]
    ),
  ]);

  const checks = checkResult.rows;
  const backlogWithoutChecks = backlogResult.rows;
  const backlogInQa = checks.filter((check) => check.backlogStatus === 'qa').length + backlogWithoutChecks.filter((item) => item.status === 'qa').length;
  const backlogInHomologation = checks.filter((check) => check.backlogStatus === 'homologation').length + backlogWithoutChecks.filter((item) => item.status === 'homologation').length;
  const blockedChecks = checks.filter((check) => check.status === 'blocked').length;
  const failedChecks = checks.filter((check) => check.status === 'failed').length;
  const pendingChecks = checks.filter((check) => ['pending', 'running'].includes(check.status)).length + backlogWithoutChecks.length;
  const passedChecks = checks.filter((check) => check.status === 'passed').length;
  const approvedChecks = checks.filter((check) => check.status === 'approved').length;
  const qualityScore = null; // Insufficient validated criteria to claim a quality score.

  const riskRadar = [
    ...checks
      .filter((check) => ['blocked', 'failed'].includes(check.status))
      .slice(0, 8)
      .map((check) => ({
        title: `${check.backlogTitle}: ${check.stage}`,
        severity: check.status === 'blocked' ? 'critical' as const : 'high' as const,
        description: check.blockerReason || `Validação ${check.status} precisa de retorno do desenvolvimento.`,
      })),
    ...backlogWithoutChecks.slice(0, 5).map((item) => ({
      title: `${item.title}: sem evidência`,
      severity: 'medium' as const,
      description: `Item em ${item.status} ainda não possui ciclo de teste registrado.`,
    })),
  ].slice(0, 10);

  const actionPlan = [
    ...riskRadar.slice(0, 6).map((risk) => ({
      title: risk.title,
      ownerRole: risk.severity === 'critical' ? 'QA / Desenvolvimento' : 'QA',
      deadline: risk.severity === 'critical' ? 'Hoje' : 'Próximas 48h',
      priority: risk.severity,
    })),
  ];

  res.json({
    organizationId,
    generatedAt: new Date().toISOString(),
    summary: {
      backlogInQa,
      backlogInHomologation,
      pendingChecks,
      blockedChecks,
      failedChecks,
      passedChecks,
      approvedChecks,
      qualityScore,
    },
    checks,
    backlogWithoutChecks,
    riskRadar,
    actionPlan,
  });
}));

router.post('/product-backlog/:id/quality-checks', legacyOrganizationGuard('backlog'), asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  if (body.status==='approved') {res.status(409).json({success:false,code:'CLIENT_APPROVAL_UNAVAILABLE',message:'Aceite de cliente ainda não é verificável neste fluxo.'});return;}
  const user = getUser(req as AuthenticatedRequest);
  const { rows: backlogRows } = await query(
    `SELECT id, organization_id, product_id, target_release_id, status
     FROM product_backlog_items
     WHERE id = $1
     LIMIT 1`,
    [req.params.id]
  );
  const backlog = backlogRows[0];
  if (!backlog) {
    res.status(404).json({ error: 'Item de backlog nao encontrado' });
    return;
  }

  const membership = await requireOrganizationAccess(req as AuthenticatedRequest, backlog.organization_id);
  if (!membership) {
    forbidden(res, 'Sem acesso ao item informado');
    return;
  }

  const stage = body.stage || (backlog.status === 'homologation' ? 'homologation' : 'qa');
  const status = body.status || 'pending';
  const { rows } = await query(
    `INSERT INTO product_quality_checks (
       organization_id, product_id, backlog_item_id, release_id, stage, status,
       test_plan, evidence_url, blocker_reason, tested_by, homologated_by,
       started_at, completed_at, client_approved_at, metadata, created_by
     )
     VALUES (
       $1, $2, $3, $4, $5, $6, $7, $8, $9,
       CASE WHEN $5 = 'qa' THEN $10 ELSE NULL END,
       CASE WHEN $5 = 'homologation' THEN $10 ELSE NULL END,
       CASE WHEN $6 IN ('running', 'passed', 'failed', 'blocked', 'approved') THEN NOW() ELSE NULL END,
       CASE WHEN $6 IN ('passed', 'failed', 'blocked', 'approved') THEN NOW() ELSE NULL END,
       CASE WHEN $6 = 'approved' THEN NOW() ELSE NULL END,
       COALESCE($11::jsonb, '{}'::jsonb),
       $10
     )
     RETURNING id`,
    [
      backlog.organization_id,
      backlog.product_id,
      backlog.id,
      backlog.target_release_id || null,
      stage,
      status,
      body.testPlan || null,
      body.evidenceUrl || null,
      body.blockerReason || null,
      user?.id || null,
      JSON.stringify(body.metadata || {}),
    ]
  );

  const created = await query(`${productQualitySelect} WHERE q.id = $1`, [rows[0].id]);
  res.status(201).json(created.rows[0]);
}));

router.patch('/product-quality-checks/:id', legacyOrganizationGuard('quality'), asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  if (body.status==='approved') {res.status(409).json({success:false,code:'CLIENT_APPROVAL_UNAVAILABLE',message:'Aceite de cliente ainda não é verificável neste fluxo.'});return;}
  const user = getUser(req as AuthenticatedRequest);
  const current = await query(`${productQualitySelect} WHERE q.id = $1 LIMIT 1`, [req.params.id]);
  if (!current.rows[0]) {
    res.status(404).json({ error: 'Ciclo de qualidade nao encontrado' });
    return;
  }

  const membership = await requireOrganizationAccess(req as AuthenticatedRequest, current.rows[0].organizationId);
  if (!membership) {
    forbidden(res, 'Sem acesso ao ciclo informado');
    return;
  }

  const { rows } = await query(
    `UPDATE product_quality_checks
     SET status = COALESCE($2, status),
         test_plan = COALESCE($3, test_plan),
         evidence_url = COALESCE($4, evidence_url),
         blocker_reason = COALESCE($5, blocker_reason),
         tested_by = CASE WHEN stage = 'qa' AND $2 IS NOT NULL THEN $6 ELSE tested_by END,
         homologated_by = CASE WHEN stage = 'homologation' AND $2 IS NOT NULL THEN $6 ELSE homologated_by END,
         started_at = CASE WHEN $2 IN ('running', 'passed', 'failed', 'blocked', 'approved') THEN COALESCE(started_at, NOW()) ELSE started_at END,
         completed_at = CASE WHEN $2 IN ('passed', 'failed', 'blocked', 'approved') THEN NOW() ELSE completed_at END,
         client_approved_at = CASE WHEN $2 = 'approved' THEN NOW() ELSE client_approved_at END,
         metadata = COALESCE($7::jsonb, metadata),
         updated_at = NOW()
     WHERE id = $1
     RETURNING id, backlog_item_id, stage, status`,
    [
      req.params.id,
      body.status || null,
      body.testPlan || null,
      body.evidenceUrl || null,
      body.blockerReason || null,
      user?.id || null,
      body.metadata ? JSON.stringify(body.metadata) : null,
    ]
  );

  const updated = rows[0];
  if (updated?.stage === 'qa' && updated.status === 'passed') {
    await query(
      "UPDATE product_backlog_items SET status = 'homologation', updated_at = NOW() WHERE id = $1 AND status = 'qa'",
      [updated.backlog_item_id]
    );
  }
  const refreshed = await query(`${productQualitySelect} WHERE q.id = $1`, [req.params.id]);
  res.json(refreshed.rows[0]);
}));

const requireInternalDocumentAccess = async (req: AuthenticatedRequest, res: Response, organizationId: string, permission: 'documents:view' | 'documents:write' | 'documents:approve' | 'documents:delete' = 'documents:view') => {
  const scope = await getInternalDocumentScope(req,organizationId,permission);
  if (!scope) { forbidden(res, 'Sem permissao para esta acao em documentos.'); return null; }
  return scope;
};

const validateDocumentReferences = async (res: Response, organizationId: string, body: any) => {
  if (body.projectId) {
    const { rows } = await query('SELECT id FROM projects WHERE id=$1 AND organization_id=$2', [body.projectId, organizationId]);
    if (!rows[0]) { badRequest(res, 'Projeto nao pertence a organizacao.'); return false; }
  }
  if (body.clientId) {
    const { rows } = await query('SELECT id FROM clients WHERE id=$1 AND organization_id=$2', [body.clientId, organizationId]);
    if (!rows[0]) { badRequest(res, 'Cliente nao pertence a organizacao.'); return false; }
  }
  if (body.projectPhaseId) {
    const { rows } = await query('SELECT id FROM project_phases WHERE id=$1 AND project_id=$2 AND organization_id=$3', [body.projectPhaseId, body.projectId || null, organizationId]);
    if (!rows[0]) { badRequest(res, 'Fase nao pertence ao projeto informado.'); return false; }
  }
  if (body.clientId && body.projectId) {
    const { rows } = await query('SELECT p.id FROM projects p JOIN clients c ON c.legacy_company_id=p.client_id AND c.organization_id=p.organization_id WHERE p.id=$1 AND c.id=$2 AND p.organization_id=$3', [body.projectId,body.clientId,organizationId]);
    if (!rows[0]) { badRequest(res, 'Cliente nao corresponde ao projeto informado.'); return false; }
  }

  return true;
};

const storeUploadedDocument = async (req: AuthenticatedRequest, organizationId: string, options: {
  projectId: string | null; clientId: string | null; projectPhaseId: string | null;
  title: string; category: string; isClientVisible: boolean;
}) => {
  assertStorageEnabled();
  const file = validatePrivateDocument(req.file);
  const key = await storePrivateDocument(req.file!.buffer);
  const id = randomUUID();
  try {
    return await transaction(async (db) => {
      const inserted = await db.query(`INSERT INTO documents(id,organization_id,client_id,project_id,project_phase_id,uploaded_by,title,category,file_name,file_url,mime_type,file_size,is_client_visible,storage_key,content_sha256,metadata)
        VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,'{}'::jsonb)
        RETURNING id,organization_id AS "organizationId",client_id AS "clientId",project_id AS "projectId",
        project_phase_id AS "projectPhaseId",uploaded_by AS "uploadedBy",title,category,file_name AS "fileName",file_url AS "fileUrl",
        mime_type AS "mimeType",file_size AS "fileSize",is_client_visible AS "isClientVisible",version_number AS "versionNumber",
        approval_status AS "approvalStatus",client_approval_status AS "clientApprovalStatus", client_approval_verified AS "clientApprovalVerified",content_sha256 AS "contentSha256",created_at AS "createdAt"`,
        [id,organizationId,options.clientId,options.projectId,options.projectPhaseId,req.user.id,options.title || file.name,options.category || 'geral',file.name,
         `/api/v1/platform/documents/${id}/download`,file.mime,file.size,options.isClientVisible,key,file.sha256]);
      if (options.projectId && options.projectPhaseId) {
        await db.query(`INSERT INTO project_phase_history(id,organization_id,project_id,project_phase_id,user_id,action,description,metadata)
          VALUES($1,$2,$3,$4,$5,'document_uploaded','Documento adicionado a fase.',$6::jsonb)`,
          [randomUUID(),organizationId,options.projectId,options.projectPhaseId,req.user.id,JSON.stringify({documentId:id,sha256:file.sha256,fileName:file.name})]);
      }
      return inserted.rows[0];
    });
  } catch (error) {
    // Only discard the file for known transaction rejections. A connection failure
    // around COMMIT is ambiguous, so preserve bytes for later reconciliation.
    const code = String((error as { code?: string })?.code || '');
    if (code === 'P0001' || code.startsWith('22') || code.startsWith('23')) {
      await removePrivateDocument(key).catch(() => undefined);
    }
    throw error;
  }
};

router.get('/documents', asyncHandler(async (req, res) => {
  const organizationId = String(req.query.organizationId || req.organizationId || '');
  if (!organizationId) { badRequest(res, 'organizationId e obrigatorio.'); return; }
  const membership = await requireInternalDocumentAccess(req as AuthenticatedRequest, res, organizationId);
  if (!membership) return;
  const rows = await listRows(
    `SELECT
       id,
       organization_id AS "organizationId",
       client_id AS "clientId",
       project_id AS "projectId",
       project_phase_id AS "projectPhaseId",
       uploaded_by AS "uploadedBy",
       previous_document_id AS "previousDocumentId",
       replaced_by_document_id AS "replacedByDocumentId",
       title,
       category,
       file_name AS "fileName",
       file_url AS "fileUrl",
       mime_type AS "mimeType",
       file_size AS "fileSize",
       content_sha256 AS "contentSha256",
       is_client_visible AS "isClientVisible",
       version_number AS "versionNumber",
       approval_status AS "approvalStatus",
       approved_by AS "approvedBy",
       approved_at AS "approvedAt",
       client_approval_status AS "clientApprovalStatus", client_approval_verified AS "clientApprovalVerified",
       client_approved_by AS "clientApprovedBy",
       client_approved_at AS "clientApprovedAt",
       metadata,
       created_at AS "createdAt"
     FROM documents d
     WHERE organization_id = $1::uuid
       AND ($2::uuid IS NULL OR EXISTS (SELECT 1 FROM project_memberships pm WHERE pm.organization_id=d.organization_id AND pm.project_id=d.project_id AND pm.user_id=$2))
     ORDER BY created_at DESC`,
    [organizationId, membership.scopedUserId]
  );

  res.json(rows);
}));

router.post('/documents', asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  const organizationId = body.organizationId || req.organizationId;
  if (!organizationId || !body.title) {
    badRequest(res, 'organizationId e title sao obrigatorios');
    return;
  }
  const membership = await requireInternalDocumentAccess(req as AuthenticatedRequest, res, organizationId, 'documents:write');
  if (!membership) return;
  if (!(await validateDocumentReferences(res, String(organizationId), body))) return;
  if (!(await requireDocumentProjectAccess(res, membership, String(organizationId), body.projectId || null))) return;

  let fileUrl: URL;
  try { fileUrl = new URL(String(body.fileUrl || '')); } catch { badRequest(res, 'Informe um link HTTP ou HTTPS valido para o documento.'); return; }
  if (!['http:', 'https:'].includes(fileUrl.protocol)) { badRequest(res, 'Informe um link HTTP ou HTTPS valido para o documento.'); return; }

  const rows = await listRows(
    `INSERT INTO documents (id, organization_id, client_id, project_id, uploaded_by, title, category, file_name, file_url, mime_type, file_size, is_client_visible, metadata, project_phase_id)
     VALUES ($1, $2, $3, $4, $5, $6, COALESCE($7, 'geral'), COALESCE($8, $6), COALESCE($9, ''), $10, $11, COALESCE($12, false), COALESCE($13::jsonb, '{}'::jsonb), $14)
     RETURNING id, organization_id AS "organizationId", client_id AS "clientId", project_id AS "projectId",
               project_phase_id AS "projectPhaseId",
               uploaded_by AS "uploadedBy", title, category, file_name AS "fileName", file_url AS "fileUrl",
               mime_type AS "mimeType", file_size AS "fileSize", is_client_visible AS "isClientVisible",
               metadata, created_at AS "createdAt"`,
    [
      randomUUID(),
      organizationId,
      body.clientId || null,
      body.projectId || null,
      getUser(req as AuthenticatedRequest)?.id || null,
      body.title,
      body.category || null,
      body.fileName || null,
      body.fileUrl || null,
      body.mimeType || null,
      body.fileSize || null,
      body.isClientVisible || false,
      JSON.stringify(body.metadata || {}),
      body.projectPhaseId || null,
    ]
  );

  res.status(201).json(rows[0]);
}));

router.post('/documents/upload', asyncHandler(async (req, res, next) => {
  assertStorageEnabled();
  if (!(await requireInternalDocumentAccess(req as AuthenticatedRequest, res, String(req.organizationId || ''), 'documents:write'))) return;
  next();
}), privateDocumentUpload, asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  const organizationId = String(body.organizationId || req.organizationId || '');
  const membership = await requireInternalDocumentAccess(req as AuthenticatedRequest, res, organizationId, 'documents:write');
  if (!membership) return;
  if (body.previousDocumentId) { res.status(501).json({ message: 'Versionamento ainda nao esta disponivel.' }); return; }
  if (!(await validateDocumentReferences(res, organizationId, body))) return;
  if (!(await requireDocumentProjectAccess(res, membership, organizationId, body.projectId || null))) return;
  const document = await storeUploadedDocument(req as AuthenticatedRequest, organizationId, {
    projectId: body.projectId || null, clientId: body.clientId || null, projectPhaseId: body.projectPhaseId || null,
    title: String(body.title || '').trim().slice(0, 200), category: String(body.category || 'geral').trim().slice(0, 100),
    isClientVisible: body.isClientVisible === 'true',
  });
  res.status(201).json(document);
}));

router.get('/documents/:id/acceptance-history', asyncHandler(async (req, res) => {
  const current = await query('SELECT organization_id,project_id FROM documents WHERE id=$1', [req.params.id]);
  if (!current.rows[0]) { res.status(404).json({ message: 'Documento nao encontrado.' }); return; }
  const membership = await requireInternalDocumentAccess(req as AuthenticatedRequest, res, current.rows[0].organization_id);
  if (!membership || !(await requireDocumentProjectAccess(res,membership,current.rows[0].organization_id,current.rows[0].project_id))) return;
  const { rows } = await query(`SELECT e.id,e.event_type AS "eventType",e.reason,e.actor_id AS "actorId",u.name AS "actorName",e.snapshot,e.created_at AS "createdAt"
    FROM document_acceptance_events e LEFT JOIN users u ON u.id=e.actor_id
    WHERE e.organization_id=$1 AND e.document_id=$2 ORDER BY e.created_at DESC,e.id DESC`, [current.rows[0].organization_id,req.params.id]);
  res.json(rows);
}));

router.post('/documents/:id/request-review', asyncHandler(async (req, res) => {
  const current = await query('SELECT organization_id,project_id FROM documents WHERE id=$1', [req.params.id]);
  const doc = current.rows[0];
  if (!doc) { res.status(404).json({ message: 'Documento nao encontrado.' }); return; }
  const membership = await requireInternalDocumentAccess(req as AuthenticatedRequest, res, doc.organization_id, 'documents:approve');
  if (!membership || !(await requireDocumentProjectAccess(res,membership,doc.organization_id,doc.project_id))) return;
  const body = getBody(req as AuthenticatedRequest);
  await transaction(db => requestDocumentReview(db, String(req.params.id), doc.project_id, doc.organization_id, (req as AuthenticatedRequest).user.id, body.reason));
  res.json({ id: req.params.id, clientApprovalStatus: 'pending', clientApprovalVerified: false, approvalStatus: 'pending' });
}));

router.patch('/documents/:id/approval', asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  const approvalStatus = String(body.approvalStatus || '');
  if (!['approved', 'rejected'].includes(approvalStatus)) { badRequest(res, 'Informe approved ou rejected.'); return; }
  const userId = getUser(req as AuthenticatedRequest)?.id || null;
  const { rows: currentRows } = await query('SELECT organization_id, project_id FROM documents WHERE id = $1 LIMIT 1', [req.params.id]);
  const current = currentRows[0];
  if (!current) {
    res.status(404).json({ error: 'Documento nao encontrado' });
    return;
  }
  const membership = await requireInternalDocumentAccess(req as AuthenticatedRequest, res, current.organization_id, 'documents:approve');
  if (!membership || !(await requireDocumentProjectAccess(res,membership,current.organization_id,current.project_id))) return;

  const { rows } = await query(
    `UPDATE documents
     SET approval_status = $1,
         approved_by = CASE WHEN $1 = 'approved' THEN $2::uuid ELSE NULL END,
         approved_at = CASE WHEN $1 = 'approved' THEN NOW() ELSE NULL END,
         updated_at = NOW()
     WHERE id = $3 AND client_approval_status IS DISTINCT FROM 'approved'
     RETURNING id, organization_id AS "organizationId", client_id AS "clientId", project_id AS "projectId",
               project_phase_id AS "projectPhaseId", uploaded_by AS "uploadedBy",
               previous_document_id AS "previousDocumentId", replaced_by_document_id AS "replacedByDocumentId",
               title, category, file_name AS "fileName", file_url AS "fileUrl",
               mime_type AS "mimeType", file_size AS "fileSize", is_client_visible AS "isClientVisible",
               version_number AS "versionNumber", approval_status AS "approvalStatus",
               approved_by AS "approvedBy", approved_at AS "approvedAt",
               client_approval_status AS "clientApprovalStatus", client_approval_verified AS "clientApprovalVerified", client_approved_by AS "clientApprovedBy",
               client_approved_at AS "clientApprovedAt", metadata, created_at AS "createdAt"`,
    [approvalStatus, userId, req.params.id]
  );

  if (!rows.length) { res.status(409).json({ message: 'Documento ja aceito pelo cliente; alteracao da aprovacao indisponivel.' }); return; }
  res.json(rows[0]);
}));

router.patch('/documents/:id', asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  const { rows: currentRows } = await query('SELECT organization_id, project_id FROM documents WHERE id = $1 LIMIT 1', [req.params.id]);
  const current = currentRows[0];
  if (!current) {
    res.status(404).json({ error: 'Documento nao encontrado' });
    return;
  }
  const membership = await requireInternalDocumentAccess(req as AuthenticatedRequest, res, current.organization_id, 'documents:write');
  if (!membership || !(await requireDocumentProjectAccess(res,membership,current.organization_id,current.project_id))) return;

  const { rows } = await query(
    `UPDATE documents
     SET title = COALESCE($1, title),
         category = COALESCE($2, category),
         is_client_visible = COALESCE($3, is_client_visible),
         metadata = COALESCE($4::jsonb, metadata)
     WHERE id = $5
     RETURNING id, organization_id AS "organizationId", client_id AS "clientId", project_id AS "projectId",
               uploaded_by AS "uploadedBy", title, category, file_name AS "fileName", file_url AS "fileUrl",
               mime_type AS "mimeType", file_size AS "fileSize", is_client_visible AS "isClientVisible",
               metadata, created_at AS "createdAt"`,
    [
      body.title || null,
      body.category || null,
      body.isClientVisible ?? null,
      body.metadata ? JSON.stringify(body.metadata) : null,
      req.params.id,
    ]
  );

  res.json(rows[0] || { id: req.params.id });
}));

const corporateLearningPathSelect = `
  SELECT
    lp.id,
    lp.organization_id AS "organizationId",
    lp.product_id AS "productId",
    p.name AS "productName",
    lp.name,
    lp.description,
    lp.audience,
    lp.required,
    lp.skill_tags AS "skillTags",
    lp.status,
    lp.created_by AS "createdBy",
    lp.metadata,
    lp.created_at AS "createdAt",
    lp.updated_at AS "updatedAt"
  FROM corporate_learning_paths lp
  LEFT JOIN products p ON p.id = lp.product_id
`;

const corporateCertificationSelect = `
  SELECT
    c.id,
    c.organization_id AS "organizationId",
    c.learning_path_id AS "learningPathId",
    lp.name AS "learningPathName",
    c.name,
    c.description,
    c.required_score AS "requiredScore",
    c.validity_months AS "validityMonths",
    c.status,
    c.created_by AS "createdBy",
    c.metadata,
    c.created_at AS "createdAt",
    c.updated_at AS "updatedAt"
  FROM corporate_certifications c
  LEFT JOIN corporate_learning_paths lp ON lp.id = c.learning_path_id
`;

const corporateAwardSelect = `
  SELECT
    a.id,
    a.organization_id AS "organizationId",
    a.certification_id AS "certificationId",
    c.name AS "certificationName",
    a.user_id AS "userId",
    u.name AS "userName",
    a.client_id AS "clientId",
    cl.company AS "clientName",
    a.status,
    a.score,
    a.issued_at AS "issuedAt",
    a.expires_at AS "expiresAt",
    a.metadata,
    a.created_at AS "createdAt",
    a.updated_at AS "updatedAt"
  FROM corporate_certification_awards a
  JOIN corporate_certifications c ON c.id = a.certification_id
  LEFT JOIN users u ON u.id = a.user_id
  LEFT JOIN clients cl ON cl.id = a.client_id
`;

const corporateSkillSelect = `
  SELECT
    s.id,
    s.organization_id AS "organizationId",
    s.user_id AS "userId",
    u.name AS "userName",
    s.client_id AS "clientId",
    c.company AS "clientName",
    s.skill_name AS "skillName",
    s.level,
    s.target_level AS "targetLevel",
    s.source,
    s.metadata,
    s.assessed_at AS "assessedAt",
    s.created_at AS "createdAt"
  FROM corporate_skill_assessments s
  LEFT JOIN users u ON u.id = s.user_id
  LEFT JOIN clients c ON c.id = s.client_id
`;

router.get('/organizations/:id/corporate-university', asyncHandler(async (req, res) => {
  const organizationId = String(req.params.id);
  const membership = await requireOrganizationAccess(req as AuthenticatedRequest, organizationId);
  if (!membership) {
    forbidden(res, 'Sem acesso a organizacao informada');
    return;
  }

  const [pathsResult, certificationsResult, awardsResult, skillsResult, trainingsResult] = await Promise.all([
    query(
      `${corporateLearningPathSelect}
       WHERE lp.organization_id = $1
       ORDER BY lp.required DESC, lp.created_at DESC`,
      [organizationId]
    ),
    query(
      `${corporateCertificationSelect}
       WHERE c.organization_id = $1
       ORDER BY c.created_at DESC`,
      [organizationId]
    ),
    query(
      `${corporateAwardSelect}
       WHERE a.organization_id = $1
       ORDER BY
         CASE a.status WHEN 'expired' THEN 1 WHEN 'in_progress' THEN 2 WHEN 'enrolled' THEN 3 WHEN 'certified' THEN 4 ELSE 5 END,
         a.expires_at ASC NULLS LAST,
         a.created_at DESC
       LIMIT 60`,
      [organizationId]
    ),
    query(
      `${corporateSkillSelect}
       WHERE s.organization_id = $1
       ORDER BY (s.target_level - s.level) DESC, s.assessed_at DESC
       LIMIT 80`,
      [organizationId]
    ),
    query(
      `SELECT
         t.id,
         t.organization_id AS "organizationId",
         t.client_id AS "clientId",
         t.project_id AS "projectId",
         t.project_phase_id AS "projectPhaseId",
         t.consultant_id AS "consultantId",
         t.module_name AS "moduleName",
         t.training_date AS "trainingDate",
         t.duration_hours AS "durationHours",
         t.participants,
         t.material_url AS "materialUrl",
         t.recording_url AS "recordingUrl",
         t.status,
         t.created_at AS "createdAt",
         t.updated_at AS "updatedAt"
       FROM trainings t
       WHERE t.organization_id = $1
       ORDER BY t.training_date DESC
       LIMIT 80`,
      [organizationId]
    ),
  ]);

  const awards = awardsResult.rows;
  const skills = skillsResult.rows;
  const trainings = trainingsResult.rows;
  const now = Date.now();
  const in60Days = now + 1000 * 60 * 60 * 24 * 60;
  const expiringSoon = awards.filter((award) =>
    award.status === 'certified' &&
    award.expiresAt &&
    new Date(award.expiresAt).getTime() <= in60Days
  ).length;
  const skillGaps = skills.filter((skill) => Number(skill.level || 0) < Number(skill.targetLevel || 0)).length;
  const completedTrainings90d = trainings.filter((training) =>
    training.status === 'completed' &&
    new Date(training.trainingDate).getTime() >= now - 1000 * 60 * 60 * 24 * 90
  ).length;

  const riskRadar = [
    ...(expiringSoon > 0 ? [{
      title: 'Certificações próximas do vencimento',
      severity: expiringSoon > 5 ? 'high' as const : 'medium' as const,
      description: `${expiringSoon} certificações vencem nos próximos 60 dias.`,
    }] : []),
    ...(skillGaps > 0 ? [{
      title: 'Lacunas de competência',
      severity: skillGaps > 10 ? 'high' as const : 'medium' as const,
      description: `${skillGaps} competências estão abaixo do nível alvo.`,
    }] : []),
    ...(pathsResult.rows.filter((path) => path.required).length > 0 && certificationsResult.rows.length === 0 ? [{
      title: 'Trilhas obrigatórias sem certificação',
      severity: 'medium' as const,
      description: 'Há trilhas obrigatórias cadastradas, mas nenhuma certificação vinculada.',
    }] : []),
  ].slice(0, 8);

  const actionPlan = [
    ...awards
      .filter((award) => award.status === 'certified' && award.expiresAt && new Date(award.expiresAt).getTime() <= in60Days)
      .slice(0, 5)
      .map((award) => ({
        title: `Renovar certificação: ${award.certificationName}`,
        ownerRole: award.userName ? 'RH / Líder técnico' : 'Customer Success',
        deadline: 'Próximos 30 dias',
        priority: 'medium' as const,
      })),
    ...skills
      .filter((skill) => Number(skill.level || 0) < Number(skill.targetLevel || 0))
      .slice(0, 5)
      .map((skill) => ({
        title: `Evoluir competência: ${skill.skillName}`,
        ownerRole: skill.userName ? 'Gestor da área' : 'Customer Success',
        deadline: 'Este mês',
        priority: Number(skill.targetLevel || 0) - Number(skill.level || 0) >= 2 ? 'high' as const : 'medium' as const,
      })),
  ].slice(0, 10);

  res.json({
    organizationId,
    generatedAt: new Date().toISOString(),
    summary: {
      activePaths: pathsResult.rows.filter((path) => path.status === 'active').length,
      activeCertifications: certificationsResult.rows.filter((certification) => certification.status === 'active').length,
      certifiedPeople: awards.filter((award) => award.status === 'certified').length,
      expiringSoon,
      skillGaps,
      completedTrainings90d,
    },
    learningPaths: pathsResult.rows,
    certifications: certificationsResult.rows,
    awards,
    skills,
    trainings,
    riskRadar,
    actionPlan,
  });
}));

router.post('/corporate-university/learning-paths', asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  const organizationId = body.organizationId || req.organizationId;
  if (!organizationId || !body.name) {
    badRequest(res, 'organizationId e name sao obrigatorios');
    return;
  }

  const membership = await requireOrganizationAccess(req as AuthenticatedRequest, organizationId);
  if (!membership) {
    forbidden(res, 'Sem acesso a organizacao informada');
    return;
  }

  const { rows } = await query(
    `INSERT INTO corporate_learning_paths (
       id, organization_id, product_id, name, description, audience, required, skill_tags, created_by, metadata
     )
     VALUES ($1, $2, $3, $4, $5, COALESCE($6, 'mixed'), COALESCE($7, false), COALESCE($8::jsonb, '[]'::jsonb), $9, COALESCE($10::jsonb, '{}'::jsonb))
     RETURNING id`,
    [
      randomUUID(),
      organizationId,
      body.productId || null,
      body.name,
      body.description || null,
      body.audience || null,
      body.required || false,
      JSON.stringify(body.skillTags || []),
      getUser(req as AuthenticatedRequest)?.id || null,
      JSON.stringify(body.metadata || {}),
    ]
  );

  const created = await query(`${corporateLearningPathSelect} WHERE lp.id = $1 LIMIT 1`, [rows[0].id]);
  res.status(201).json(created.rows[0]);
}));

router.post('/corporate-university/certifications', asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  const organizationId = body.organizationId || req.organizationId;
  if (!organizationId || !body.name) {
    badRequest(res, 'organizationId e name sao obrigatorios');
    return;
  }

  const membership = await requireOrganizationAccess(req as AuthenticatedRequest, organizationId);
  if (!membership) {
    forbidden(res, 'Sem acesso a organizacao informada');
    return;
  }

  const { rows } = await query(
    `INSERT INTO corporate_certifications (
       id, organization_id, learning_path_id, name, description, required_score, validity_months, created_by, metadata
     )
     VALUES ($1, $2, $3, $4, $5, COALESCE($6, 70), COALESCE($7, 12), $8, COALESCE($9::jsonb, '{}'::jsonb))
     RETURNING id`,
    [
      randomUUID(),
      organizationId,
      body.learningPathId || null,
      body.name,
      body.description || null,
      body.requiredScore || 70,
      body.validityMonths || 12,
      getUser(req as AuthenticatedRequest)?.id || null,
      JSON.stringify(body.metadata || {}),
    ]
  );

  const created = await query(`${corporateCertificationSelect} WHERE c.id = $1 LIMIT 1`, [rows[0].id]);
  res.status(201).json(created.rows[0]);
}));

router.post('/corporate-university/awards', asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  const organizationId = body.organizationId || req.organizationId;
  if (!organizationId || !body.certificationId) {
    badRequest(res, 'organizationId e certificationId sao obrigatorios');
    return;
  }

  const membership = await requireOrganizationAccess(req as AuthenticatedRequest, organizationId);
  if (!membership) {
    forbidden(res, 'Sem acesso a organizacao informada');
    return;
  }

  const certification = await query(
    'SELECT validity_months FROM corporate_certifications WHERE id = $1 AND organization_id = $2 LIMIT 1',
    [body.certificationId, organizationId]
  );
  const validityMonths = Number(certification.rows[0]?.validity_months || 12);
  const status = body.status || (Number(body.score || 0) >= 70 ? 'certified' : 'in_progress');
  const { rows } = await query(
    `INSERT INTO corporate_certification_awards (
       id, organization_id, certification_id, user_id, client_id, status, score, issued_at, expires_at, metadata
     )
     VALUES (
       $1, $2, $3, $4, $5, COALESCE($6, 'enrolled'), $7,
       CASE WHEN $6 = 'certified' THEN NOW() ELSE NULL END,
       CASE WHEN $6 = 'certified' THEN NOW() + ($8 || ' months')::interval ELSE NULL END,
       COALESCE($9::jsonb, '{}'::jsonb)
     )
     RETURNING id`,
    [
      randomUUID(),
      organizationId,
      body.certificationId,
      body.userId || null,
      body.clientId || null,
      status,
      body.score ?? null,
      validityMonths,
      JSON.stringify(body.metadata || {}),
    ]
  );

  const created = await query(`${corporateAwardSelect} WHERE a.id = $1 LIMIT 1`, [rows[0].id]);
  res.status(201).json(created.rows[0]);
}));

router.post('/corporate-university/skills', asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  const organizationId = body.organizationId || req.organizationId;
  if (!organizationId || !body.skillName) {
    badRequest(res, 'organizationId e skillName sao obrigatorios');
    return;
  }

  const membership = await requireOrganizationAccess(req as AuthenticatedRequest, organizationId);
  if (!membership) {
    forbidden(res, 'Sem acesso a organizacao informada');
    return;
  }

  const { rows } = await query(
    `INSERT INTO corporate_skill_assessments (
       id, organization_id, user_id, client_id, skill_name, level, target_level, source, metadata
     )
     VALUES ($1, $2, $3, $4, $5, COALESCE($6, 1), COALESCE($7, 3), COALESCE($8, 'manual'), COALESCE($9::jsonb, '{}'::jsonb))
     RETURNING id`,
    [
      randomUUID(),
      organizationId,
      body.userId || null,
      body.clientId || null,
      body.skillName,
      body.level || 1,
      body.targetLevel || 3,
      body.source || null,
      JSON.stringify(body.metadata || {}),
    ]
  );

  const created = await query(`${corporateSkillSelect} WHERE s.id = $1 LIMIT 1`, [rows[0].id]);
  res.status(201).json(created.rows[0]);
}));

const qualityAuditSelect = `
  SELECT
    a.id,
    a.organization_id AS "organizationId",
    a.title,
    a.scope,
    a.audit_type AS "auditType",
    a.status,
    a.scheduled_date AS "scheduledDate",
    a.completed_at AS "completedAt",
    a.auditor_id AS "auditorId",
    u.name AS "auditorName",
    a.score,
    a.findings_summary AS "findingsSummary",
    a.metadata,
    a.created_by AS "createdBy",
    a.created_at AS "createdAt",
    a.updated_at AS "updatedAt"
  FROM quality_audits a
  LEFT JOIN users u ON u.id = a.auditor_id
`;

const qualityNonconformitySelect = `
  SELECT
    n.id,
    n.organization_id AS "organizationId",
    n.audit_id AS "auditId",
    a.title AS "auditTitle",
    n.client_id AS "clientId",
    c.company AS "clientName",
    n.project_id AS "projectId",
    pr.name AS "projectName",
    n.product_id AS "productId",
    p.name AS "productName",
    n.source_ticket_id AS "sourceTicketId",
    n.title,
    n.description,
    n.severity,
    n.status,
    n.category,
    n.detected_at AS "detectedAt",
    n.root_cause AS "rootCause",
    n.containment_action AS "containmentAction",
    n.responsible_id AS "responsibleId",
    responsible.name AS "responsibleName",
    n.due_date AS "dueDate",
    n.closed_at AS "closedAt",
    n.metadata,
    n.created_by AS "createdBy",
    n.created_at AS "createdAt",
    n.updated_at AS "updatedAt"
  FROM quality_nonconformities n
  LEFT JOIN quality_audits a ON a.id = n.audit_id
  LEFT JOIN clients c ON c.id = n.client_id
  LEFT JOIN projects pr ON pr.id = n.project_id
  LEFT JOIN products p ON p.id = n.product_id
  LEFT JOIN users responsible ON responsible.id = n.responsible_id
`;

const qualityActionSelect = `
  SELECT
    qa.id,
    qa.organization_id AS "organizationId",
    qa.nonconformity_id AS "nonconformityId",
    n.title AS "nonconformityTitle",
    qa.action_type AS "actionType",
    qa.title,
    qa.description,
    qa.status,
    qa.owner_id AS "ownerId",
    owner.name AS "ownerName",
    qa.due_date AS "dueDate",
    qa.completed_at AS "completedAt",
    qa.verified_at AS "verifiedAt",
    qa.effectiveness_notes AS "effectivenessNotes",
    qa.metadata,
    qa.created_by AS "createdBy",
    qa.created_at AS "createdAt",
    qa.updated_at AS "updatedAt"
  FROM quality_actions qa
  LEFT JOIN quality_nonconformities n ON n.id = qa.nonconformity_id
  LEFT JOIN users owner ON owner.id = qa.owner_id
`;

router.get('/organizations/:id/quality-governance', asyncHandler(async (req, res) => {
  const organizationId = String(req.params.id);
  const membership = await requireOrganizationAccess(req as AuthenticatedRequest, organizationId);
  if (!membership) {
    forbidden(res, 'Sem acesso a organizacao informada');
    return;
  }

  const [auditResult, nonconformityResult, actionResult] = await Promise.all([
    query(
      `${qualityAuditSelect}
       WHERE a.organization_id = $1
       ORDER BY CASE a.status WHEN 'in_progress' THEN 1 WHEN 'planned' THEN 2 WHEN 'completed' THEN 3 ELSE 4 END,
                a.scheduled_date ASC NULLS LAST,
                a.created_at DESC
       LIMIT 40`,
      [organizationId]
    ),
    query(
      `${qualityNonconformitySelect}
       WHERE n.organization_id = $1
       ORDER BY CASE n.severity WHEN 'critical' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 ELSE 4 END,
                CASE n.status WHEN 'open' THEN 1 WHEN 'investigating' THEN 2 WHEN 'action_plan' THEN 3 ELSE 4 END,
                n.created_at DESC
       LIMIT 60`,
      [organizationId]
    ),
    query(
      `${qualityActionSelect}
       WHERE qa.organization_id = $1
       ORDER BY CASE qa.status WHEN 'open' THEN 1 WHEN 'in_progress' THEN 2 WHEN 'completed' THEN 3 WHEN 'verified' THEN 4 ELSE 5 END,
                qa.due_date ASC NULLS LAST,
                qa.created_at DESC
       LIMIT 80`,
      [organizationId]
    ),
  ]);

  const now = Date.now();
  const audits = auditResult.rows;
  const nonconformities = nonconformityResult.rows;
  const actions = actionResult.rows;
  const openNonconformities = nonconformities.filter((item) => !['closed', 'cancelled'].includes(item.status));
  const overdueActions = actions.filter((action) =>
    !['completed', 'verified', 'cancelled'].includes(action.status) &&
    action.dueDate &&
    new Date(action.dueDate).getTime() < now
  ).length;
  const verifiedActions = actions.filter((action) => action.status === 'verified').length;
  const completedActions = actions.filter((action) => ['completed', 'verified'].includes(action.status)).length;
  const effectivenessScore = actions.length
    ? Math.max(0, Math.min(100, Math.round((verifiedActions / actions.length) * 70 + (completedActions / actions.length) * 30 - overdueActions * 8)))
    : 100;

  const riskRadar = [
    ...openNonconformities
      .filter((item) => ['critical', 'high'].includes(item.severity))
      .slice(0, 8)
      .map((item) => ({
        title: item.title,
        severity: item.severity as 'high' | 'critical',
        description: `${item.category} · ${item.clientName || item.projectName || item.productName || 'geral'} · ${item.status}`,
      })),
    ...(overdueActions > 0 ? [{
      title: 'Ações CAPA vencidas',
      severity: overdueActions > 5 ? 'critical' as const : 'high' as const,
      description: `${overdueActions} ações corretivas/preventivas estão fora do prazo.`,
    }] : []),
  ].slice(0, 10);

  const actionPlan = [
    ...riskRadar.slice(0, 6).map((risk) => ({
      title: `Tratar ${risk.title}`,
      ownerRole: risk.severity === 'critical' ? 'Qualidade / Diretoria' : 'Qualidade',
      deadline: risk.severity === 'critical' ? 'Hoje' : 'Próximas 48h',
      priority: risk.severity,
    })),
    ...(audits.filter((audit) => audit.status === 'planned' && audit.scheduledDate && new Date(audit.scheduledDate).getTime() < now).length > 0 ? [{
      title: 'Reprogramar auditorias atrasadas',
      ownerRole: 'Qualidade',
      deadline: 'Esta semana',
      priority: 'medium' as const,
    }] : []),
  ].slice(0, 10);

  res.json({
    organizationId,
    generatedAt: new Date().toISOString(),
    summary: {
      openNonconformities: openNonconformities.length,
      criticalNonconformities: openNonconformities.filter((item) => item.severity === 'critical').length,
      overdueActions,
      auditsInProgress: audits.filter((audit) => audit.status === 'in_progress').length,
      completedAudits30d: audits.filter((audit) =>
        audit.status === 'completed' &&
        audit.completedAt &&
        new Date(audit.completedAt).getTime() >= now - 1000 * 60 * 60 * 24 * 30
      ).length,
      effectivenessScore,
    },
    audits,
    nonconformities,
    actions,
    riskRadar,
    actionPlan,
  });
}));

router.post('/quality/audits', asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  const organizationId = body.organizationId || req.organizationId;
  if (!organizationId || !body.title) {
    badRequest(res, 'organizationId e title sao obrigatorios');
    return;
  }
  const membership = await requireOrganizationAccess(req as AuthenticatedRequest, organizationId);
  if (!membership) {
    forbidden(res, 'Sem acesso a organizacao informada');
    return;
  }

  const { rows } = await query(
    `INSERT INTO quality_audits (
       id, organization_id, title, scope, audit_type, status, scheduled_date, auditor_id, score, findings_summary, metadata, created_by
     )
     VALUES ($1, $2, $3, $4, COALESCE($5, 'internal'), COALESCE($6, 'planned'), $7, $8, $9, $10, COALESCE($11::jsonb, '{}'::jsonb), $12)
     RETURNING id`,
    [
      randomUUID(),
      organizationId,
      body.title,
      body.scope || null,
      body.auditType || null,
      body.status || null,
      body.scheduledDate || null,
      body.auditorId || null,
      body.score ?? null,
      body.findingsSummary || null,
      JSON.stringify(body.metadata || {}),
      getUser(req as AuthenticatedRequest)?.id || null,
    ]
  );
  const created = await query(`${qualityAuditSelect} WHERE a.id = $1 LIMIT 1`, [rows[0].id]);
  res.status(201).json(created.rows[0]);
}));

router.post('/quality/nonconformities', asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  const organizationId = body.organizationId || req.organizationId;
  if (!organizationId || !body.title) {
    badRequest(res, 'organizationId e title sao obrigatorios');
    return;
  }
  const membership = await requireOrganizationAccess(req as AuthenticatedRequest, organizationId);
  if (!membership) {
    forbidden(res, 'Sem acesso a organizacao informada');
    return;
  }

  const { rows } = await query(
    `INSERT INTO quality_nonconformities (
       id, organization_id, audit_id, client_id, project_id, product_id, source_ticket_id,
       title, description, severity, category, root_cause, containment_action,
       responsible_id, due_date, metadata, created_by
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, COALESCE($10, 'medium'), COALESCE($11, 'process'),
             $12, $13, $14, $15, COALESCE($16::jsonb, '{}'::jsonb), $17)
     RETURNING id`,
    [
      randomUUID(),
      organizationId,
      body.auditId || null,
      body.clientId || null,
      body.projectId || null,
      body.productId || null,
      body.sourceTicketId || null,
      body.title,
      body.description || null,
      body.severity || null,
      body.category || null,
      body.rootCause || null,
      body.containmentAction || null,
      body.responsibleId || null,
      body.dueDate || null,
      JSON.stringify(body.metadata || {}),
      getUser(req as AuthenticatedRequest)?.id || null,
    ]
  );
  const created = await query(`${qualityNonconformitySelect} WHERE n.id = $1 LIMIT 1`, [rows[0].id]);
  res.status(201).json(created.rows[0]);
}));

router.post('/quality/actions', asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  const organizationId = body.organizationId || req.organizationId;
  if (!organizationId || !body.title) {
    badRequest(res, 'organizationId e title sao obrigatorios');
    return;
  }
  const membership = await requireOrganizationAccess(req as AuthenticatedRequest, organizationId);
  if (!membership) {
    forbidden(res, 'Sem acesso a organizacao informada');
    return;
  }

  const { rows } = await query(
    `INSERT INTO quality_actions (
       id, organization_id, nonconformity_id, action_type, title, description, owner_id, due_date, metadata, created_by
     )
     VALUES ($1, $2, $3, COALESCE($4, 'corrective'), $5, $6, $7, $8, COALESCE($9::jsonb, '{}'::jsonb), $10)
     RETURNING id`,
    [
      randomUUID(),
      organizationId,
      body.nonconformityId || null,
      body.actionType || null,
      body.title,
      body.description || null,
      body.ownerId || null,
      body.dueDate || null,
      JSON.stringify(body.metadata || {}),
      getUser(req as AuthenticatedRequest)?.id || null,
    ]
  );

  if (body.nonconformityId) {
    await query(
      "UPDATE quality_nonconformities SET status = CASE WHEN status IN ('open', 'investigating') THEN 'action_plan' ELSE status END, updated_at = NOW() WHERE id = $1",
      [body.nonconformityId]
    );
  }

  const created = await query(`${qualityActionSelect} WHERE qa.id = $1 LIMIT 1`, [rows[0].id]);
  res.status(201).json(created.rows[0]);
}));

const contractSelect = `
  SELECT
    ct.id,
    ct.organization_id AS "organizationId",
    ct.client_id AS "clientId",
    c.company AS "clientName",
    ct.product_id AS "productId",
    p.name AS "productName",
    ct.contract_number AS "contractNumber",
    ct.title,
    ct.contract_type AS "contractType",
    ct.status,
    ct.start_date AS "startDate",
    ct.end_date AS "endDate",
    ct.renewal_notice_days AS "renewalNoticeDays",
    ct.value_monthly AS "valueMonthly",
    ct.value_total AS "valueTotal",
    ct.status_recorrencia AS "recurrenceStatus",
    ct.data_renovacao AS "renewalDate",
    ct.valor_mensal_recorrente AS "monthlyRecurringValue",
    ct.currency,
    ct.adjustment_index AS "adjustmentIndex",
    ct.adjustment_month AS "adjustmentMonth",
    ct.financial_visibility AS "financialVisibility",
    ct.responsible_id AS "responsibleId",
    u.name AS "responsibleName",
    ct.metadata,
    ct.created_by AS "createdBy",
    ct.created_at AS "createdAt",
    ct.updated_at AS "updatedAt"
  FROM client_contracts ct
  LEFT JOIN clients c ON c.id = ct.client_id
  LEFT JOIN products p ON p.id = ct.product_id
  LEFT JOIN users u ON u.id = ct.responsible_id
`;

const contractAdditiveSelect = `
  SELECT
    ca.id,
    ca.organization_id AS "organizationId",
    ca.contract_id AS "contractId",
    ct.title AS "contractTitle",
    ca.additive_number AS "additiveNumber",
    ca.title,
    ca.additive_type AS "additiveType",
    ca.effective_date AS "effectiveDate",
    ca.value_delta AS "valueDelta",
    ca.description,
    ca.metadata,
    ca.created_by AS "createdBy",
    ca.created_at AS "createdAt"
  FROM client_contract_additives ca
  JOIN client_contracts ct ON ct.id = ca.contract_id
`;

const redactContractFinancials = (contract: any, canViewFinancial: boolean) => ({
  ...contract,
  valueMonthly: canViewFinancial ? contract.valueMonthly : null,
  valueTotal: canViewFinancial ? contract.valueTotal : null,
  monthlyRecurringValue: canViewFinancial ? contract.monthlyRecurringValue : null,
});

const redactAdditiveFinancials = (additive: any, canViewFinancial: boolean) => ({
  ...additive,
  valueDelta: canViewFinancial ? additive.valueDelta : null,
});

const contractInvoiceSelect = `
  SELECT
    ci.id,
    ci.organization_id AS "organizationId",
    ci.contract_id AS "contractId",
    ct.title AS "contractTitle",
    ci.client_id AS "clientId",
    c.company AS "clientName",
    ci.invoice_number AS "invoiceNumber",
    ci.reference_month AS "referenceMonth",
    ci.due_date AS "dueDate",
    ci.paid_at AS "paidAt",
    ci.amount,
    ci.currency,
    ci.status,
    ci.payment_method AS "paymentMethod",
    ci.notes,
    ci.metadata,
    ci.created_by AS "createdBy",
    ci.created_at AS "createdAt",
    ci.updated_at AS "updatedAt"
  FROM contract_invoices ci
  JOIN client_contracts ct ON ct.id = ci.contract_id
  LEFT JOIN clients c ON c.id = ci.client_id
`;

const redactInvoiceFinancials = (invoice: any, canViewFinancial: boolean) => ({
  ...invoice,
  amount: canViewFinancial ? invoice.amount : null,
});

const syncPostSalesFinancialRisk = async (invoice: any, actorUserId?: string | null) => {
  if (!invoice?.organizationId || !invoice?.contractId) return;
  const isOverdue = invoice.status === 'overdue' || (
    invoice.status === 'open' &&
    invoice.dueDate &&
    new Date(invoice.dueDate).getTime() < Date.now()
  );
  const recurrenceStatus = isOverdue ? 'inadimplente' : invoice.status === 'paid' ? 'adimplente' : null;
  if (!recurrenceStatus) return;

  await query(
    `UPDATE client_contracts
     SET status_recorrencia = $1,
         updated_at = NOW()
     WHERE id = $2`,
    [recurrenceStatus, invoice.contractId]
  );

  if (!invoice.clientId) return;

  const riskTags = isOverdue ? ['Risco Financeiro'] : [];
  await query(
    `UPDATE clients
     SET metadata = CASE
           WHEN $2::boolean THEN
             jsonb_set(
               metadata || jsonb_build_object('financialRisk', true, 'recurrenceStatus', 'inadimplente'),
               '{postSalesTags}',
               (
                 SELECT jsonb_agg(DISTINCT tag.value)
                 FROM jsonb_array_elements_text(COALESCE(metadata->'postSalesTags', '[]'::jsonb) || $3::jsonb) AS tag(value)
               ),
               true
             )
           ELSE
             (metadata - 'financialRisk') || jsonb_build_object('recurrenceStatus', 'adimplente')
         END,
         updated_at = NOW()
     WHERE id = $1`,
    [invoice.clientId, isOverdue, JSON.stringify(riskTags)]
  );

  if (isOverdue) {
    await query(
      `INSERT INTO customer_success_actions (
         id, organization_id, client_id, title, description, action_type, status, due_date, health_signal, metadata, created_by
       )
       SELECT $1, $2, $3, $4, $5, 'risk_review', 'open', CURRENT_DATE + INTERVAL '2 days', 'risco_financeiro', $6::jsonb, $7
       WHERE NOT EXISTS (
         SELECT 1 FROM customer_success_actions
         WHERE organization_id = $2
           AND client_id = $3
           AND status IN ('open', 'in_progress')
           AND health_signal = 'risco_financeiro'
       )`,
      [
        randomUUID(),
        invoice.organizationId,
        invoice.clientId,
        `Retenção: risco financeiro - ${invoice.clientName || 'Cliente'}`,
        `Cliente marcado como Risco Financeiro pela fatura ${invoice.invoiceNumber || invoice.id}.`,
        JSON.stringify({
          automation: 'financial_default_retention',
          invoiceId: invoice.id,
          contractId: invoice.contractId,
          invoiceNumber: invoice.invoiceNumber || null,
          amount: invoice.amount || null,
        }),
        actorUserId || null,
      ]
    );
  }
};

const collectionActionSelect = `
  SELECT
    cca.id,
    cca.organization_id AS "organizationId",
    cca.invoice_id AS "invoiceId",
    ci.invoice_number AS "invoiceNumber",
    ci.amount AS "invoiceAmount",
    ci.due_date AS "invoiceDueDate",
    cca.contract_id AS "contractId",
    ct.title AS "contractTitle",
    cca.client_id AS "clientId",
    c.company AS "clientName",
    cca.action_type AS "actionType",
    cca.channel,
    cca.status,
    cca.title,
    cca.notes,
    cca.next_action_at AS "nextActionAt",
    cca.promised_payment_date AS "promisedPaymentDate",
    cca.assigned_to AS "assignedTo",
    u.name AS "assignedName",
    cca.metadata,
    cca.created_by AS "createdBy",
    cca.created_at AS "createdAt",
    cca.updated_at AS "updatedAt"
  FROM contract_collection_actions cca
  JOIN contract_invoices ci ON ci.id = cca.invoice_id
  JOIN client_contracts ct ON ct.id = cca.contract_id
  LEFT JOIN clients c ON c.id = cca.client_id
  LEFT JOIN users u ON u.id = cca.assigned_to
`;

const redactCollectionFinancials = (action: any, canViewFinancial: boolean) => ({
  ...action,
  invoiceAmount: canViewFinancial ? action.invoiceAmount : null,
});

const revenueScenarioSelect = `
  SELECT
    rfs.id,
    rfs.organization_id AS "organizationId",
    rfs.name,
    rfs.scenario_type AS "scenarioType",
    rfs.horizon_months AS "horizonMonths",
    rfs.collection_rate AS "collectionRate",
    rfs.churn_rate AS "churnRate",
    rfs.growth_rate AS "growthRate",
    rfs.notes,
    rfs.metadata,
    rfs.created_by AS "createdBy",
    rfs.created_at AS "createdAt",
    rfs.updated_at AS "updatedAt"
  FROM revenue_forecast_scenarios rfs
`;

const contractCostAllocationSelect = `
  SELECT
    cca.id,
    cca.organization_id AS "organizationId",
    cca.contract_id AS "contractId",
    ct.title AS "contractTitle",
    cca.client_id AS "clientId",
    c.company AS "clientName",
    cca.cost_type AS "costType",
    cca.title,
    cca.amount,
    cca.currency,
    cca.competence_month AS "competenceMonth",
    cca.recurrence,
    cca.notes,
    cca.metadata,
    cca.created_by AS "createdBy",
    cca.created_at AS "createdAt",
    cca.updated_at AS "updatedAt"
  FROM contract_cost_allocations cca
  JOIN client_contracts ct ON ct.id = cca.contract_id
  LEFT JOIN clients c ON c.id = cca.client_id
`;

const redactCostFinancials = (allocation: any, canViewFinancial: boolean) => ({
  ...allocation,
  amount: canViewFinancial ? allocation.amount : null,
});

const financialApprovalSelect = `
  SELECT
    far.id,
    far.organization_id AS "organizationId",
    far.entity_type AS "entityType",
    far.entity_id AS "entityId",
    far.request_type AS "requestType",
    far.title,
    far.priority,
    far.status,
    far.amount,
    far.financial_impact AS "financialImpact",
    far.justification,
    far.decision_notes AS "decisionNotes",
    far.requested_by AS "requestedBy",
    requester.name AS "requestedByName",
    far.approved_by AS "approvedBy",
    approver.name AS "approvedByName",
    far.decided_at AS "decidedAt",
    far.metadata,
    far.created_at AS "createdAt",
    far.updated_at AS "updatedAt"
  FROM financial_approval_requests far
  LEFT JOIN users requester ON requester.id = far.requested_by
  LEFT JOIN users approver ON approver.id = far.approved_by
`;

const redactApprovalFinancials = (approval: any, canViewFinancial: boolean) => ({
  ...approval,
  amount: canViewFinancial ? approval.amount : null,
  financialImpact: canViewFinancial ? approval.financialImpact : null,
});

router.get('/organizations/:id/contracts', asyncHandler(async (req, res) => {
  const organizationId = String(req.params.id);
  const membership = await requireOrganizationAccess(req as AuthenticatedRequest, organizationId);
  if (!membership) {
    forbidden(res, 'Sem acesso a organizacao informada');
    return;
  }
  const canViewFinancial = canViewFinancialData(req as AuthenticatedRequest, membership);

  const [contractResult, additiveResult] = await Promise.all([
    query(
      `${contractSelect}
       WHERE ct.organization_id = $1
       ORDER BY CASE ct.status WHEN 'active' THEN 1 WHEN 'draft' THEN 2 WHEN 'suspended' THEN 3 ELSE 4 END,
                ct.end_date ASC`,
      [organizationId]
    ),
    query(
      `${contractAdditiveSelect}
       WHERE ca.organization_id = $1
       ORDER BY ca.effective_date DESC, ca.created_at DESC
       LIMIT 80`,
      [organizationId]
    ),
  ]);

  const now = Date.now();
  const dayMs = 1000 * 60 * 60 * 24;
  const activeContracts = contractResult.rows.filter((contract) => contract.status === 'active');
  const alerts = contractResult.rows
    .filter((contract) => ['active', 'suspended'].includes(contract.status))
    .map((contract) => {
      const daysToEnd = Math.ceil((new Date(contract.endDate).getTime() - now) / dayMs);
      if (daysToEnd < 0) {
        return {
          contractId: contract.id,
          contractTitle: contract.title,
          clientName: contract.clientName,
          severity: 'critical' as const,
          title: 'Contrato vencido',
          description: `${contract.title} venceu há ${Math.abs(daysToEnd)} dias.`,
          dueDate: contract.endDate,
        };
      }
      if (daysToEnd <= Number(contract.renewalNoticeDays || 60)) {
        return {
          contractId: contract.id,
          contractTitle: contract.title,
          clientName: contract.clientName,
          severity: daysToEnd <= 15 ? 'high' as const : 'medium' as const,
          title: 'Renovação próxima',
          description: `${contract.title} vence em ${daysToEnd} dias.`,
          dueDate: contract.endDate,
        };
      }
      const adjustmentMonth = Number(contract.adjustmentMonth || 0);
      const currentMonth = new Date().getMonth() + 1;
      if (adjustmentMonth === currentMonth) {
        return {
          contractId: contract.id,
          contractTitle: contract.title,
          clientName: contract.clientName,
          severity: 'medium' as const,
          title: 'Reajuste no mês',
          description: `${contract.adjustmentIndex || 'Índice'} previsto para este mês.`,
          dueDate: contract.endDate,
        };
      }
      return null;
    })
    .filter(Boolean)
    .slice(0, 12);

  const monthlyRecurringRevenue = canViewFinancial
    ? activeContracts.reduce((total, contract) => total + Number(contract.valueMonthly || 0), 0)
    : null;

  res.json({
    organizationId,
    generatedAt: new Date().toISOString(),
    canViewFinancial,
    summary: {
      activeContracts: activeContracts.length,
      expiringSoon: alerts.filter((alert: any) => alert.title === 'Renovação próxima').length,
      overdueRenewals: alerts.filter((alert: any) => alert.title === 'Contrato vencido').length,
      annualRecurringRevenue: canViewFinancial ? Number(monthlyRecurringRevenue || 0) * 12 : null,
      monthlyRecurringRevenue,
      pendingAdditives: additiveResult.rows.length,
    },
    contracts: contractResult.rows.map((contract) => redactContractFinancials(contract, canViewFinancial)),
    additives: additiveResult.rows.map((additive) => redactAdditiveFinancials(additive, canViewFinancial)),
    alerts,
  });
}));

router.post('/contracts', asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  const organizationId = body.organizationId || req.organizationId;
  if (!organizationId || !body.contractNumber || !body.title || !body.startDate || !body.endDate) {
    badRequest(res, 'organizationId, contractNumber, title, startDate e endDate sao obrigatorios');
    return;
  }
  const membership = await requireOrganizationAccess(req as AuthenticatedRequest, organizationId);
  if (!membership || !canViewFinancialData(req as AuthenticatedRequest, membership) || !(await hasOperationalPermission(organizationId, membership, 'contract', 'manage'))) {
    forbidden(res, 'Sem permissao para gerenciar contratos financeiros');
    return;
  }

  const { rows } = await query(
    `INSERT INTO client_contracts (
       id, organization_id, client_id, product_id, contract_number, title, contract_type, status,
       start_date, end_date, renewal_notice_days, value_monthly, value_total, currency,
       status_recorrencia, data_renovacao, valor_mensal_recorrente,
       adjustment_index, adjustment_month, financial_visibility, responsible_id, metadata, created_by
     )
     VALUES ($1, $2, $3, $4, $5, $6, COALESCE($7, 'subscription'), COALESCE($8, 'draft'),
             $9, $10, COALESCE($11, 60), $12, $13, COALESCE($14, 'BRL'),
             COALESCE($15, 'adimplente'), COALESCE($16, $10::date), COALESCE($17, $12),
             $18, $19, COALESCE($20, 'restricted'), $21, COALESCE($22::jsonb, '{}'::jsonb), $23)
     ON CONFLICT (organization_id, contract_number) DO UPDATE
     SET title = EXCLUDED.title,
         status = EXCLUDED.status,
         end_date = EXCLUDED.end_date,
         value_monthly = EXCLUDED.value_monthly,
         value_total = EXCLUDED.value_total,
         status_recorrencia = EXCLUDED.status_recorrencia,
         data_renovacao = EXCLUDED.data_renovacao,
         valor_mensal_recorrente = EXCLUDED.valor_mensal_recorrente,
         updated_at = NOW()
     RETURNING id`,
    [
      randomUUID(),
      organizationId,
      body.clientId || null,
      body.productId || null,
      body.contractNumber,
      body.title,
      body.contractType || null,
      body.status || null,
      body.startDate,
      body.endDate,
      body.renewalNoticeDays || 60,
      body.valueMonthly ?? null,
      body.valueTotal ?? null,
      body.currency || null,
      body.recurrenceStatus || body.statusRecorrencia || null,
      body.renewalDate || body.dataRenovacao || null,
      body.monthlyRecurringValue ?? body.valorMensalRecorrente ?? null,
      body.adjustmentIndex || null,
      body.adjustmentMonth ?? null,
      body.financialVisibility || null,
      body.responsibleId || null,
      JSON.stringify(body.metadata || {}),
      getUser(req as AuthenticatedRequest)?.id || null,
    ]
  );
  const created = await query(`${contractSelect} WHERE ct.id = $1 LIMIT 1`, [rows[0].id]);
  await auditPlatformEvent(req as AuthenticatedRequest, {
    organizationId,
    action: 'contract.upsert',
    resource: 'client_contracts',
    resourceId: rows[0].id,
    newValue: created.rows[0],
    details: { contractNumber: body.contractNumber, title: body.title },
    severity: 'warning',
  });
  res.status(201).json(created.rows[0]);
}));

router.post('/contracts/:id/additives', asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  if (!body.additiveNumber || !body.title) {
    badRequest(res, 'additiveNumber e title sao obrigatorios');
    return;
  }
  const current = await query('SELECT organization_id FROM client_contracts WHERE id = $1 LIMIT 1', [req.params.id]);
  const organizationId = current.rows[0]?.organization_id;
  if (!organizationId) {
    res.status(404).json({ error: 'Contrato nao encontrado' });
    return;
  }
  const membership = await requireOrganizationAccess(req as AuthenticatedRequest, organizationId);
  if (!membership || !canViewFinancialData(req as AuthenticatedRequest, membership) || !(await hasOperationalPermission(organizationId, membership, 'contract', 'manage'))) {
    forbidden(res, 'Sem permissao para gerenciar aditivos');
    return;
  }

  const { rows } = await query(
    `INSERT INTO client_contract_additives (
       id, organization_id, contract_id, additive_number, title, additive_type, effective_date, value_delta, description, metadata, created_by
     )
     VALUES ($1, $2, $3, $4, $5, COALESCE($6, 'scope'), COALESCE($7, CURRENT_DATE), $8, $9, COALESCE($10::jsonb, '{}'::jsonb), $11)
     RETURNING id`,
    [
      randomUUID(),
      organizationId,
      req.params.id,
      body.additiveNumber,
      body.title,
      body.additiveType || null,
      body.effectiveDate || null,
      body.valueDelta ?? null,
      body.description || null,
      JSON.stringify(body.metadata || {}),
      getUser(req as AuthenticatedRequest)?.id || null,
    ]
  );
  const created = await query(`${contractAdditiveSelect} WHERE ca.id = $1 LIMIT 1`, [rows[0].id]);
  await auditPlatformEvent(req as AuthenticatedRequest, {
    organizationId,
    action: 'contract_additive.create',
    resource: 'client_contract_additives',
    resourceId: rows[0].id,
    newValue: created.rows[0],
    details: { contractId: req.params.id, additiveNumber: body.additiveNumber },
    severity: 'warning',
  });
  res.status(201).json(created.rows[0]);
}));

router.get('/organizations/:id/contract-billing', asyncHandler(async (req, res) => {
  const organizationId = String(req.params.id);
  const membership = await requireOrganizationAccess(req as AuthenticatedRequest, organizationId);
  if (!membership) {
    forbidden(res, 'Sem acesso a organizacao informada');
    return;
  }
  const canViewFinancial = canViewFinancialData(req as AuthenticatedRequest, membership);

  const invoiceResult = await query(
    `${contractInvoiceSelect}
     WHERE ci.organization_id = $1
     ORDER BY CASE ci.status WHEN 'overdue' THEN 1 WHEN 'open' THEN 2 WHEN 'draft' THEN 3 WHEN 'paid' THEN 4 ELSE 5 END,
              ci.due_date ASC
     LIMIT 160`,
    [organizationId]
  );

  const now = Date.now();
  const dayMs = 1000 * 60 * 60 * 24;
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const next30 = new Date();
  next30.setDate(next30.getDate() + 30);

  const openInvoices = invoiceResult.rows.filter((invoice) => ['draft', 'open'].includes(invoice.status));
  const overdueInvoices = invoiceResult.rows.filter((invoice) => (
    invoice.status === 'overdue' || (invoice.status === 'open' && new Date(invoice.dueDate).getTime() < now)
  ));
  const paidThisMonth = invoiceResult.rows.filter((invoice) => (
    invoice.status === 'paid' && invoice.paidAt && new Date(invoice.paidAt).getTime() >= monthStart.getTime()
  ));
  const forecastNext30Days = openInvoices.filter((invoice) => {
    const due = new Date(invoice.dueDate).getTime();
    return due >= now && due <= next30.getTime();
  });

  const alerts = invoiceResult.rows
    .filter((invoice) => ['open', 'overdue'].includes(invoice.status))
    .map((invoice) => {
      const daysToDue = Math.ceil((new Date(invoice.dueDate).getTime() - now) / dayMs);
      if (invoice.status === 'overdue' || daysToDue < 0) {
        return {
          invoiceId: invoice.id,
          invoiceNumber: invoice.invoiceNumber,
          contractTitle: invoice.contractTitle,
          clientName: invoice.clientName,
          severity: 'critical' as const,
          title: 'Fatura vencida',
          description: `${invoice.invoiceNumber} venceu ha ${Math.abs(daysToDue)} dias.`,
          dueDate: invoice.dueDate,
        };
      }
      if (daysToDue <= 7) {
        return {
          invoiceId: invoice.id,
          invoiceNumber: invoice.invoiceNumber,
          contractTitle: invoice.contractTitle,
          clientName: invoice.clientName,
          severity: daysToDue <= 2 ? 'high' as const : 'medium' as const,
          title: 'Vencimento proximo',
          description: `${invoice.invoiceNumber} vence em ${daysToDue} dias.`,
          dueDate: invoice.dueDate,
        };
      }
      return null;
    })
    .filter(Boolean)
    .slice(0, 12);

  res.json({
    organizationId,
    generatedAt: new Date().toISOString(),
    canViewFinancial,
    summary: {
      openAmount: canViewFinancial ? openInvoices.reduce((total, invoice) => total + Number(invoice.amount || 0), 0) : null,
      overdueAmount: canViewFinancial ? overdueInvoices.reduce((total, invoice) => total + Number(invoice.amount || 0), 0) : null,
      paidThisMonth: canViewFinancial ? paidThisMonth.reduce((total, invoice) => total + Number(invoice.amount || 0), 0) : null,
      forecastNext30Days: canViewFinancial ? forecastNext30Days.reduce((total, invoice) => total + Number(invoice.amount || 0), 0) : null,
      openInvoices: openInvoices.length,
      overdueInvoices: overdueInvoices.length,
      paidInvoices: paidThisMonth.length,
    },
    invoices: invoiceResult.rows.map((invoice) => redactInvoiceFinancials(invoice, canViewFinancial)),
    alerts,
  });
}));

router.post('/contract-invoices', asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  const organizationId = body.organizationId || req.organizationId;
  if (!organizationId || !body.contractId || !body.invoiceNumber || !body.referenceMonth || !body.dueDate) {
    badRequest(res, 'organizationId, contractId, invoiceNumber, referenceMonth e dueDate sao obrigatorios');
    return;
  }
  const membership = await requireOrganizationAccess(req as AuthenticatedRequest, organizationId);
  if (!membership || !canViewFinancialData(req as AuthenticatedRequest, membership) || !(await hasOperationalPermission(organizationId, membership, 'financial', 'decide'))) {
    forbidden(res, 'Sem permissao para gerenciar faturamento');
    return;
  }

  const contract = await query(
    'SELECT organization_id, client_id FROM client_contracts WHERE id = $1 AND organization_id = $2 LIMIT 1',
    [body.contractId, organizationId]
  );
  if (!contract.rows[0]) {
    res.status(404).json({ error: 'Contrato nao encontrado' });
    return;
  }

  const { rows } = await query(
    `INSERT INTO contract_invoices (
       id, organization_id, contract_id, client_id, invoice_number, reference_month, due_date,
       amount, currency, status, payment_method, notes, metadata, created_by
     )
     VALUES ($1, $2, $3, COALESCE($4, $5), $6, $7, $8, $9, COALESCE($10, 'BRL'), COALESCE($11, 'open'),
             $12, $13, COALESCE($14::jsonb, '{}'::jsonb), $15)
     ON CONFLICT (organization_id, invoice_number) DO UPDATE
     SET contract_id = EXCLUDED.contract_id,
         client_id = EXCLUDED.client_id,
         reference_month = EXCLUDED.reference_month,
         due_date = EXCLUDED.due_date,
         amount = EXCLUDED.amount,
         status = EXCLUDED.status,
         updated_at = NOW()
     RETURNING id`,
    [
      randomUUID(),
      organizationId,
      body.contractId,
      body.clientId || null,
      contract.rows[0].client_id || null,
      body.invoiceNumber,
      body.referenceMonth,
      body.dueDate,
      body.amount ?? 0,
      body.currency || null,
      body.status || null,
      body.paymentMethod || null,
      body.notes || null,
      JSON.stringify(body.metadata || {}),
      getUser(req as AuthenticatedRequest)?.id || null,
    ]
  );
  const created = await query(`${contractInvoiceSelect} WHERE ci.id = $1 LIMIT 1`, [rows[0].id]);
  await syncPostSalesFinancialRisk(created.rows[0], getUser(req as AuthenticatedRequest)?.id || null);
  await auditPlatformEvent(req as AuthenticatedRequest, {
    organizationId,
    action: 'contract_invoice.upsert',
    resource: 'contract_invoices',
    resourceId: rows[0].id,
    newValue: created.rows[0],
    details: { invoiceNumber: body.invoiceNumber, contractId: body.contractId },
    severity: 'warning',
  });
  res.status(201).json(created.rows[0]);
}));

router.patch('/contract-invoices/:id', asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  const current = await query(`${contractInvoiceSelect} WHERE ci.id = $1 LIMIT 1`, [req.params.id]);
  const organizationId = current.rows[0]?.organizationId;
  if (!organizationId) {
    res.status(404).json({ error: 'Fatura nao encontrada' });
    return;
  }
  const membership = await requireOrganizationAccess(req as AuthenticatedRequest, organizationId);
  if (!membership || !canViewFinancialData(req as AuthenticatedRequest, membership) || !(await hasOperationalPermission(organizationId, membership, 'financial', 'decide'))) {
    forbidden(res, 'Sem permissao para atualizar faturamento');
    return;
  }

  const { rows } = await query(
    `UPDATE contract_invoices
     SET status = COALESCE($2, status),
         paid_at = CASE
           WHEN $2 = 'paid' THEN COALESCE($3::timestamptz, NOW())
           WHEN $2 IN ('open', 'draft', 'overdue', 'cancelled') THEN $3::timestamptz
           ELSE paid_at
         END,
         payment_method = COALESCE($4, payment_method),
         notes = COALESCE($5, notes),
         amount = COALESCE($6, amount),
         due_date = COALESCE($7, due_date),
         updated_at = NOW()
     WHERE id = $1
     RETURNING id`,
    [
      req.params.id,
      body.status || null,
      body.paidAt ?? null,
      body.paymentMethod || null,
      body.notes || null,
      body.amount ?? null,
      body.dueDate || null,
    ]
  );
  const updated = await query(`${contractInvoiceSelect} WHERE ci.id = $1 LIMIT 1`, [rows[0].id]);
  await syncPostSalesFinancialRisk(updated.rows[0], getUser(req as AuthenticatedRequest)?.id || null);
  await auditPlatformEvent(req as AuthenticatedRequest, {
    organizationId,
    action: 'contract_invoice.update',
    resource: 'contract_invoices',
    resourceId: rows[0].id,
    previousValue: current.rows[0],
    newValue: updated.rows[0],
    details: { status: body.status, dueDate: body.dueDate },
    severity: body.status === 'paid' ? 'info' : 'warning',
  });
  res.json(updated.rows[0]);
}));

router.get('/organizations/:id/contract-collections', asyncHandler(async (req, res) => {
  const organizationId = String(req.params.id);
  const membership = await requireOrganizationAccess(req as AuthenticatedRequest, organizationId);
  if (!membership) {
    forbidden(res, 'Sem acesso a organizacao informada');
    return;
  }
  const canViewFinancial = canViewFinancialData(req as AuthenticatedRequest, membership);

  const [actionResult, invoiceResult] = await Promise.all([
    query(
      `${collectionActionSelect}
       WHERE cca.organization_id = $1
       ORDER BY CASE cca.status WHEN 'planned' THEN 1 WHEN 'sent' THEN 2 WHEN 'answered' THEN 3 WHEN 'promised' THEN 4 ELSE 5 END,
                cca.next_action_at ASC NULLS LAST,
                cca.created_at DESC
       LIMIT 120`,
      [organizationId]
    ),
    query(
      `${contractInvoiceSelect}
       WHERE ci.organization_id = $1
         AND ci.status IN ('open', 'overdue')
       ORDER BY ci.due_date ASC
       LIMIT 80`,
      [organizationId]
    ),
  ]);

  const now = Date.now();
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const overdueInvoices = invoiceResult.rows.filter((invoice) => (
    invoice.status === 'overdue' || new Date(invoice.dueDate).getTime() < now
  ));
  const plannedActions = actionResult.rows.filter((action) => ['planned', 'sent', 'answered'].includes(action.status));
  const promisedActions = actionResult.rows.filter((action) => action.status === 'promised');
  const resolvedThisMonth = actionResult.rows.filter((action) => (
    action.status === 'resolved' && new Date(action.updatedAt).getTime() >= monthStart.getTime()
  ));

  res.json({
    organizationId,
    generatedAt: new Date().toISOString(),
    canViewFinancial,
    summary: {
      overdueInvoices: overdueInvoices.length,
      plannedActions: plannedActions.length,
      promisedPayments: promisedActions.length,
      resolvedThisMonth: resolvedThisMonth.length,
      overdueAmount: canViewFinancial ? overdueInvoices.reduce((total, invoice) => total + Number(invoice.amount || 0), 0) : null,
      promisedAmount: canViewFinancial ? promisedActions.reduce((total, action) => total + Number(action.invoiceAmount || 0), 0) : null,
    },
    actions: actionResult.rows.map((action) => redactCollectionFinancials(action, canViewFinancial)),
    candidateInvoices: invoiceResult.rows.map((invoice) => redactInvoiceFinancials(invoice, canViewFinancial)),
  });
}));

router.post('/contract-collection-actions', asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  const organizationId = body.organizationId || req.organizationId;
  if (!organizationId || !body.invoiceId || !body.title) {
    badRequest(res, 'organizationId, invoiceId e title sao obrigatorios');
    return;
  }
  const membership = await requireOrganizationAccess(req as AuthenticatedRequest, organizationId);
  if (!membership || !canViewFinancialData(req as AuthenticatedRequest, membership) || !(await hasOperationalPermission(organizationId, membership, 'financial', 'decide'))) {
    forbidden(res, 'Sem permissao para gerenciar cobrancas');
    return;
  }

  const invoice = await query(
    'SELECT organization_id, contract_id, client_id FROM contract_invoices WHERE id = $1 AND organization_id = $2 LIMIT 1',
    [body.invoiceId, organizationId]
  );
  if (!invoice.rows[0]) {
    res.status(404).json({ error: 'Fatura nao encontrada' });
    return;
  }

  const { rows } = await query(
    `INSERT INTO contract_collection_actions (
       id, organization_id, invoice_id, contract_id, client_id, action_type, channel, status,
       title, notes, next_action_at, promised_payment_date, assigned_to, metadata, created_by
     )
     VALUES ($1, $2, $3, $4, $5, COALESCE($6, 'reminder'), COALESCE($7, 'email'), COALESCE($8, 'planned'),
             $9, $10, $11, $12, $13, COALESCE($14::jsonb, '{}'::jsonb), $15)
     RETURNING id`,
    [
      randomUUID(),
      organizationId,
      body.invoiceId,
      invoice.rows[0].contract_id,
      invoice.rows[0].client_id || null,
      body.actionType || null,
      body.channel || null,
      body.status || null,
      body.title,
      body.notes || null,
      body.nextActionAt || null,
      body.promisedPaymentDate || null,
      body.assignedTo || null,
      JSON.stringify(body.metadata || {}),
      getUser(req as AuthenticatedRequest)?.id || null,
    ]
  );
  const created = await query(`${collectionActionSelect} WHERE cca.id = $1 LIMIT 1`, [rows[0].id]);
  await auditPlatformEvent(req as AuthenticatedRequest, {
    organizationId,
    action: 'collection_action.create',
    resource: 'contract_collection_actions',
    resourceId: rows[0].id,
    newValue: created.rows[0],
    details: { invoiceId: body.invoiceId, actionType: body.actionType },
    severity: 'warning',
  });
  res.status(201).json(created.rows[0]);
}));

router.patch('/contract-collection-actions/:id', asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  const current = await query(`${collectionActionSelect} WHERE cca.id = $1 LIMIT 1`, [req.params.id]);
  const organizationId = current.rows[0]?.organizationId;
  if (!organizationId) {
    res.status(404).json({ error: 'Acao de cobranca nao encontrada' });
    return;
  }
  const membership = await requireOrganizationAccess(req as AuthenticatedRequest, organizationId);
  if (!membership || !canViewFinancialData(req as AuthenticatedRequest, membership) || !(await hasOperationalPermission(organizationId, membership, 'financial', 'decide'))) {
    forbidden(res, 'Sem permissao para atualizar cobrancas');
    return;
  }

  const { rows } = await query(
    `UPDATE contract_collection_actions
     SET status = COALESCE($2, status),
         notes = COALESCE($3, notes),
         next_action_at = COALESCE($4, next_action_at),
         promised_payment_date = COALESCE($5, promised_payment_date),
         updated_at = NOW()
     WHERE id = $1
     RETURNING id`,
    [
      req.params.id,
      body.status || null,
      body.notes || null,
      body.nextActionAt ?? null,
      body.promisedPaymentDate ?? null,
    ]
  );
  const updated = await query(`${collectionActionSelect} WHERE cca.id = $1 LIMIT 1`, [rows[0].id]);
  await auditPlatformEvent(req as AuthenticatedRequest, {
    organizationId,
    action: 'collection_action.update',
    resource: 'contract_collection_actions',
    resourceId: rows[0].id,
    previousValue: current.rows[0],
    newValue: updated.rows[0],
    details: { status: body.status },
    severity: body.status === 'resolved' ? 'info' : 'warning',
  });
  res.json(updated.rows[0]);
}));

router.get('/organizations/:id/revenue-forecast', asyncHandler(async (req, res) => {
  const organizationId = String(req.params.id);
  const membership = await requireOrganizationAccess(req as AuthenticatedRequest, organizationId);
  if (!membership) {
    forbidden(res, 'Sem acesso a organizacao informada');
    return;
  }
  const canViewFinancial = canViewFinancialData(req as AuthenticatedRequest, membership);

  const [invoiceResult, contractResult, scenarioResult] = await Promise.all([
    query(
      `${contractInvoiceSelect}
       WHERE ci.organization_id = $1
         AND ci.status IN ('open', 'overdue', 'paid')
       ORDER BY ci.due_date ASC
       LIMIT 240`,
      [organizationId]
    ),
    query(
      `${contractSelect}
       WHERE ct.organization_id = $1
         AND ct.status = 'active'
       ORDER BY ct.end_date ASC`,
      [organizationId]
    ),
    query(
      `${revenueScenarioSelect}
       WHERE rfs.organization_id = $1
       ORDER BY rfs.created_at DESC
       LIMIT 20`,
      [organizationId]
    ),
  ]);

  const baseScenario = scenarioResult.rows[0] || {
    collectionRate: 90,
    churnRate: 0,
    growthRate: 0,
    horizonMonths: 6,
  };
  const horizon = Math.max(1, Math.min(Number(baseScenario.horizonMonths || 6), 12));
  const start = new Date();
  start.setDate(1);
  start.setHours(0, 0, 0, 0);
  const recurringBase = contractResult.rows.reduce((total, contract) => total + Number(contract.valueMonthly || 0), 0);
  const collectionFactor = Number(baseScenario.collectionRate || 90) / 100;
  const churnFactor = Number(baseScenario.churnRate || 0) / 100;
  const growthFactor = Number(baseScenario.growthRate || 0) / 100;

  const buckets = Array.from({ length: horizon }).map((_, index) => {
    const bucketStart = new Date(start);
    bucketStart.setMonth(start.getMonth() + index);
    const bucketEnd = new Date(bucketStart);
    bucketEnd.setMonth(bucketStart.getMonth() + 1);
    const invoiced = invoiceResult.rows
      .filter((invoice) => {
        const due = new Date(invoice.dueDate).getTime();
        return due >= bucketStart.getTime() && due < bucketEnd.getTime();
      })
      .reduce((total, invoice) => total + Number(invoice.amount || 0), 0);
    const recurring = recurringBase * Math.max(0, 1 - churnFactor + growthFactor);
    const projected = (invoiced + recurring) * collectionFactor;

    return {
      month: bucketStart.toISOString().slice(0, 7),
      label: bucketStart.toLocaleDateString('pt-BR', { month: 'short', year: '2-digit' }),
      invoiced: canViewFinancial ? invoiced : null,
      recurring: canViewFinancial ? recurring : null,
      projected: canViewFinancial ? projected : null,
    };
  });

  const openReceivables = invoiceResult.rows
    .filter((invoice) => ['open', 'overdue'].includes(invoice.status))
    .reduce((total, invoice) => total + Number(invoice.amount || 0), 0);
  const atRiskRevenue = invoiceResult.rows
    .filter((invoice) => invoice.status === 'overdue')
    .reduce((total, invoice) => total + Number(invoice.amount || 0), 0);
  const projectedRevenue = buckets.reduce((total, bucket) => total + Number(bucket.projected || 0), 0);

  res.json({
    organizationId,
    generatedAt: new Date().toISOString(),
    canViewFinancial,
    summary: {
      projectedRevenue: canViewFinancial ? projectedRevenue : null,
      openReceivables: canViewFinancial ? openReceivables : null,
      recurringBase: canViewFinancial ? recurringBase : null,
      atRiskRevenue: canViewFinancial ? atRiskRevenue : null,
      activeContracts: contractResult.rows.length,
      scenarioCount: scenarioResult.rows.length,
    },
    buckets,
    scenarios: scenarioResult.rows,
  });
}));

router.post('/revenue-forecast-scenarios', asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  const organizationId = body.organizationId || req.organizationId;
  if (!organizationId || !body.name) {
    badRequest(res, 'organizationId e name sao obrigatorios');
    return;
  }
  const membership = await requireOrganizationAccess(req as AuthenticatedRequest, organizationId);
  if (!membership || !canViewFinancialData(req as AuthenticatedRequest, membership) || !(await hasOperationalPermission(organizationId, membership, 'financial', 'decide'))) {
    forbidden(res, 'Sem permissao para gerenciar previsao financeira');
    return;
  }

  const { rows } = await query(
    `INSERT INTO revenue_forecast_scenarios (
       id, organization_id, name, scenario_type, horizon_months, collection_rate, churn_rate,
       growth_rate, notes, metadata, created_by
     )
     VALUES ($1, $2, $3, COALESCE($4, 'base'), COALESCE($5, 6), COALESCE($6, 90),
             COALESCE($7, 0), COALESCE($8, 0), $9, COALESCE($10::jsonb, '{}'::jsonb), $11)
     RETURNING id`,
    [
      randomUUID(),
      organizationId,
      body.name,
      body.scenarioType || null,
      body.horizonMonths || null,
      body.collectionRate ?? null,
      body.churnRate ?? null,
      body.growthRate ?? null,
      body.notes || null,
      JSON.stringify(body.metadata || {}),
      getUser(req as AuthenticatedRequest)?.id || null,
    ]
  );
  const created = await query(`${revenueScenarioSelect} WHERE rfs.id = $1 LIMIT 1`, [rows[0].id]);
  await auditPlatformEvent(req as AuthenticatedRequest, {
    organizationId,
    action: 'revenue_forecast_scenario.create',
    resource: 'revenue_forecast_scenarios',
    resourceId: rows[0].id,
    newValue: created.rows[0],
    details: { scenarioType: body.scenarioType, horizonMonths: body.horizonMonths },
    severity: 'warning',
  });
  res.status(201).json(created.rows[0]);
}));

router.get('/organizations/:id/contract-profitability', asyncHandler(async (req, res) => {
  const organizationId = String(req.params.id);
  const membership = await requireOrganizationAccess(req as AuthenticatedRequest, organizationId);
  if (!membership) {
    forbidden(res, 'Sem acesso a organizacao informada');
    return;
  }
  const canViewFinancial = canViewFinancialData(req as AuthenticatedRequest, membership);

  const [contractResult, invoiceResult, costResult] = await Promise.all([
    query(
      `${contractSelect}
       WHERE ct.organization_id = $1
       ORDER BY ct.updated_at DESC`,
      [organizationId]
    ),
    query(
      'SELECT contract_id, SUM(amount) AS revenue FROM contract_invoices WHERE organization_id = $1 AND status <> $2 GROUP BY contract_id',
      [organizationId, 'cancelled']
    ),
    query(
      `${contractCostAllocationSelect}
       WHERE cca.organization_id = $1
       ORDER BY cca.competence_month DESC, cca.created_at DESC
       LIMIT 160`,
      [organizationId]
    ),
  ]);

  const revenueByContract = new Map<string, number>(
    invoiceResult.rows.map((row) => [String(row.contract_id), Number(row.revenue || 0)])
  );
  const costByContract = new Map<string, number>();
  costResult.rows.forEach((allocation) => {
    costByContract.set(allocation.contractId, (costByContract.get(allocation.contractId) || 0) + Number(allocation.amount || 0));
  });

  const contracts = contractResult.rows.map((contract) => {
    const revenue = revenueByContract.get(contract.id) || Number(contract.valueTotal || 0) || (Number(contract.valueMonthly || 0) * 12);
    const cost = costByContract.get(contract.id) || 0;
    const margin = revenue - cost;
    const marginPercent = revenue > 0 ? (margin / revenue) * 100 : 0;
    const status = marginPercent < 15 ? 'critical' : marginPercent < 30 ? 'watch' : 'healthy';
    return {
      contractId: contract.id,
      contractTitle: contract.title,
      clientName: contract.clientName,
      revenue: canViewFinancial ? revenue : null,
      cost: canViewFinancial ? cost : null,
      margin: canViewFinancial ? margin : null,
      marginPercent: canViewFinancial ? marginPercent : null,
      status,
    };
  });

  const totalRevenue = contracts.reduce((total, contract: any) => total + Number(contract.revenue || 0), 0);
  const totalCost = contracts.reduce((total, contract: any) => total + Number(contract.cost || 0), 0);
  const grossMargin = totalRevenue - totalCost;

  res.json({
    organizationId,
    generatedAt: new Date().toISOString(),
    canViewFinancial,
    summary: {
      totalRevenue: canViewFinancial ? totalRevenue : null,
      totalCost: canViewFinancial ? totalCost : null,
      grossMargin: canViewFinancial ? grossMargin : null,
      grossMarginPercent: canViewFinancial && totalRevenue > 0 ? (grossMargin / totalRevenue) * 100 : null,
      lowMarginContracts: contracts.filter((contract: any) => contract.status !== 'healthy').length,
      contractsAnalyzed: contracts.length,
    },
    contracts,
    allocations: costResult.rows.map((allocation) => redactCostFinancials(allocation, canViewFinancial)),
  });
}));

router.post('/contract-cost-allocations', asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  const organizationId = body.organizationId || req.organizationId;
  if (!organizationId || !body.contractId || !body.title) {
    badRequest(res, 'organizationId, contractId e title sao obrigatorios');
    return;
  }
  const membership = await requireOrganizationAccess(req as AuthenticatedRequest, organizationId);
  if (!membership || !canViewFinancialData(req as AuthenticatedRequest, membership) || !(await hasOperationalPermission(organizationId, membership, 'financial', 'decide'))) {
    forbidden(res, 'Sem permissao para gerenciar custos contratuais');
    return;
  }

  const contract = await query(
    'SELECT organization_id, client_id FROM client_contracts WHERE id = $1 AND organization_id = $2 LIMIT 1',
    [body.contractId, organizationId]
  );
  if (!contract.rows[0]) {
    res.status(404).json({ error: 'Contrato nao encontrado' });
    return;
  }

  const { rows } = await query(
    `INSERT INTO contract_cost_allocations (
       id, organization_id, contract_id, client_id, cost_type, title, amount, currency,
       competence_month, recurrence, notes, metadata, created_by
     )
     VALUES ($1, $2, $3, COALESCE($4, $5), COALESCE($6, 'service'), $7, $8, COALESCE($9, 'BRL'),
             COALESCE($10, date_trunc('month', CURRENT_DATE)::date), COALESCE($11, 'one_time'),
             $12, COALESCE($13::jsonb, '{}'::jsonb), $14)
     RETURNING id`,
    [
      randomUUID(),
      organizationId,
      body.contractId,
      body.clientId || null,
      contract.rows[0].client_id || null,
      body.costType || null,
      body.title,
      body.amount ?? 0,
      body.currency || null,
      body.competenceMonth || null,
      body.recurrence || null,
      body.notes || null,
      JSON.stringify(body.metadata || {}),
      getUser(req as AuthenticatedRequest)?.id || null,
    ]
  );
  const created = await query(`${contractCostAllocationSelect} WHERE cca.id = $1 LIMIT 1`, [rows[0].id]);
  await auditPlatformEvent(req as AuthenticatedRequest, {
    organizationId,
    action: 'contract_cost_allocation.create',
    resource: 'contract_cost_allocations',
    resourceId: rows[0].id,
    newValue: created.rows[0],
    details: { contractId: body.contractId, costType: body.costType },
    severity: 'warning',
  });
  res.status(201).json(created.rows[0]);
}));

router.get('/organizations/:id/financial-approvals', asyncHandler(async (req, res) => {
  const organizationId = String(req.params.id);
  const membership = await requireOrganizationAccess(req as AuthenticatedRequest, organizationId);
  if (!membership) {
    forbidden(res, 'Sem acesso a organizacao informada');
    return;
  }
  const canViewFinancial = canViewFinancialData(req as AuthenticatedRequest, membership);

  const approvalResult = await query(
    `${financialApprovalSelect}
     WHERE far.organization_id = $1
     ORDER BY CASE far.status WHEN 'pending' THEN 1 WHEN 'approved' THEN 2 WHEN 'rejected' THEN 3 ELSE 4 END,
              CASE far.priority WHEN 'critical' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 ELSE 4 END,
              far.created_at DESC
     LIMIT 160`,
    [organizationId]
  );

  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const pending = approvalResult.rows.filter((request) => request.status === 'pending');
  const approvedThisMonth = approvalResult.rows.filter((request) => (
    request.status === 'approved' && request.decidedAt && new Date(request.decidedAt).getTime() >= monthStart.getTime()
  ));
  const rejectedThisMonth = approvalResult.rows.filter((request) => (
    request.status === 'rejected' && request.decidedAt && new Date(request.decidedAt).getTime() >= monthStart.getTime()
  ));

  res.json({
    organizationId,
    generatedAt: new Date().toISOString(),
    canViewFinancial,
    summary: {
      pending: pending.length,
      approvedThisMonth: approvedThisMonth.length,
      rejectedThisMonth: rejectedThisMonth.length,
      criticalPending: pending.filter((request) => request.priority === 'critical').length,
      pendingImpact: canViewFinancial ? pending.reduce((total, request) => total + Number(request.financialImpact || request.amount || 0), 0) : null,
      approvedImpact: canViewFinancial ? approvedThisMonth.reduce((total, request) => total + Number(request.financialImpact || request.amount || 0), 0) : null,
    },
    requests: approvalResult.rows.map((request) => redactApprovalFinancials(request, canViewFinancial)),
  });
}));

router.post('/financial-approval-requests', asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  const organizationId = body.organizationId || req.organizationId;
  if (!organizationId || !body.title) {
    badRequest(res, 'organizationId e title sao obrigatorios');
    return;
  }
  const membership = await requireOrganizationAccess(req as AuthenticatedRequest, organizationId);
  if (!membership || !canViewFinancialData(req as AuthenticatedRequest, membership) || !(await hasOperationalPermission(organizationId, membership, 'financial', 'decide'))) {
    forbidden(res, 'Sem permissao para criar aprovacao financeira');
    return;
  }

  const { rows } = await query(
    `INSERT INTO financial_approval_requests (
       id, organization_id, entity_type, entity_id, request_type, title, priority, amount,
       financial_impact, justification, metadata, requested_by
     )
     VALUES ($1, $2, COALESCE($3, 'contract'), $4, COALESCE($5, 'discount'), $6, COALESCE($7, 'medium'),
             $8, $9, $10, COALESCE($11::jsonb, '{}'::jsonb), $12)
     RETURNING id`,
    [
      randomUUID(),
      organizationId,
      body.entityType || null,
      body.entityId || null,
      body.requestType || null,
      body.title,
      body.priority || null,
      body.amount ?? null,
      body.financialImpact ?? null,
      body.justification || null,
      JSON.stringify(body.metadata || {}),
      getUser(req as AuthenticatedRequest)?.id || null,
    ]
  );
  const created = await query(`${financialApprovalSelect} WHERE far.id = $1 LIMIT 1`, [rows[0].id]);
  await auditPlatformEvent(req as AuthenticatedRequest, {
    organizationId,
    action: 'financial_approval.create',
    resource: 'financial_approval_requests',
    resourceId: rows[0].id,
    newValue: created.rows[0],
    details: { requestType: body.requestType, priority: body.priority },
    severity: body.priority === 'critical' ? 'critical' : 'warning',
  });
  res.status(201).json(created.rows[0]);
}));

router.patch('/financial-approval-requests/:id', asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  if (!['approved', 'rejected', 'cancelled'].includes(String(body.status || ''))) {
    badRequest(res, 'status deve ser approved, rejected ou cancelled');
    return;
  }
  const current = await query(`${financialApprovalSelect} WHERE far.id = $1 LIMIT 1`, [req.params.id]);
  const organizationId = current.rows[0]?.organizationId;
  if (!organizationId) {
    res.status(404).json({ error: 'Aprovacao nao encontrada' });
    return;
  }
  const membership = await requireOrganizationAccess(req as AuthenticatedRequest, organizationId);
  if (!membership || !canViewFinancialData(req as AuthenticatedRequest, membership) || !(await hasOperationalPermission(organizationId, membership, 'financial', 'decide'))) {
    forbidden(res, 'Sem permissao para decidir aprovacao financeira');
    return;
  }

  const { rows } = await query(
    `UPDATE financial_approval_requests
     SET status = $2,
         decision_notes = COALESCE($3, decision_notes),
         approved_by = $4,
         decided_at = NOW(),
         updated_at = NOW()
     WHERE id = $1
     RETURNING id`,
    [
      req.params.id,
      body.status,
      body.decisionNotes || null,
      getUser(req as AuthenticatedRequest)?.id || null,
    ]
  );
  const updated = await query(`${financialApprovalSelect} WHERE far.id = $1 LIMIT 1`, [rows[0].id]);
  await auditPlatformEvent(req as AuthenticatedRequest, {
    organizationId,
    action: 'financial_approval.decide',
    resource: 'financial_approval_requests',
    resourceId: rows[0].id,
    previousValue: current.rows[0],
    newValue: updated.rows[0],
    details: { status: body.status },
    severity: body.status === 'approved' ? 'critical' : 'warning',
  });
  res.json(updated.rows[0]);
}));

router.delete('/documents/:id', asyncHandler(async (req, res) => {
  const { rows: currentRows } = await query('SELECT organization_id, project_id, storage_key FROM documents WHERE id = $1 LIMIT 1', [req.params.id]);
  const current = currentRows[0];
  if (!current) {
    res.status(404).json({ error: 'Documento nao encontrado' });
    return;
  }
  const membership = await requireInternalDocumentAccess(req as AuthenticatedRequest, res, current.organization_id, 'documents:delete');
  if (!membership || !(await requireDocumentProjectAccess(res,membership,current.organization_id,current.project_id))) return;
  if (current.storage_key) { res.status(409).json({ message: 'Exclusao de arquivos locais indisponivel ate definir politica de retencao.' }); return; }

  await query('DELETE FROM documents WHERE id = $1', [req.params.id]);
  res.json({ success: true });
}));

const requiredDocumentCategories = [
  { key: 'contrato', label: 'Contrato', description: 'Contrato comercial assinado e vigente.' },
  { key: 'escopo', label: 'Escopo', description: 'Escopo validado para implantação ou customização.' },
  { key: 'cronograma', label: 'Cronograma', description: 'Cronograma aceito com marcos e responsáveis.' },
  { key: 'ata', label: 'Atas', description: 'Atas de reuniões, kickoff e decisões relevantes.' },
  { key: 'homologacao', label: 'Homologação', description: 'Evidências e validações da homologação.' },
  { key: 'aceite', label: 'Aceite', description: 'Termo de aceite interno ou do cliente.' },
];

router.get('/organizations/:id/document-governance', asyncHandler(async (req, res) => {
  const organizationId = String(req.params.id);
  const membership = await requireInternalDocumentAccess(req as AuthenticatedRequest, res, organizationId);
  if (!membership) return;

  const [projectResult, documentResult] = await Promise.all([
    query(
      `SELECT
         p.id AS "projectId",
         p.name AS "projectName",
         p.client_id AS "clientId",
         c.company AS "clientName",
         p.status,
         p.forecast_date AS "forecastDate"
       FROM projects p
       LEFT JOIN clients c ON c.legacy_company_id = p.client_id AND c.organization_id = p.organization_id
       WHERE p.organization_id = $1
         AND p.status <> 'completed'
         AND ($2::uuid IS NULL OR EXISTS (SELECT 1 FROM project_memberships pm WHERE pm.organization_id=p.organization_id AND pm.project_id=p.id AND pm.user_id=$2))
       ORDER BY p.forecast_date ASC NULLS LAST, p.name ASC`,
      [organizationId, membership.scopedUserId]
    ),
    query(
      `SELECT
         id,
         organization_id AS "organizationId",
         client_id AS "clientId",
         project_id AS "projectId",
         project_phase_id AS "projectPhaseId",
         uploaded_by AS "uploadedBy",
         previous_document_id AS "previousDocumentId",
         replaced_by_document_id AS "replacedByDocumentId",
         title,
         category,
         file_name AS "fileName",
         file_url AS "fileUrl",
         mime_type AS "mimeType",
         file_size AS "fileSize",
         is_client_visible AS "isClientVisible",
         version_number AS "versionNumber",
         approval_status AS "approvalStatus",
         approved_by AS "approvedBy",
         approved_at AS "approvedAt",
         client_approval_status AS "clientApprovalStatus", client_approval_verified AS "clientApprovalVerified",
         client_approved_by AS "clientApprovedBy",
         client_approved_at AS "clientApprovedAt",
         metadata,
         created_at AS "createdAt"
       FROM documents d
       WHERE organization_id = $1
       AND ($2::uuid IS NULL OR EXISTS (SELECT 1 FROM project_memberships pm WHERE pm.organization_id=d.organization_id AND pm.project_id=d.project_id AND pm.user_id=$2))
       ORDER BY created_at DESC`,
      [organizationId, membership.scopedUserId]
    ),
  ]);

  const requiredKeys = requiredDocumentCategories.map((category) => category.key);
  const documentsByProject = new Map<string, any[]>();
  documentResult.rows.forEach((document) => {
    if (!document.projectId) {
      return;
    }
    documentsByProject.set(document.projectId, [...(documentsByProject.get(document.projectId) || []), document]);
  });

  const projects = projectResult.rows.map((project) => {
    const documents = documentsByProject.get(project.projectId) || [];
    const categories = new Set(documents.map((document) => String(document.category || '').toLowerCase()));
    const completedCategories = requiredKeys.filter((category) => categories.has(category));
    const missingCategories = requiredKeys.filter((category) => !categories.has(category));
    const pendingApprovals = documents.filter((document) => document.approvalStatus !== 'approved').length;
    const pendingClientApprovals = documents.filter((document) =>
      document.isClientVisible && document.clientApprovalStatus !== 'approved'
    ).length;

    return {
      ...project,
      coveragePercent: Math.round((completedCategories.length / requiredKeys.length) * 100),
      completedCategories,
      missingCategories,
      pendingApprovals,
      pendingClientApprovals,
      documents,
    };
  });

  const totalRequiredItems = projects.length * requiredKeys.length;
  const completedItems = projects.reduce((sum, project) => sum + project.completedCategories.length, 0);
  const pendingItems = Math.max(0, totalRequiredItems - completedItems);
  const pendingApprovals = projects.reduce((sum, project) => sum + project.pendingApprovals, 0);
  const pendingClientApprovals = projects.reduce((sum, project) => sum + project.pendingClientApprovals, 0);
  const coveragePercent = totalRequiredItems ? Math.round((completedItems / totalRequiredItems) * 100) : 100;

  const riskRadar = projects
    .filter((project) => project.coveragePercent < 100 || project.pendingApprovals > 0 || project.pendingClientApprovals > 0)
    .map((project) => {
      const daysToGoLive = project.forecastDate
        ? Math.ceil((new Date(project.forecastDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
        : null;
      const severity = project.coveragePercent < 50 || (daysToGoLive !== null && daysToGoLive <= 7 && project.missingCategories.length > 0)
        ? 'critical' as const
        : project.coveragePercent < 80 || project.pendingClientApprovals > 0
          ? 'high' as const
          : 'medium' as const;

      return {
        projectId: project.projectId,
        projectName: project.projectName,
        severity,
        title: `${project.projectName}: documentação incompleta`,
        description: `${project.coveragePercent}% de cobertura. Pendências: ${project.missingCategories.join(', ') || 'aprovações'}.`,
      };
    })
    .slice(0, 10);

  const actionPlan = [
    ...riskRadar.slice(0, 6).map((risk) => ({
      title: `Regularizar documentação de ${risk.projectName}`,
      ownerRole: 'PMO / Implantação',
      deadline: risk.severity === 'critical' ? 'Hoje' : 'Próximas 48h',
      priority: risk.severity,
    })),
    ...(pendingClientApprovals > 0 ? [{
      title: 'Cobrar aprovações pendentes no portal do cliente',
      ownerRole: 'Customer Success',
      deadline: 'Esta semana',
      priority: 'high' as const,
    }] : []),
  ].slice(0, 8);

  res.json({
    organizationId,
    generatedAt: new Date().toISOString(),
    summary: {
      activeProjects: projects.length,
      totalRequiredItems,
      completedItems,
      pendingItems,
      coveragePercent,
      pendingApprovals,
      pendingClientApprovals,
    },
    requiredCategories: requiredDocumentCategories,
    projects,
    riskRadar,
    actionPlan,
  });
}));

// Temporary containment: these legacy routes lack reliable scope, reference checks,
// conflict detection and persisted time-log approvals. Preserve data read-only for
// current management until a transactional, project-scoped implementation exists.
for (const path of ['/appointments', '/time-logs']) {
  router.use(path, visitManagementAccess('query'), (req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.status(503).json({ success:false, code:'OPERATIONS_WRITE_UNAVAILABLE', message:'Alterações temporariamente indisponíveis enquanto agenda e horas são revisadas.' });
      return;
    }
    if (path === '/time-logs' && req.path === '/insights') {
      res.status(503).json({ success:false, code:'TIME_LOG_INSIGHTS_UNAVAILABLE', message:'Indicadores de horas temporariamente indisponíveis.' });
      return;
    }
    next();
  });
}

router.get('/appointments', asyncHandler(async (req, res) => {
  const organizationId = String(req.query.organizationId || req.organizationId || '');
  if (organizationId) {
    const membership = await requireTenantPermission(req as AuthenticatedRequest, res, organizationId, 'appointments:view', 'Sem permissao para visualizar agenda');
    if (!membership) return;
  }
  const rows = await listRows(
    `SELECT
       id,
       organization_id AS "organizationId",
       client_id AS "clientId",
       project_id AS "projectId",
       consultant_id AS "consultantId",
       type,
       to_char(appointment_date, 'YYYY-MM-DD') AS "appointmentDate",
       appointment_time AS "appointmentTime",
       duration_minutes AS "durationMinutes",
       observations,
       status,
       NULL::integer AS "conflictCount",
       NULL::json AS conflicts,
       created_at AS "createdAt",
       updated_at AS "updatedAt"
     FROM appointments
     WHERE ($1::uuid IS NULL OR organization_id = $1::uuid)
     ORDER BY appointment_date ASC, appointment_time ASC`,
    [organizationId || null]
  );

  res.json(rows);
}));

router.post('/appointments', asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  const organizationId = body.organizationId || req.organizationId;
  if (!organizationId || !body.type || !body.appointmentDate || !body.appointmentTime) {
    badRequest(res, 'organizationId, type, appointmentDate e appointmentTime sao obrigatorios');
    return;
  }
  const membership = await requireTenantPermission(req as AuthenticatedRequest, res, organizationId, 'appointments:view', 'Sem permissao para criar agenda');
  if (!membership) return;

  const rows = await listRows(
    `INSERT INTO appointments (id, organization_id, client_id, project_id, consultant_id, type, appointment_date, appointment_time, duration_minutes, observations, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, COALESCE($9, 60), $10, COALESCE($11, 'scheduled'))
     RETURNING id, organization_id AS "organizationId", client_id AS "clientId", project_id AS "projectId",
               consultant_id AS "consultantId", type, appointment_date AS "appointmentDate",
               appointment_time AS "appointmentTime", duration_minutes AS "durationMinutes", observations,
               status, created_at AS "createdAt", updated_at AS "updatedAt"`,
    [
      randomUUID(),
      organizationId,
      body.clientId || null,
      body.projectId || null,
      body.consultantId || null,
      body.type,
      body.appointmentDate,
      body.appointmentTime,
      body.durationMinutes || 60,
      body.observations || null,
      body.status || null,
    ]
  );

  res.status(201).json(rows[0]);
}));

router.patch('/appointments/:id', asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  const { rows: currentRows } = await query('SELECT organization_id FROM appointments WHERE id = $1 LIMIT 1', [req.params.id]);
  const current = currentRows[0];
  if (!current) {
    res.status(404).json({ error: 'Compromisso nao encontrado' });
    return;
  }
  const membership = await requireTenantPermission(req as AuthenticatedRequest, res, current.organization_id, 'appointments:view', 'Sem permissao para atualizar agenda');
  if (!membership) return;

  const { rows } = await query(
    `UPDATE appointments
     SET client_id = COALESCE($1, client_id),
         project_id = COALESCE($2, project_id),
         consultant_id = COALESCE($3, consultant_id),
         type = COALESCE($4, type),
         appointment_date = COALESCE($5, appointment_date),
         appointment_time = COALESCE($6, appointment_time),
         duration_minutes = COALESCE($7, duration_minutes),
         observations = COALESCE($8, observations),
         status = COALESCE($9, status),
         updated_at = NOW()
     WHERE id = $10
     RETURNING id, organization_id AS "organizationId", client_id AS "clientId", project_id AS "projectId",
               consultant_id AS "consultantId", type, appointment_date AS "appointmentDate",
               appointment_time AS "appointmentTime", duration_minutes AS "durationMinutes", observations,
               status, created_at AS "createdAt", updated_at AS "updatedAt"`,
    [
      body.clientId || null,
      body.projectId || null,
      body.consultantId || null,
      body.type || null,
      body.appointmentDate || null,
      body.appointmentTime || null,
      body.durationMinutes || null,
      body.observations || null,
      body.status || null,
      req.params.id,
    ]
  );
  res.json(rows[0] || { id: req.params.id });
}));

router.delete('/appointments/:id', asyncHandler(async (req, res) => {
  const { rows: currentRows } = await query('SELECT organization_id FROM appointments WHERE id = $1 LIMIT 1', [req.params.id]);
  const current = currentRows[0];
  if (!current) {
    res.status(404).json({ error: 'Compromisso nao encontrado' });
    return;
  }
  const membership = await requireTenantPermission(req as AuthenticatedRequest, res, current.organization_id, 'appointments:view', 'Sem permissao para excluir agenda');
  if (!membership) return;

  await query('DELETE FROM appointments WHERE id = $1', [req.params.id]);
  res.json({ success: true });
}));

router.get('/time-logs', asyncHandler(async (req, res) => {
  const organizationId = String(req.query.organizationId || req.organizationId || '');
  if (organizationId) {
    const membership = await requireTenantPermission(req as AuthenticatedRequest, res, organizationId, 'time_logs:view', 'Sem permissao para visualizar horas');
    if (!membership) return;
  }
  const rows = await listRows(
    `SELECT
       id,
       organization_id AS "organizationId",
       client_id AS "clientId",
       project_id AS "projectId",
       NULL::uuid AS "projectPhaseId",
       consultant_id AS "consultantId",
       task_id AS "taskId",
       activity_type AS "activityType",
       work_date AS "workDate",
       hours::float AS hours,
       description,
       billable,
       NULL::text AS "approvalStatus",
       NULL::uuid AS "approvedBy",
       NULL::timestamptz AS "approvedAt",
       created_at AS "createdAt",
       updated_at AS "updatedAt"
     FROM time_logs
     WHERE ($1::uuid IS NULL OR organization_id = $1::uuid)
     ORDER BY work_date DESC`,
    [organizationId || null]
  );

  res.json(rows);
}));

router.post('/time-logs', asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  const organizationId = body.organizationId || req.organizationId;
  if (!organizationId || !body.activityType || !body.workDate || body.hours === undefined) {
    badRequest(res, 'organizationId, activityType, workDate e hours sao obrigatorios');
    return;
  }
  const membership = await requireTenantPermission(req as AuthenticatedRequest, res, organizationId, 'time_logs:view', 'Sem permissao para lancar horas');
  if (!membership) return;

  const rows = await listRows(
    `INSERT INTO time_logs (id, organization_id, client_id, project_id, consultant_id, task_id, activity_type, work_date, hours, description, billable)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, COALESCE($11, true))
     RETURNING id, organization_id AS "organizationId", client_id AS "clientId", project_id AS "projectId",
               consultant_id AS "consultantId", task_id AS "taskId", activity_type AS "activityType",
               work_date AS "workDate", hours::float AS hours, description, billable,
               created_at AS "createdAt", updated_at AS "updatedAt"`,
    [
      randomUUID(),
      organizationId,
      body.clientId || null,
      body.projectId || null,
      body.consultantId || null,
      body.taskId || null,
      body.activityType,
      body.workDate,
      body.hours,
      body.description || null,
      body.billable !== false,
    ]
  );

  res.status(201).json({ ...rows[0], approvalStatus: 'pending' });
}));

router.patch('/time-logs/:id/approval', asyncHandler(async (req, res) => {
  const { rows: currentRows } = await query('SELECT organization_id FROM time_logs WHERE id = $1 LIMIT 1', [req.params.id]);
  const current = currentRows[0];
  if (!current) {
    res.status(404).json({ error: 'Lancamento de horas nao encontrado' });
    return;
  }
  const membership = await requireTenantPermission(req as AuthenticatedRequest, res, current.organization_id, 'time_logs:view', 'Sem permissao para aprovar horas');
  if (!membership) return;

  res.json({ id: req.params.id, approvalStatus: getBody(req as AuthenticatedRequest).approvalStatus || 'approved' });
}));

router.get('/time-logs/insights', asyncHandler(async (req, res) => {
  const organizationId = String(req.query.organizationId || req.organizationId || '');
  if (organizationId) {
    const membership = await requireTenantPermission(req as AuthenticatedRequest, res, organizationId, 'time_logs:view', 'Sem permissao para visualizar indicadores de horas');
    if (!membership) return;
  }
  const { rows } = await query(
    `SELECT
       COALESCE(SUM(hours), 0)::float AS "totalActualHours",
       COALESCE(SUM(CASE WHEN billable THEN hours ELSE 0 END), 0)::float AS "totalBillableHours"
     FROM time_logs
     WHERE ($1::uuid IS NULL OR organization_id = $1::uuid)`,
    [organizationId || null]
  );

  const totals = rows[0] || {};
  res.json({
    totalEstimatedHours: 0,
    totalActualHours: totals.totalActualHours || 0,
    totalApprovedHours: 0,
    totalBillableHours: totals.totalBillableHours || 0,
    totalVarianceHours: 0,
    totalRemainingHours: 0,
    projects: [],
    phases: [],
  });
}));

const supportEscalationLevels = [
  { level: 'management', thresholdHours: 72, role: 'Gerencia' },
  { level: 'coordinator', thresholdHours: 48, role: 'Coordenacao' },
  { level: 'supervisor', thresholdHours: 24, role: 'Supervisao' },
] as const;

const selectSupportEscalations = async (organizationId: string) => {
  const { rows } = await query(
    `SELECT
       e.id,
       e.organization_id AS "organizationId",
       e.ticket_id AS "ticketId",
       t.title AS "ticketTitle",
       c.company AS "clientName",
       p.name AS "productName",
       t.priority,
       t.status AS "ticketStatus",
       assignee.name AS "assignedToName",
       e.escalation_level AS "escalationLevel",
       e.threshold_hours AS "thresholdHours",
       e.escalated_to_role AS "escalatedToRole",
       e.reason,
       e.status,
       e.metadata,
       e.created_by AS "createdBy",
       e.created_at AS "createdAt",
       e.acknowledged_at AS "acknowledgedAt",
       e.resolved_at AS "resolvedAt"
     FROM support_ticket_escalations e
     JOIN support_tickets t ON t.id = e.ticket_id
     LEFT JOIN clients c ON c.id = t.client_id
     LEFT JOIN products p ON p.id = t.product_id
     LEFT JOIN users assignee ON assignee.id = t.assigned_to
     WHERE e.organization_id = $1
     ORDER BY
       CASE e.escalation_level WHEN 'management' THEN 1 WHEN 'coordinator' THEN 2 ELSE 3 END,
       e.created_at DESC
     LIMIT 40`,
    [organizationId]
  );
  return rows;
};

const selectSupportEscalationTickets = async (organizationId: string) => {
  const { rows } = await query(
    `SELECT
       t.id,
       t.organization_id AS "organizationId",
       t.client_id AS "clientId",
       c.company AS "clientName",
       t.product_id AS "productId",
       p.name AS "productName",
       t.project_id AS "projectId",
       t.requester_id AS "requesterId",
       requester.name AS "requesterName",
       t.assigned_to AS "assignedTo",
       assignee.name AS "assignedToName",
       t.title,
       t.description,
       t.category,
       t.priority,
       t.status,
       t.sla_due_at AS "slaDueAt",
       t.first_response_at AS "firstResponseAt",
       t.resolved_at AS "resolvedAt",
       t.closed_at AS "closedAt",
       t.recurrence_count AS "recurrenceCount",
       t.satisfaction_rating AS "satisfactionRating",
       t.metadata,
       t.created_at AS "createdAt",
       t.updated_at AS "updatedAt",
       FLOOR(EXTRACT(EPOCH FROM (NOW() - t.created_at)) / 3600)::int AS "elapsedHours"
     FROM support_tickets t
     LEFT JOIN clients c ON c.id = t.client_id
     LEFT JOIN products p ON p.id = t.product_id
     LEFT JOIN users requester ON requester.id = t.requester_id
     LEFT JOIN users assignee ON assignee.id = t.assigned_to
     WHERE t.organization_id = $1
       AND t.status NOT IN ('resolved', 'closed')
       AND (
         t.sla_due_at < NOW()
         OR t.created_at <= NOW() - INTERVAL '24 hours'
       )
     ORDER BY t.created_at ASC
     LIMIT 60`,
    [organizationId]
  );

  return rows.map((ticket) => {
    const elapsedHours = Number(ticket.elapsedHours || 0);
    const next = supportEscalationLevels.find((item) => elapsedHours >= item.thresholdHours);
    return {
      ...ticket,
      nextEscalationLevel: next?.level,
      nextThresholdHours: next?.thresholdHours,
    };
  });
};

const buildSupportEscalationSnapshot = async (organizationId: string, newEscalations = 0) => {
  const [openTicketsResult, overdueResult, pendingTickets, escalations] = await Promise.all([
    query(
      "SELECT COUNT(*)::int AS count FROM support_tickets WHERE organization_id = $1 AND status NOT IN ('resolved', 'closed')",
      [organizationId]
    ),
    query(
      "SELECT COUNT(*)::int AS count FROM support_tickets WHERE organization_id = $1 AND sla_due_at IS NOT NULL AND sla_due_at < NOW() AND status NOT IN ('resolved', 'closed')",
      [organizationId]
    ),
    selectSupportEscalationTickets(organizationId),
    selectSupportEscalations(organizationId),
  ]);

  const openEscalations = escalations.filter((item) => item.status === 'open');
  return {
    organizationId,
    generatedAt: new Date().toISOString(),
    summary: {
      openTickets: Number(openTicketsResult.rows[0]?.count || 0),
      overdueSla: Number(overdueResult.rows[0]?.count || 0),
      supervisorQueue: openEscalations.filter((item) => item.escalationLevel === 'supervisor').length,
      coordinatorQueue: openEscalations.filter((item) => item.escalationLevel === 'coordinator').length,
      managementQueue: openEscalations.filter((item) => item.escalationLevel === 'management').length,
      newEscalations,
    },
    pendingTickets,
    escalations,
  };
};

const runSupportEscalations = async (organizationId: string, userId?: string) => {
  const candidates = await selectSupportEscalationTickets(organizationId);
  let created = 0;

  for (const ticket of candidates) {
    for (const escalation of supportEscalationLevels) {
      if (Number(ticket.elapsedHours || 0) < escalation.thresholdHours) {
        continue;
      }

      const reason = `${ticket.title} aberto ha ${ticket.elapsedHours}h sem encerramento.`;
      const insert = await query(
        `INSERT INTO support_ticket_escalations (
           organization_id, ticket_id, escalation_level, threshold_hours,
           escalated_to_role, reason, metadata, created_by
         )
         VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb, $8)
         ON CONFLICT (ticket_id, escalation_level) DO NOTHING
         RETURNING id`,
        [
          organizationId,
          ticket.id,
          escalation.level,
          escalation.thresholdHours,
          escalation.role,
          reason,
          JSON.stringify({
            elapsedHours: ticket.elapsedHours,
            priority: ticket.priority,
            slaDueAt: ticket.slaDueAt,
            clientName: ticket.clientName,
            productName: ticket.productName,
          }),
          userId || null,
        ]
      );

      if (insert.rows[0]) {
        created += 1;
        await query(
          `INSERT INTO ticket_interactions (
             id, organization_id, ticket_id, author_id, interaction_type, content, is_internal, metadata
           )
           VALUES ($1, $2, $3, $4, 'internal_note', $5, true, $6::jsonb)`,
          [
            randomUUID(),
            organizationId,
            ticket.id,
            userId || null,
            `Escalonamento automático para ${escalation.role}: ${reason}`,
            JSON.stringify({ automation: 'sla_escalation', level: escalation.level, thresholdHours: escalation.thresholdHours }),
          ]
        );
      }
    }
  }

  return created;
};

router.get('/organizations/:id/support/escalations', asyncHandler(async (req, res) => {
  const organizationId = String(req.params.id);
  const membership = await requireTenantPermission(req as AuthenticatedRequest, res, organizationId, 'support:view', 'Sem permissao para visualizar escalonamentos de suporte');
  if (!membership) return;

  res.json(await buildSupportEscalationSnapshot(organizationId));
}));

router.post('/organizations/:id/support/escalations/run', asyncHandler(async (req, res) => {
  const organizationId = String(req.params.id);
  const user = getUser(req as AuthenticatedRequest);
  const membership = await requireTenantPermission(req as AuthenticatedRequest, res, organizationId, 'support:update', 'Sem permissao para executar escalonamentos de suporte');
  if (!membership) return;

  const created = await runSupportEscalations(organizationId, user?.id);
  res.json(await buildSupportEscalationSnapshot(organizationId, created));
}));

const devFireSelect = `
  SELECT
    d.id,
    d.organization_id AS "organizationId",
    d.ticket_id AS "ticketId",
    t.title AS "ticketTitle",
    t.status AS "ticketStatus",
    t.priority AS "ticketPriority",
    d.client_id AS "clientId",
    c.company AS "clientName",
    d.product_id AS "productId",
    p.name AS "productName",
    d.severity,
    d.status,
    d.impact_summary AS "impactSummary",
    d.mitigation_plan AS "mitigationPlan",
    d.root_cause AS "rootCause",
    d.resolution_summary AS "resolutionSummary",
    d.commander_id AS "commanderId",
    commander.name AS "commanderName",
    d.developer_owner_id AS "developerOwnerId",
    developer.name AS "developerOwnerName",
    d.declared_by AS "declaredBy",
    declarer.name AS "declaredByName",
    d.declared_at AS "declaredAt",
    d.mitigated_at AS "mitigatedAt",
    d.resolved_at AS "resolvedAt",
    d.metadata,
    d.created_at AS "createdAt",
    d.updated_at AS "updatedAt"
  FROM dev_fire_incidents d
  JOIN support_tickets t ON t.id = d.ticket_id
  LEFT JOIN clients c ON c.id = d.client_id
  LEFT JOIN products p ON p.id = d.product_id
  LEFT JOIN users commander ON commander.id = d.commander_id
  LEFT JOIN users developer ON developer.id = d.developer_owner_id
  LEFT JOIN users declarer ON declarer.id = d.declared_by
`;

const supportTicketSelect = `
  SELECT
    t.id,
    t.organization_id AS "organizationId",
    t.client_id AS "clientId",
    c.company AS "clientName",
    t.product_id AS "productId",
    p.name AS "productName",
    t.project_id AS "projectId",
    t.requester_id AS "requesterId",
    requester.name AS "requesterName",
    t.assigned_to AS "assignedTo",
    assignee.name AS "assignedToName",
    t.title,
    t.description,
    t.category,
    t.priority,
    t.status,
    t.sla_due_at AS "slaDueAt",
    t.first_response_at AS "firstResponseAt",
    t.resolved_at AS "resolvedAt",
    t.closed_at AS "closedAt",
    t.recurrence_count AS "recurrenceCount",
    t.satisfaction_rating AS "satisfactionRating",
    t.metadata,
    t.created_at AS "createdAt",
    t.updated_at AS "updatedAt"
  FROM support_tickets t
  LEFT JOIN clients c ON c.id = t.client_id
  LEFT JOIN products p ON p.id = t.product_id
  LEFT JOIN users requester ON requester.id = t.requester_id
  LEFT JOIN users assignee ON assignee.id = t.assigned_to
`;

const isProductionCriticalTicket = (ticket: { priority?: string; category?: string; metadata?: Record<string, unknown> }) => {
  const category = String(ticket.category || '').toLowerCase();
  const environment = String(ticket.metadata?.environment || ticket.metadata?.ambiente || '').toLowerCase();
  return ticket.priority === 'critical' && (
    category.includes('prod') ||
    category.includes('produção') ||
    category.includes('producao') ||
    environment === 'production' ||
    environment === 'prod' ||
    environment === 'producao' ||
    environment === 'produção'
  );
};

const loadDevFireIncidentById = async (incidentId: string) => {
  const { rows } = await query(`${devFireSelect} WHERE d.id = $1 LIMIT 1`, [incidentId]);
  return rows[0] || null;
};

const buildDevFireSnapshot = async (organizationId: string) => {
  const [incidentResult, candidateResult] = await Promise.all([
    query(
      `${devFireSelect}
       WHERE d.organization_id = $1
       ORDER BY
         CASE d.status WHEN 'declared' THEN 1 WHEN 'war_room' THEN 2 WHEN 'fixing' THEN 3 WHEN 'monitoring' THEN 4 WHEN 'resolved' THEN 5 ELSE 6 END,
         d.declared_at DESC
       LIMIT 30`,
      [organizationId]
    ),
    query(
      `${supportTicketSelect}
       WHERE t.organization_id = $1
         AND t.priority = 'critical'
         AND t.status NOT IN ('resolved', 'closed')
         AND (
           LOWER(t.category) LIKE '%prod%'
           OR LOWER(t.category) LIKE '%produção%'
           OR LOWER(t.category) LIKE '%producao%'
           OR LOWER(COALESCE(t.metadata->>'environment', '')) IN ('production', 'prod', 'producao', 'produção')
           OR LOWER(COALESCE(t.metadata->>'ambiente', '')) IN ('production', 'prod', 'producao', 'produção')
         )
         AND NOT EXISTS (
           SELECT 1 FROM dev_fire_incidents d
           WHERE d.ticket_id = t.id
             AND d.status NOT IN ('resolved', 'cancelled')
         )
       ORDER BY t.created_at ASC
       LIMIT 20`,
      [organizationId]
    ),
  ]);

  const incidents = incidentResult.rows;
  const activeIncidents = incidents.filter((incident) => !['resolved', 'cancelled'].includes(incident.status));
  const resolvedToday = incidents.filter((incident) =>
    incident.status === 'resolved' &&
    incident.resolvedAt &&
    new Date(incident.resolvedAt).toDateString() === new Date().toDateString()
  ).length;

  const riskRadar = [
    ...activeIncidents
      .filter((incident) => ['declared', 'war_room'].includes(incident.status))
      .map((incident) => ({
        title: incident.ticketTitle || 'Incidente Dev Fire',
        severity: 'critical' as const,
        description: incident.impactSummary || 'Incidente crítico de produção requer sala de guerra.',
      })),
    ...candidateResult.rows.slice(0, 5).map((ticket) => ({
      title: ticket.title,
      severity: 'high' as const,
      description: 'Chamado crítico de produção ainda não foi declarado como Dev Fire.',
    })),
  ].slice(0, 8);

  const actionPlan = [
    ...activeIncidents.map((incident) => ({
      title: incident.status === 'monitoring'
        ? `Monitorar correção: ${incident.ticketTitle}`
        : `Conduzir Dev Fire: ${incident.ticketTitle}`,
      ownerRole: incident.developerOwnerName || incident.commanderName || 'Líder técnico',
      deadline: incident.status === 'monitoring' ? 'Próximas 2h' : 'Agora',
      priority: 'critical' as const,
    })),
    ...candidateResult.rows.slice(0, 3).map((ticket) => ({
      title: `Declarar Dev Fire: ${ticket.title}`,
      ownerRole: 'Suporte / Desenvolvimento',
      deadline: 'Agora',
      priority: 'high' as const,
    })),
  ].slice(0, 8);

  return {
    organizationId,
    generatedAt: new Date().toISOString(),
    summary: {
      activeIncidents: activeIncidents.length,
      warRooms: incidents.filter((incident) => incident.status === 'war_room').length,
      monitoring: incidents.filter((incident) => incident.status === 'monitoring').length,
      resolvedToday,
      candidateTickets: candidateResult.rows.length,
    },
    incidents,
    candidateTickets: candidateResult.rows,
    riskRadar,
    actionPlan,
  };
};

router.get('/organizations/:id/dev-fire', legacyOrganizationGuard('organization', true), asyncHandler(async (req, res) => {
  const organizationId = String(req.params.id);
  const membership = await requireTenantPermission(req as AuthenticatedRequest, res, organizationId, ['development:view', 'support:view'], 'Sem permissao para visualizar Dev Fire');
  if (!membership) return;

  res.json(await buildDevFireSnapshot(organizationId));
}));

router.post('/support/tickets/:id/dev-fire', legacyOrganizationGuard('ticket', true), asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  const user = getUser(req as AuthenticatedRequest);
  const { rows: ticketRows } = await query(`${supportTicketSelect} WHERE t.id = $1 LIMIT 1`, [req.params.id]);
  const ticket = ticketRows[0];
  if (!ticket) {
    res.status(404).json({ error: 'Chamado nao encontrado' });
    return;
  }

  const membership = await requireTenantPermission(req as AuthenticatedRequest, res, ticket.organizationId, ['development:view', 'support:update'], 'Sem permissao para declarar Dev Fire');
  if (!membership) return;

  if (!isProductionCriticalTicket(ticket)) {
    badRequest(res, 'Dev Fire permitido apenas para chamados criticos de producao');
    return;
  }

  const incidentId = randomUUID();
  const { rows } = await query(
    `INSERT INTO dev_fire_incidents (
       id, organization_id, ticket_id, product_id, client_id, severity, status,
       impact_summary, mitigation_plan, commander_id, developer_owner_id, declared_by, metadata
     )
     VALUES ($1, $2, $3, $4, $5, COALESCE($6, 'production_down'), 'declared', $7, $8, $9, $10, $11, COALESCE($12::jsonb, '{}'::jsonb))
     ON CONFLICT (ticket_id) DO UPDATE
     SET severity = EXCLUDED.severity,
         impact_summary = EXCLUDED.impact_summary,
         mitigation_plan = EXCLUDED.mitigation_plan,
         commander_id = EXCLUDED.commander_id,
         developer_owner_id = EXCLUDED.developer_owner_id,
         status = CASE WHEN dev_fire_incidents.status IN ('resolved', 'cancelled') THEN 'declared' ELSE dev_fire_incidents.status END,
         updated_at = NOW()
     RETURNING id`,
    [
      incidentId,
      ticket.organizationId,
      ticket.id,
      ticket.productId || null,
      ticket.clientId || null,
      body.severity || null,
      body.impactSummary || ticket.description || ticket.title,
      body.mitigationPlan || null,
      body.commanderId || user?.id || null,
      body.developerOwnerId || ticket.assignedTo || null,
      user?.id || null,
      JSON.stringify(body.metadata || {}),
    ]
  );

  await query(
    `UPDATE support_tickets
     SET status = CASE WHEN status = 'new' THEN 'triage' ELSE status END,
         metadata = metadata || jsonb_build_object('devFire', true, 'environment', COALESCE(metadata->>'environment', 'production')),
         updated_at = NOW()
     WHERE id = $1`,
    [ticket.id]
  );

  await query(
    `INSERT INTO ticket_interactions (id, organization_id, ticket_id, author_id, interaction_type, content, is_internal, metadata)
     VALUES ($1, $2, $3, $4, 'internal_note', $5, true, $6::jsonb)`,
    [
      randomUUID(),
      ticket.organizationId,
      ticket.id,
      user?.id || null,
      `Dev Fire declarado. Impacto: ${body.impactSummary || ticket.title}`,
      JSON.stringify({ automation: 'dev_fire_declared', incidentId: rows[0].id }),
    ]
  );

  res.status(201).json(await loadDevFireIncidentById(rows[0].id));
}));

router.patch('/dev-fire/:id', legacyOrganizationGuard('incident'), asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  const user = getUser(req as AuthenticatedRequest);
  const current = await loadDevFireIncidentById(String(req.params.id));
  if (!current) {
    res.status(404).json({ error: 'Dev Fire nao encontrado' });
    return;
  }

  const membership = await requireOrganizationAccess(req as AuthenticatedRequest, current.organizationId);
  if (!membership) return;

  await query(
    `UPDATE dev_fire_incidents
     SET severity = COALESCE($1, severity),
         status = COALESCE($2, status),
         impact_summary = COALESCE($3, impact_summary),
         mitigation_plan = COALESCE($4, mitigation_plan),
         root_cause = COALESCE($5, root_cause),
         resolution_summary = COALESCE($6, resolution_summary),
         commander_id = COALESCE($7, commander_id),
         developer_owner_id = COALESCE($8, developer_owner_id),
         mitigated_at = CASE WHEN $2 = 'monitoring' THEN COALESCE(mitigated_at, NOW()) ELSE mitigated_at END,
         resolved_at = CASE WHEN $2 = 'resolved' THEN COALESCE(resolved_at, NOW()) ELSE resolved_at END,
         metadata = COALESCE($9::jsonb, metadata),
         updated_at = NOW()
     WHERE id = $10`,
    [
      body.severity || null,
      body.status || null,
      body.impactSummary || null,
      body.mitigationPlan || null,
      body.rootCause || null,
      body.resolutionSummary || null,
      body.commanderId || null,
      body.developerOwnerId || null,
      body.metadata ? JSON.stringify(body.metadata) : null,
      current.id,
    ]
  );

  if (body.status) {
    const ticketStatus = body.status === 'resolved'
      ? 'resolved'
      : body.status === 'fixing'
        ? 'waiting_development'
        : 'in_progress';
    await query(
      `UPDATE support_tickets
       SET status = $1,
           resolved_at = CASE WHEN $1 = 'resolved' THEN COALESCE(resolved_at, NOW()) ELSE resolved_at END,
           updated_at = NOW()
       WHERE id = $2`,
      [ticketStatus, current.ticketId]
    );

    await query(
      `INSERT INTO ticket_interactions (id, organization_id, ticket_id, author_id, interaction_type, content, is_internal, metadata)
       VALUES ($1, $2, $3, $4, 'status_change', $5, true, $6::jsonb)`,
      [
        randomUUID(),
        current.organizationId,
        current.ticketId,
        user?.id || null,
        `Dev Fire atualizado para ${body.status}. ${body.resolutionSummary || body.mitigationPlan || ''}`.trim(),
        JSON.stringify({ automation: 'dev_fire_status_change', incidentId: current.id, status: body.status }),
      ]
    );
  }

  res.json(await loadDevFireIncidentById(current.id));
}));

// Restricted intake identities, not client or product management data.
router.get('/organizations/:id/support/intake-catalog', asyncHandler(async (req, res) => {
  const actor=(req as AuthenticatedRequest).user;
  const org=String(req.params.id), kind=String(req.query.kind || ''), after=String(req.query.after || '');
  if (!z.string().uuid().safeParse(org).success || org !== actor.organizationId) { forbidden(res,'Sem acesso ao catálogo.'); return; }
  if (!['clients','products'].includes(kind) || (after && !z.string().uuid().safeParse(after).success)) { badRequest(res,'Consulta de catálogo inválida.'); return; }
  const source = kind === 'clients' ? 'clients' : 'products';
  const name = kind === 'clients' ? 'company' : 'name';
  const {rows}=await query(`WITH authorized AS (
    SELECT u.id FROM users u JOIN organization_memberships m ON m.user_id=u.id AND m.organization_id=$1
    WHERE u.id=$2 AND u.is_active=true AND u.role='support' AND u.role=$3 AND m.role='suporte'
  ), page AS (
    SELECT item.id,item.${name} AS name FROM ${source} item JOIN authorized a ON true
    WHERE item.organization_id=$1 AND ($4::uuid IS NULL OR item.id>$4::uuid)
    ORDER BY item.id LIMIT 101
  ) SELECT EXISTS(SELECT 1 FROM authorized) AS allowed,
    COALESCE((SELECT json_agg(json_build_object('id',p.id,'name',p.name) ORDER BY p.id) FROM page p),'[]'::json) AS items`,[org,actor.id,actor.role,after || null]);
  if (!rows[0].allowed) { forbidden(res,'Sem acesso ao catálogo.'); return; }
  const all=rows[0].items, items=all.slice(0,100);
  res.json({items,nextCursor:all.length>100 ? items[items.length-1].id : null});
}));

router.get('/support/tickets', asyncHandler(async (req, res) => {
  const organizationId = String(req.query.organizationId || req.organizationId || '');
  const status = req.query.status ? String(req.query.status) : null;
  const priority = req.query.priority ? String(req.query.priority) : null;
  const actor=(req as AuthenticatedRequest).user;
  if (!await hasSupportAccess(actor.id,organizationId)) { forbidden(res,'Sem acesso à fila de suporte.'); return; }

  const rows = await listRows(
    `SELECT
       t.id,
       t.organization_id AS "organizationId",
       t.client_id AS "clientId",
       c.company AS "clientName",
       t.product_id AS "productId",
       p.name AS "productName",
       t.project_id AS "projectId",
       t.requester_id AS "requesterId",
       requester.name AS "requesterName",
       t.assigned_to AS "assignedTo",
       assignee.name AS "assignedToName",
       t.title,
       t.description,
       t.category,
       t.priority,
       t.status,
       t.sla_due_at AS "slaDueAt",
       t.first_response_at AS "firstResponseAt",
       t.resolved_at AS "resolvedAt",
       t.closed_at AS "closedAt",
       t.recurrence_count AS "recurrenceCount",
       t.satisfaction_rating AS "satisfactionRating",
       t.metadata,
       t.created_at AS "createdAt",
       t.updated_at AS "updatedAt"
     FROM support_tickets t
     LEFT JOIN clients c ON c.id = t.client_id AND c.organization_id=t.organization_id
     LEFT JOIN products p ON p.id = t.product_id AND p.organization_id=t.organization_id
     LEFT JOIN users requester ON requester.id = t.requester_id
     LEFT JOIN users assignee ON assignee.id = t.assigned_to
     WHERE t.organization_id = $1::uuid
       AND ${supportTicketAllowed('t','$4')}
       AND ($2::text IS NULL OR t.status = $2)
       AND ($3::text IS NULL OR t.priority = $3)
     ORDER BY
       CASE t.priority WHEN 'critical' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 ELSE 4 END,
       t.created_at DESC`,
    [organizationId, status, priority, actor.id]
  );

  res.json(rows);
}));

router.post('/support/tickets', asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  const organizationId = body.organizationId || req.organizationId;
  if (!organizationId || !body.title) {
    badRequest(res, 'organizationId e title sao obrigatorios');
    return;
  }
  if (body.status === 'waiting_development') { res.status(409).json({success:false,code:'USE_DEVELOPMENT_HANDOFF',message:'Crie o chamado e use o encaminhamento explícito.'}); return; }
  const user = getUser(req as AuthenticatedRequest);
  if (!await hasSupportAccess(user.id, String(organizationId))) { forbidden(res,'Sem permissão para criar chamados.'); return; }
  for (const value of [body.clientId,body.productId,body.projectId,body.requesterId,body.assignedTo]) {
    if (value && !z.string().uuid().safeParse(value).success) {badRequest(res,'Referência inválida.'); return;}
  }
  const aiTriage = classifySupportTicket(body);
  const assignedAgent = body.assignedTo ? null : await findAvailableSupportAgent(organizationId,body.projectId || null);
  const assignedTo = body.assignedTo || assignedAgent?.id || null;
  const ticketStatus = body.status || aiTriage.status;
  const metadata = {
    ...(body.metadata || {}),
    aiTriage,
    assignment: assignedTo
      ? {
          mode: body.assignedTo ? 'manual' : 'auto',
          assignedTo,
          assignedToName: assignedAgent?.name || null,
          assignedAt: new Date().toISOString(),
        }
      : { mode: 'unassigned' },
    operationalFlow: 'support_intake',
  };

  const createdTicket = await transaction(async db => {
    const actor = (await db.query('SELECT role, is_active FROM users WHERE id=$1 FOR SHARE', [user.id])).rows[0];
    if (!actor || actor.is_active !== true || actor.role !== user.role) {
      throw Object.assign(new Error('Acesso atual ao suporte indisponível.'), {status:403, code:'FORBIDDEN'});
    }
    if (actor.role !== 'admin_saas') {
      const membership = (await db.query('SELECT role FROM organization_memberships WHERE organization_id=$1 AND user_id=$2 FOR SHARE', [organizationId,user.id])).rows[0];
      if (!membership || !['admin','gestor','consultor','suporte'].includes(membership.role) ||
          (membership.role === 'suporte' && ['consultant','developer'].includes(actor.role))) {
        throw Object.assign(new Error('Acesso atual ao suporte indisponível.'), {status:403, code:'FORBIDDEN'});
      }
    }
    const { rows } = await db.query(
    `WITH product_sla AS (
       SELECT support_sla_hours FROM products WHERE id = $4 AND organization_id=$2
     )
     INSERT INTO support_tickets (
       id, organization_id, client_id, product_id, project_id, requester_id, assigned_to,
       title, description, category, priority, status, sla_due_at, metadata
     )
     SELECT
       $1, $2, $3, $4, $5, $6, $7, $8, $9, COALESCE($10, 'geral'),
       COALESCE($11, 'medium'), COALESCE($12, 'new'),
       NOW() + (COALESCE((SELECT support_sla_hours FROM product_sla), $13, 24) || ' hours')::interval,
       COALESCE($14::jsonb, '{}'::jsonb)
     FROM (SELECT $2::uuid AS organization_id,$5::uuid AS project_id) candidate
     WHERE ${supportTicketAllowed('candidate','$15')}
       AND ($3::uuid IS NULL OR EXISTS (SELECT 1 FROM clients c WHERE c.id=$3 AND c.organization_id=$2))
       AND ($4::uuid IS NULL OR EXISTS (SELECT 1 FROM products p WHERE p.id=$4 AND p.organization_id=$2))
       AND ($5::uuid IS NULL OR EXISTS (SELECT 1 FROM projects p WHERE p.id=$5 AND p.organization_id=$2))
       AND ($3::uuid IS NULL OR $5::uuid IS NULL OR EXISTS (SELECT 1 FROM clients c JOIN projects p ON p.organization_id=c.organization_id AND p.client_id=c.legacy_company_id WHERE c.id=$3 AND p.id=$5 AND c.organization_id=$2))
       AND ($6::uuid=$15::uuid OR EXISTS (SELECT 1 FROM organization_memberships m JOIN users u ON u.id=m.user_id AND u.is_active=true WHERE m.organization_id=$2 AND m.user_id=$6))
       AND ($7::uuid IS NULL OR EXISTS (SELECT 1 FROM organization_memberships m JOIN users u ON u.id=m.user_id AND u.is_active=true AND u.role<>'client_director' WHERE m.organization_id=$2 AND m.user_id=$7 AND (m.role IN ('admin','gestor','suporte') OR (m.role IN ('consultor','desenvolvimento') AND EXISTS (SELECT 1 FROM project_memberships pm WHERE pm.organization_id=$2 AND pm.project_id=$5 AND pm.user_id=$7)))))
     RETURNING id, organization_id AS "organizationId", client_id AS "clientId", product_id AS "productId",
               project_id AS "projectId", requester_id AS "requesterId", assigned_to AS "assignedTo",
               title, description, category, priority, status, sla_due_at AS "slaDueAt",
               first_response_at AS "firstResponseAt", resolved_at AS "resolvedAt", closed_at AS "closedAt",
               recurrence_count AS "recurrenceCount", satisfaction_rating AS "satisfactionRating",
               metadata, created_at AS "createdAt", updated_at AS "updatedAt"`,
    [
      randomUUID(),
      organizationId,
      body.clientId || null,
      body.productId || null,
      body.projectId || null,
      body.requesterId || user?.id || null,
      assignedTo,
      body.title,
      body.description || null,
      aiTriage.category,
      aiTriage.priority,
      ticketStatus,
      body.slaHours || null,
      JSON.stringify(metadata),
      user.id,
    ]
  );

    const createdTicket = rows[0];
    if (!createdTicket) throw Object.assign(new Error('Projeto não atribuído ou referências inválidas para a organização.'), {status:409, code:'SUPPORT_REFERENCE_CONFLICT'});

    await db.query(
    `INSERT INTO ticket_interactions (id, organization_id, ticket_id, author_id, interaction_type, content, is_internal, metadata)
     VALUES ($1, $2, $3, $4, 'internal_note', $5, true, $6::jsonb)`,
    [
      randomUUID(),
      createdTicket.organizationId,
      createdTicket.id,
      user?.id || null,
      assignedTo
        ? `IA classificou o chamado como ${aiTriage.category}/${aiTriage.priority} e direcionou para atendimento.`
        : `IA classificou o chamado como ${aiTriage.category}/${aiTriage.priority}; aguardando atendente livre.`,
      JSON.stringify({ automation: 'support_ai_triage', aiTriage, assignedTo }),
    ]
  );

  if (assignedTo) {
    await createOperationalNotification({
      organizationId: createdTicket.organizationId,
      userId: assignedTo,
      type: 'support_ticket_assigned',
      title: `Novo chamado: ${createdTicket.title}`,
      message: `Chamado classificado como ${createdTicket.priority} em ${createdTicket.category}.`,
      actionUrl: `/support/tickets/${createdTicket.id}`,
      metadata: { ticketId: createdTicket.id, aiTriage, assignmentMode: body.assignedTo ? 'manual' : 'auto' },
    }, db);
  }

    await notifyTicketStatusChanged(createdTicket, null, db);
    return createdTicket;
  });
  res.status(201).json(createdTicket);
}));

// Explicit handoff: ticket, backlog, history and audit commit together; no external notifications.
router.post('/support/tickets/:id/development', asyncHandler(async (req, res) => {
  const ticketId=String(req.params.id);
  const body=getBody(req as AuthenticatedRequest);
  const schema=z.object({failedModuleName:z.string().trim().max(200).optional()}).strict();
  const parsed=schema.safeParse(body);
  if (!z.string().uuid().safeParse(ticketId).success || !parsed.success) { badRequest(res,'Dados de encaminhamento inválidos.'); return; }
  const actor=(req as AuthenticatedRequest).user;
  const fail=(status:number,code:string,message:string):never=>{throw Object.assign(new Error(message),{status,code});};
  const result=await transaction(async db=>{
    // Resolve organization first; all authorization is rechecked and locked inside this transaction.
    const found=(await db.query('SELECT organization_id FROM support_tickets WHERE id=$1',[ticketId])).rows[0];
    if (!found) return fail(404,'NOT_FOUND','Chamado não encontrado.');
    const org=found.organization_id;
    const user=(await db.query('SELECT role,is_active FROM users WHERE id=$1 FOR SHARE',[actor.id])).rows[0];
    if (!user || user.is_active===false || user.role==='client_director') return fail(403,'HANDOFF_FORBIDDEN','Sem permissão para encaminhar chamado.');
    const member=(await db.query('SELECT role FROM organization_memberships WHERE organization_id=$1 AND user_id=$2 FOR SHARE',[org,actor.id])).rows[0];
    const role=user.role==='admin_saas'?'admin':member?.role;
    if (!['admin','gestor','suporte','consultor'].includes(role)) return fail(403,'HANDOFF_FORBIDDEN','Sem permissão para encaminhar chamado.');
    const ticket=(await db.query('SELECT * FROM support_tickets WHERE id=$1 AND organization_id=$2 FOR UPDATE',[ticketId,org])).rows[0];
    if (!ticket) return fail(404,'NOT_FOUND','Chamado não encontrado.');
    if (role==='consultor') {
      const assigned=ticket.project_id && (await db.query('SELECT 1 FROM project_memberships WHERE organization_id=$1 AND project_id=$2 AND user_id=$3 FOR SHARE',[org,ticket.project_id,actor.id])).rows[0];
      if (!assigned) return fail(404,'NOT_FOUND','Chamado não encontrado ou sem projeto atribuído.');
    }
    if (!ticket.product_id) return fail(409,'HANDOFF_PRODUCT_REQUIRED','O chamado precisa de produto antes do encaminhamento.');
    const product=(await db.query('SELECT id FROM products WHERE id=$1 AND organization_id=$2 FOR SHARE',[ticket.product_id,org])).rows[0];
    if (!product) return fail(409,'HANDOFF_REFERENCE_CONFLICT','Produto não pertence à organização do chamado.');
    const client=ticket.client_id ? (await db.query('SELECT legacy_company_id FROM clients WHERE id=$1 AND organization_id=$2 FOR SHARE',[ticket.client_id,org])).rows[0] : null;
    if (ticket.client_id && !client) return fail(409,'HANDOFF_REFERENCE_CONFLICT','Cliente não pertence à organização do chamado.');
    const project=ticket.project_id ? (await db.query('SELECT company_id,client_id FROM projects WHERE id=$1 AND organization_id=$2 FOR SHARE',[ticket.project_id,org])).rows[0] : null;
    if (ticket.project_id && !project) return fail(409,'HANDOFF_REFERENCE_CONFLICT','Projeto não pertence à organização do chamado.');
    if (client && project && (!client.legacy_company_id || client.legacy_company_id!==project.client_id)) return fail(409,'HANDOFF_REFERENCE_CONFLICT','Cliente e projeto não possuem vínculo compatível.');
    const companyId=project?.company_id || client?.legacy_company_id;
    const auditCompany=companyId && (await db.query('SELECT id FROM companies WHERE id=$1 AND organization_id=$2 FOR SHARE',[companyId,org])).rows[0];
    if (!auditCompany) return fail(409,'HANDOFF_COMPANY_REQUIRED','Vincule o chamado a projeto ou cliente com empresa para permitir auditoria.');
    const existing=(await db.query('SELECT id,organization_id,product_id,project_id,client_id FROM product_backlog_items WHERE source_ticket_id=$1 FOR UPDATE',[ticketId])).rows[0];
    if (existing) {
      if (existing.organization_id!==org || existing.product_id!==ticket.product_id || existing.project_id!==ticket.project_id || existing.client_id!==ticket.client_id)
        return fail(409,'HANDOFF_REFERENCE_CONFLICT','Item existente tem referências divergentes; solicite revisão.');
      return {ticketId,backlogItemId:existing.id,alreadyLinked:true,status:ticket.status};
    }
    if (['resolved','closed'].includes(ticket.status)) return fail(409,'HANDOFF_TICKET_CLOSED','Reabra o chamado antes de encaminhar.');
    const impact=ticket.priority==='critical'?5:ticket.priority==='high'?4:3, urgency=impact, roi=3;
    const backlogId=randomUUID(), score=Math.round((impact*.4+urgency*.35+roi*.25)*20);
    await db.query(`INSERT INTO product_backlog_items(id,organization_id,product_id,client_id,project_id,source_ticket_id,title,description,item_type,origin,status,impact,urgency,roi,estimate_hours,priority_score,metadata,created_by)
      VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,'support','analysis',$10,$11,$12,0,$13,$14::jsonb,$15)`,
      [backlogId,org,ticket.product_id,ticket.client_id,ticket.project_id,ticketId,`Chamado: ${ticket.title}`,ticket.description,/bug|erro|falha/i.test(ticket.category)?'bug':'improvement',impact,urgency,roi,score,JSON.stringify({source:'support_ticket',ticketId,failedModuleName:parsed.data.failedModuleName||null}),actor.id]);
    await db.query("UPDATE support_tickets SET status='waiting_development',updated_at=NOW() WHERE id=$1",[ticketId]);
    await db.query(`INSERT INTO ticket_interactions(organization_id,ticket_id,author_id,interaction_type,content,is_internal,metadata)
      VALUES($1,$2,$3,'internal_note','Encaminhado ao desenvolvimento com item de backlog vinculado.',true,$4::jsonb)`,[org,ticketId,actor.id,JSON.stringify({backlogItemId:backlogId,previousStatus:ticket.status})]);
    await db.query(`INSERT INTO audit_logs(user_id,company_id,organization_id,action,resource,resource_id,details,ip_address,user_agent)
      VALUES($1,$2,$3,'support_development_handoff','support_tickets',$4,$5::jsonb,$6,$7)`,[actor.id,companyId,org,ticketId,JSON.stringify({backlogItemId:backlogId,previousStatus:ticket.status}),req.ip||null,req.get('user-agent')||null]);
    return {ticketId,backlogItemId:backlogId,alreadyLinked:false,status:'waiting_development'};
  });
  res.json(result);
}));

router.patch('/support/tickets/:id', asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  const status = body.status || null;
  if (status === 'waiting_development' || body.createBacklogItem) {
    res.status(409).json({success:false,code:'USE_DEVELOPMENT_HANDOFF',message:'Use o encaminhamento explícito ao desenvolvimento.'}); return;
  }
  const { rows: currentRows } = await query(
    `SELECT id, organization_id, client_id, product_id, project_id, requester_id, assigned_to,
            title, description, category, priority, status, metadata
     FROM support_tickets t
     WHERE t.id = $1 AND ${supportTicketAllowed('t','$2')}
     LIMIT 1`,
    [req.params.id, (req as AuthenticatedRequest).user.id]
  );
  const current = currentRows[0];
  if (!current) {
    res.status(404).json({ error: 'Chamado nao encontrado' });
    return;
  }
  const userId = getUser(req as AuthenticatedRequest)?.id || null;

  const { rows } = await query(
    `UPDATE support_tickets t
     SET assigned_to = COALESCE($1, assigned_to),
         title = COALESCE($2, title),
         description = COALESCE($3, description),
         category = COALESCE($4, category),
         priority = COALESCE($5, priority),
         status = COALESCE($6, status),
         first_response_at = CASE
           WHEN first_response_at IS NULL AND $6 IN ('in_progress', 'waiting_customer', 'waiting_development', 'resolved', 'closed')
             THEN NOW()
           ELSE first_response_at
         END,
         resolved_at = CASE WHEN $6 = 'resolved' THEN COALESCE(resolved_at, NOW()) ELSE resolved_at END,
         closed_at = CASE WHEN $6 = 'closed' THEN COALESCE(closed_at, NOW()) ELSE closed_at END,
         satisfaction_rating = COALESCE($7, satisfaction_rating),
         metadata = CASE WHEN $8::jsonb IS NULL THEN metadata ELSE metadata || $8::jsonb END,
         updated_at = NOW()
     WHERE t.id = $9 AND ${supportTicketAllowed('t','$10')}
       AND ($1::uuid IS NULL OR EXISTS (SELECT 1 FROM organization_memberships assignee_m JOIN users assignee_u ON assignee_u.id=assignee_m.user_id AND assignee_u.is_active=true AND assignee_u.role<>'client_director'
         WHERE assignee_m.organization_id=t.organization_id AND assignee_m.user_id=$1
           AND (assignee_m.role IN ('admin','gestor','suporte') OR (assignee_m.role IN ('consultor','desenvolvimento') AND EXISTS (SELECT 1 FROM project_memberships ap WHERE ap.organization_id=t.organization_id AND ap.project_id=t.project_id AND ap.user_id=$1)))))
     RETURNING id, organization_id AS "organizationId", client_id AS "clientId", product_id AS "productId",
               project_id AS "projectId", requester_id AS "requesterId", assigned_to AS "assignedTo",
               title, description, category, priority, status, sla_due_at AS "slaDueAt",
               first_response_at AS "firstResponseAt", resolved_at AS "resolvedAt", closed_at AS "closedAt",
               recurrence_count AS "recurrenceCount", satisfaction_rating AS "satisfactionRating",
               metadata, created_at AS "createdAt", updated_at AS "updatedAt"`,
    [
      body.assignedTo || null,
      body.title || null,
      body.description || null,
      body.category || null,
      body.priority || null,
      status,
      body.satisfactionRating || null,
      body.metadata ? JSON.stringify(body.metadata) : null,
      req.params.id,
      userId,
    ]
  );

  const updatedTicket = rows[0];
  if (!updatedTicket) { res.status(404).json({error:'Chamado não encontrado ou responsável não elegível.'}); return; }

  if (updatedTicket && status && status !== current.status) {
    await query(
      `INSERT INTO ticket_interactions (id, organization_id, ticket_id, author_id, interaction_type, content, is_internal, metadata)
       VALUES ($1, $2, $3, $4, 'status_change', $5, false, $6::jsonb)`,
      [
        randomUUID(),
        updatedTicket.organizationId,
        updatedTicket.id,
        userId,
        `Status alterado de ${current.status} para ${updatedTicket.status}.`,
        JSON.stringify({ automation: 'ticket_status_notification', previousStatus: current.status, status: updatedTicket.status }),
      ]
    );
    await notifyTicketStatusChanged(updatedTicket, current.status);
  }

  if (updatedTicket && body.assignedTo && body.assignedTo !== current.assigned_to) {
    await createOperationalNotification({
      organizationId: updatedTicket.organizationId,
      userId: body.assignedTo,
      type: 'support_ticket_assigned',
      title: `Chamado atribuido: ${updatedTicket.title}`,
      message: `Voce recebeu um chamado ${updatedTicket.priority} em ${updatedTicket.category}.`,
      actionUrl: `/support/tickets/${updatedTicket.id}`,
      metadata: { ticketId: updatedTicket.id, previousAssignee: current.assigned_to || null },
    });
  }

  if (updatedTicket && ['resolved', 'closed'].includes(String(status))) {
    const articleId = randomUUID();
    const interactionId = randomUUID();

    await query(
      `INSERT INTO ticket_interactions (id, organization_id, ticket_id, author_id, interaction_type, content, is_internal, metadata)
       VALUES ($1, $2, $3, $4, 'status_change', $5, true, $6::jsonb)`,
      [
        interactionId,
        updatedTicket.organizationId,
        updatedTicket.id,
        userId,
        status === 'resolved' ? 'Chamado resolvido. Base de conhecimento atualizada automaticamente.' : 'Chamado fechado. Base de conhecimento revisada automaticamente.',
        JSON.stringify({ automation: 'knowledge_article_generation', status }),
      ]
    );

    await query(
      `INSERT INTO knowledge_articles (
         id, organization_id, client_id, product_id, project_id, ticket_id, title, summary,
         root_cause, solution, procedure_steps, category, status, visibility, created_by, metadata
       )
       SELECT
         $1,
         t.organization_id,
         t.client_id,
         t.product_id,
         t.project_id,
         t.id,
         CONCAT('Solução: ', t.title),
         LEFT(COALESCE(t.description, t.title), 600),
         COALESCE(t.metadata->>'rootCause', 'Causa raiz pendente de revisão pelo suporte.'),
         COALESCE(last_interaction.content, t.description, 'Solução registrada no encerramento do chamado.'),
         $3::jsonb,
         t.category,
         'draft',
         'internal',
         $4,
         jsonb_build_object(
           'generatedBy', 'support_resolution',
           'ticketPriority', t.priority,
           'ticketStatus', t.status,
           'recurrenceCount', t.recurrence_count
         )
       FROM support_tickets t
       LEFT JOIN LATERAL (
         SELECT content
         FROM ticket_interactions
         WHERE ticket_id = t.id AND interaction_type IN ('comment', 'internal_note')
         ORDER BY created_at DESC
         LIMIT 1
       ) last_interaction ON true
       WHERE t.id = $2
       ON CONFLICT (ticket_id) DO UPDATE
       SET summary = EXCLUDED.summary,
           solution = EXCLUDED.solution,
           metadata = knowledge_articles.metadata || EXCLUDED.metadata,
           updated_at = NOW()`,
      [
        articleId,
        updatedTicket.id,
        JSON.stringify([
          'Revisar resumo gerado automaticamente',
          'Validar causa raiz',
          'Publicar artigo se o procedimento puder ser reutilizado',
        ]),
        userId,
      ]
    );
  }

  res.json(rows[0] || { id: req.params.id });
}));

router.get('/support/tickets/:id/interactions', asyncHandler(async (req, res) => {
  const actor=(req as AuthenticatedRequest).user;
  if (!z.string().uuid().safeParse(req.params.id).success) { badRequest(res,'Chamado inválido.'); return; }
  const {rows}=await query(`SELECT t.id, COALESCE(json_agg(json_build_object(
      'id',i.id,'organizationId',i.organization_id,'ticketId',i.ticket_id,'authorId',i.author_id,
      'authorName',u.name,'interactionType',i.interaction_type,'content',i.content,
      'isInternal',i.is_internal,'metadata',i.metadata,'createdAt',i.created_at
    ) ORDER BY i.created_at,i.id) FILTER (WHERE i.id IS NOT NULL),'[]'::json) AS interactions
    FROM support_tickets t LEFT JOIN ticket_interactions i ON i.ticket_id=t.id AND i.organization_id=t.organization_id
    LEFT JOIN users u ON u.id=i.author_id WHERE t.id=$1 AND ${supportTicketAllowed('t','$2')} GROUP BY t.id`,[req.params.id,actor.id]);
  if (!rows[0]) {res.status(404).json({error:'Chamado não encontrado.'}); return;}
  res.json(rows[0].interactions);
}));

router.post('/support/tickets/:id/interactions', asyncHandler(async (req, res) => {
  const body=getBody(req as AuthenticatedRequest), actor=(req as AuthenticatedRequest).user;
  if (!z.string().uuid().safeParse(req.params.id).success || typeof body.content!=='string' || !body.content.trim()) {badRequest(res,'Chamado e conteúdo válidos são obrigatórios.');return;}
  const {rows}=await query(`INSERT INTO ticket_interactions(id,organization_id,ticket_id,author_id,interaction_type,content,is_internal,metadata)
    SELECT $1,t.organization_id,t.id,$2,COALESCE($3,'comment'),$4,COALESCE($5,false),COALESCE($6::jsonb,'{}'::jsonb)
    FROM support_tickets t WHERE t.id=$7 AND ${supportTicketAllowed('t','$2')}
    RETURNING id,organization_id AS "organizationId",ticket_id AS "ticketId",author_id AS "authorId",interaction_type AS "interactionType",content,is_internal AS "isInternal",metadata,created_at AS "createdAt"`,
    [randomUUID(),actor.id,body.interactionType||null,body.content,body.isInternal||false,JSON.stringify(body.metadata||{}),req.params.id]);
  if (!rows[0]) {res.status(404).json({error:'Chamado não encontrado.'});return;}
  res.status(201).json(rows[0]);
}));

router.get('/knowledge/articles', asyncHandler(async (req, res) => {
  const organizationId = String(req.query.organizationId || req.organizationId || '');
  if (organizationId) {
    const membership = await requireTenantPermission(req as AuthenticatedRequest, res, organizationId, 'support:view', 'Sem permissao para visualizar base de conhecimento');
    if (!membership) return;
  }
  const rows = await listRows(
    `SELECT
       a.id,
       a.organization_id AS "organizationId",
       a.client_id AS "clientId",
       c.company AS "clientName",
       a.product_id AS "productId",
       p.name AS "productName",
       a.project_id AS "projectId",
       pr.name AS "projectName",
       a.ticket_id AS "ticketId",
       a.title,
       a.summary,
       a.root_cause AS "rootCause",
       a.solution,
       a.procedure_steps AS "procedureSteps",
       a.category,
       a.status,
       a.visibility,
       a.created_by AS "createdBy",
       a.metadata,
       a.created_at AS "createdAt",
       a.updated_at AS "updatedAt"
     FROM knowledge_articles a
     LEFT JOIN clients c ON c.id = a.client_id
     LEFT JOIN products p ON p.id = a.product_id
     LEFT JOIN projects pr ON pr.id = a.project_id
     WHERE ($1::uuid IS NULL OR a.organization_id = $1::uuid)
     ORDER BY a.updated_at DESC`,
    [organizationId || null]
  );

  res.json(rows);
}));

router.get('/customer-success/actions', asyncHandler(async (req, res) => {
  const organizationId = String(req.query.organizationId || req.organizationId || '');
  if (organizationId) {
    const membership = await requireTenantPermission(req as AuthenticatedRequest, res, organizationId, 'customer_success:view', 'Sem permissao para visualizar acoes de pos-venda');
    if (!membership) return;
  }
  const rows = await listRows(
    `SELECT
       a.id,
       a.organization_id AS "organizationId",
       a.client_id AS "clientId",
       c.company AS "clientName",
       a.owner_id AS "ownerId",
       u.name AS "ownerName",
       a.title,
       a.description,
       a.action_type AS "actionType",
       a.status,
       a.due_date AS "dueDate",
       a.completed_at AS "completedAt",
       a.health_signal AS "healthSignal",
       a.metadata,
       a.created_at AS "createdAt",
       a.updated_at AS "updatedAt"
     FROM customer_success_actions a
     LEFT JOIN clients c ON c.id = a.client_id
     LEFT JOIN users u ON u.id = a.owner_id
     WHERE ($1::uuid IS NULL OR a.organization_id = $1::uuid)
     ORDER BY
       CASE a.status WHEN 'open' THEN 1 WHEN 'in_progress' THEN 2 ELSE 3 END,
       a.due_date ASC NULLS LAST,
       a.created_at DESC`,
    [organizationId || null]
  );

  res.json(rows);
}));

router.post('/customer-success/actions', asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  const organizationId = body.organizationId || req.organizationId;
  if (!organizationId || !body.title) {
    badRequest(res, 'organizationId e title sao obrigatorios');
    return;
  }
  const membership = await requireTenantPermission(req as AuthenticatedRequest, res, organizationId, ['customer_success:view', 'feedback:write'], 'Sem permissao para criar acoes de pos-venda');
  if (!membership) return;

  const rows = await listRows(
    `INSERT INTO customer_success_actions (
       id, organization_id, client_id, owner_id, title, description, action_type,
       status, due_date, health_signal, metadata
     )
     VALUES ($1, $2, $3, $4, $5, $6, COALESCE($7, 'follow_up'), COALESCE($8, 'open'), $9, $10, COALESCE($11::jsonb, '{}'::jsonb))
     RETURNING id, organization_id AS "organizationId", client_id AS "clientId", owner_id AS "ownerId",
               title, description, action_type AS "actionType", status, due_date AS "dueDate",
               completed_at AS "completedAt", health_signal AS "healthSignal", metadata,
               created_at AS "createdAt", updated_at AS "updatedAt"`,
    [
      randomUUID(),
      organizationId,
      body.clientId || null,
      body.ownerId || null,
      body.title,
      body.description || null,
      body.actionType || null,
      body.status || null,
      body.dueDate || null,
      body.healthSignal || null,
      JSON.stringify(body.metadata || {}),
    ]
  );

  res.status(201).json(rows[0]);
}));

router.patch('/customer-success/actions/:id', asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  const { rows: currentRows } = await query('SELECT organization_id FROM customer_success_actions WHERE id = $1 LIMIT 1', [req.params.id]);
  const current = currentRows[0];
  if (!current) {
    res.status(404).json({ error: 'Acao de pos-venda nao encontrada' });
    return;
  }
  const membership = await requireTenantPermission(req as AuthenticatedRequest, res, current.organization_id, ['customer_success:view', 'feedback:write'], 'Sem permissao para atualizar acoes de pos-venda');
  if (!membership) return;

  const { rows } = await query(
    `UPDATE customer_success_actions
     SET owner_id = COALESCE($1, owner_id),
         title = COALESCE($2, title),
         description = COALESCE($3, description),
         action_type = COALESCE($4, action_type),
         status = COALESCE($5, status),
         due_date = COALESCE($6, due_date),
         completed_at = CASE WHEN $5 = 'completed' THEN COALESCE(completed_at, NOW()) ELSE completed_at END,
         health_signal = COALESCE($7, health_signal),
         metadata = COALESCE($8::jsonb, metadata),
         updated_at = NOW()
     WHERE id = $9
     RETURNING id, organization_id AS "organizationId", client_id AS "clientId", owner_id AS "ownerId",
               title, description, action_type AS "actionType", status, due_date AS "dueDate",
               completed_at AS "completedAt", health_signal AS "healthSignal", metadata,
               created_at AS "createdAt", updated_at AS "updatedAt"`,
    [
      body.ownerId || null,
      body.title || null,
      body.description || null,
      body.actionType || null,
      body.status || null,
      body.dueDate || null,
      body.healthSignal || null,
      body.metadata ? JSON.stringify(body.metadata) : null,
      req.params.id,
    ]
  );

  res.json(rows[0] || { id: req.params.id });
}));

router.get('/organizations/:id/dashboard', asyncHandler(async (req, res) => {
  const organizationId=String(req.params.id);
  if (!z.string().uuid().safeParse(organizationId).success) { badRequest(res,'Organização inválida.'); return; }
  // Authorization and project-scoped aggregates share one statement snapshot.
  const result=await query(`WITH identity AS (
      SELECT u.id, (u.role='admin_saas' OR m.role IN ('admin','gestor')) AS full_access
      FROM users u JOIN organizations o ON o.id=$1
      LEFT JOIN organization_memberships m ON m.organization_id=o.id AND m.user_id=u.id
      WHERE u.id=$2 AND u.is_active=true AND u.role<>'client_director'
        AND (u.role='admin_saas' OR m.role IN ('admin','gestor','consultor','desenvolvimento'))
    ), visible AS (
      SELECT p.* FROM projects p CROSS JOIN identity i WHERE p.organization_id=$1
      AND (i.full_access OR EXISTS (SELECT 1 FROM project_memberships pm WHERE pm.organization_id=p.organization_id AND pm.project_id=p.id AND pm.user_id=i.id))
    ), project_data AS (
      SELECT p.id AS "projectId",p.name AS "projectName",p.status AS "projectStatus",COALESCE(p.progress,0)::int AS "progressPercentual",p.forecast_date AS "forecastDate",
        ph.id AS "currentPhaseId",ph.name AS "currentPhaseName",ph.status AS "currentPhaseStatus",
        (SELECT count(*)::int FROM tasks t WHERE t.organization_id=p.organization_id AND t.project_id=p.id AND t.status NOT IN ('completed','cancelled') AND t.due_date<CURRENT_DATE) AS "delayedTasks",
        (SELECT count(*)::int FROM tasks t WHERE t.organization_id=p.organization_id AND t.project_id=p.id AND t.status='blocked') AS "blockedTasks",
        (SELECT count(*)::int FROM project_checklists c WHERE c.organization_id=p.organization_id AND c.project_id=p.id AND c.is_completed=false) AS "pendingChecklistItems",
        (SELECT count(*)::int FROM trainings tr WHERE tr.organization_id=p.organization_id AND tr.project_id=p.id AND tr.status='scheduled' AND tr.training_date>=CURRENT_DATE) AS "scheduledTrainings"
      FROM visible p LEFT JOIN LATERAL (SELECT id,name,status FROM project_phases f WHERE f.organization_id=p.organization_id AND f.project_id=p.id ORDER BY CASE f.status WHEN 'in_progress' THEN 0 WHEN 'blocked' THEN 1 WHEN 'pending' THEN 2 ELSE 3 END, f.phase_order LIMIT 1) ph ON true
      ORDER BY p.updated_at DESC,p.id LIMIT 8
    )
    SELECT i.full_access AS "fullAccess",
      (SELECT count(*)::int FROM visible WHERE status NOT IN ('completed','cancelled')) AS "activeProjects",
      (SELECT count(*)::int FROM visible WHERE status NOT IN ('completed','cancelled') AND (status='delayed' OR forecast_date<CURRENT_DATE)) AS "delayedProjects",
      (SELECT count(DISTINCT pm.user_id)::int FROM project_memberships pm JOIN visible p ON p.id=pm.project_id AND p.organization_id=pm.organization_id JOIN users u ON u.id=pm.user_id AND u.is_active=true AND u.role='consultant') AS "activeConsultants",
      (SELECT count(*)::int FROM trainings tr JOIN visible p ON p.id=tr.project_id AND p.organization_id=tr.organization_id WHERE tr.status='scheduled' AND tr.training_date>=CURRENT_DATE) AS "scheduledTrainings",
      (SELECT COALESCE(sum(l.hours),0)::float FROM time_logs l JOIN visible p ON p.id=l.project_id AND p.organization_id=l.organization_id) AS "loggedHours",
      (SELECT count(*)::int FROM project_checklists c JOIN visible p ON p.id=c.project_id AND p.organization_id=c.organization_id WHERE c.is_completed=false) AS "pendingChecklistItems",
      (SELECT count(*)::int FROM visible WHERE status NOT IN ('completed','cancelled') AND forecast_date BETWEEN CURRENT_DATE AND CURRENT_DATE+INTERVAL '30 days') AS "projectsNearGoLive",
      COALESCE((SELECT json_agg(d) FROM project_data d),'[]'::json) AS "executiveProjects"
    FROM identity i`,[organizationId,(req as AuthenticatedRequest).user.id]);
  if (!result.rows[0]) { forbidden(res,'Sem permissão para indicadores de projetos.'); return; }
  res.json(result.rows[0]);
}));

router.get('/organizations/:id/executive-control-tower', asyncHandler(async (req, res) => {
  const organizationId = String(req.params.id);
  if (!z.string().uuid().safeParse(organizationId).success) {
    badRequest(res, 'Organização inválida.'); return;
  }
  // One SQL statement gives authorization and all counters the same database snapshot.
  // Aggregates cover the whole organization, so they are not exposed to project-scoped roles.
  const { rows } = await query(`
    WITH authorized AS (
      SELECT o.id FROM organizations o JOIN users u ON u.id=$2 AND u.is_active=true
      LEFT JOIN organization_memberships m ON m.organization_id=o.id AND m.user_id=u.id
      WHERE o.id=$1 AND (u.role='admin_saas' OR m.role IN ('admin','gestor'))
    )
    SELECT
      (SELECT COUNT(*)::int FROM projects p WHERE p.organization_id=a.id AND p.status NOT IN ('completed','cancelled')) AS "activeProjects",
      (SELECT COUNT(*)::int FROM projects p WHERE p.organization_id=a.id AND p.status NOT IN ('completed','cancelled') AND (p.status='delayed' OR p.forecast_date<CURRENT_DATE)) AS "delayedProjects",
      (SELECT COUNT(*)::int FROM projects p WHERE p.organization_id=a.id AND p.status NOT IN ('completed','cancelled') AND p.forecast_date IS NULL) AS "projectsWithoutForecast",
      (SELECT COUNT(*)::int FROM support_tickets t WHERE t.organization_id=a.id AND t.status NOT IN ('resolved','closed')) AS "openTickets",
      (SELECT COUNT(*)::int FROM support_tickets t WHERE t.organization_id=a.id AND t.status NOT IN ('resolved','closed') AND t.sla_due_at IS NOT NULL AND t.sla_due_at<NOW()) AS "overdueTickets",
      (SELECT COUNT(*)::int FROM support_tickets t WHERE t.organization_id=a.id AND t.status NOT IN ('resolved','closed') AND t.sla_due_at IS NULL) AS "ticketsWithoutSla",
      (SELECT COUNT(*)::int FROM product_backlog_items b WHERE b.organization_id=a.id AND b.status NOT IN ('production','cancelled')) AS "openBacklog",
      statement_timestamp() AS "generatedAt"
    FROM authorized a`, [organizationId, (req as AuthenticatedRequest).user.id]);
  if (!rows[0]) { forbidden(res, 'BI executivo disponível somente para administradores e gestores da organização.'); return; }
  res.json({organizationId, generatedAt:rows[0].generatedAt, metrics:{
    activeProjects:rows[0].activeProjects, delayedProjects:rows[0].delayedProjects,
    projectsWithoutForecast:rows[0].projectsWithoutForecast, openTickets:rows[0].openTickets,
    overdueTickets:rows[0].overdueTickets, ticketsWithoutSla:rows[0].ticketsWithoutSla, openBacklog:rows[0].openBacklog,
  }});
}));

router.get('/organizations/:id/executive-daily-report', asyncHandler(async (req, res) => {
  if (!await hasOrganizationManagementAccess(req as AuthenticatedRequest, String(req.params.id))) {
    forbidden(res,'Sem permissão para relatório executivo.'); return;
  }
  res.status(503).json({success:false,code:'EXECUTIVE_REPORT_UNAVAILABLE',message:'Relatório indisponível até validação dos indicadores.'});
}));

const mapIntegrationMonitor = (row: Record<string, any>) => ({
  id: row.id,
  organizationId: row.organizationId,
  name: row.name,
  serviceType: row.serviceType,
  provider: row.provider || undefined,
  endpointUrl: row.endpointUrl || undefined,
  status: row.status,
  lastCheckAt: row.lastCheckAt || undefined,
  lastSuccessAt: row.lastSuccessAt || undefined,
  responseTimeMs: Number(row.responseTimeMs || 0),
  uptimePercent: Number(row.uptimePercent || 0),
  errorCount24h: Number(row.errorCount24h || 0),
  syncLagMinutes: Number(row.syncLagMinutes || 0),
  ownerUserId: row.ownerUserId || undefined,
  isActive: Boolean(row.isActive),
  metadata: row.metadata || {},
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
});

const integrationMonitorSelect = `
  SELECT
    id,
    organization_id AS "organizationId",
    name,
    service_type AS "serviceType",
    provider,
    endpoint_url AS "endpointUrl",
    status,
    last_check_at AS "lastCheckAt",
    last_success_at AS "lastSuccessAt",
    response_time_ms AS "responseTimeMs",
    uptime_percent AS "uptimePercent",
    error_count_24h AS "errorCount24h",
    sync_lag_minutes AS "syncLagMinutes",
    owner_user_id AS "ownerUserId",
    is_active AS "isActive",
    metadata,
    created_at AS "createdAt",
    updated_at AS "updatedAt"
  FROM integration_monitors
`;

router.get('/organizations/:id/noc', asyncHandler(async (req, res) => {
  const organizationId = String(req.params.id);
  const allowed = await hasOrganizationManagementAccess(req as AuthenticatedRequest, organizationId);
  if (!allowed) {
    forbidden(res, 'Sem acesso a organizacao informada');
    return;
  }

  const [monitorResult, eventResult] = await Promise.all([
    query(
      `${integrationMonitorSelect}
       WHERE organization_id = $1
       ORDER BY
         CASE status
           WHEN 'down' THEN 1
           WHEN 'degraded' THEN 2
           WHEN 'unknown' THEN 3
           WHEN 'maintenance' THEN 4
           ELSE 5
         END,
         name ASC`,
      [organizationId]
    ),
    query(
      `SELECT
         id,
         organization_id AS "organizationId",
         monitor_id AS "monitorId",
         severity,
         event_type AS "eventType",
         message,
         payload,
         occurred_at AS "occurredAt"
       FROM integration_monitor_events
       WHERE organization_id = $1
       ORDER BY occurred_at DESC
       LIMIT 30`,
      [organizationId]
    ),
  ]);

  const monitors = monitorResult.rows.map(mapIntegrationMonitor);
  const activeMonitors = monitors.filter((monitor) => monitor.isActive);
  const countStatus = (status: string) => activeMonitors.filter((monitor) => monitor.status === status).length;
  const totalMonitors = activeMonitors.length;
  const operational = countStatus('operational');
  const degraded = countStatus('degraded');
  const down = countStatus('down');
  const maintenance = countStatus('maintenance');
  const unknown = countStatus('unknown');
  const activeIncidents = degraded + down + unknown;
  const criticalEvents24h = eventResult.rows.filter((event) => event.severity === 'critical').length;
  const averageResponseTimeMs = totalMonitors
    ? Math.round(activeMonitors.reduce((sum, monitor) => sum + monitor.responseTimeMs, 0) / totalMonitors)
    : null;
  const averageUptimePercent = totalMonitors
    ? Number((activeMonitors.reduce((sum, monitor) => sum + monitor.uptimePercent, 0) / totalMonitors).toFixed(2))
    : null;
  const syncLagMinutes = Math.max(0, ...activeMonitors.map((monitor) => monitor.syncLagMinutes));
  const nocScore = totalMonitors === 0 ? null : Math.max(0, Math.min(100, Math.round(
    100
      - down * 22
      - degraded * 10
      - unknown * 6
      - criticalEvents24h * 4
      - Math.max(0, (averageResponseTimeMs || 0) - 500) / 25
      - Math.max(0, syncLagMinutes - 30) / 3
  )));

  const riskyMonitors = activeMonitors.filter((monitor) =>
    monitor.status === 'down' ||
    monitor.status === 'degraded' ||
    monitor.errorCount24h > 0 ||
    monitor.syncLagMinutes > 30 ||
    monitor.responseTimeMs > 800
  );
  const riskRadar = riskyMonitors.slice(0, 8).map((monitor) => ({
    title: `${monitor.name}: ${monitor.status}`,
    severity: monitor.status === 'down' ? 'critical' as const : monitor.status === 'degraded' ? 'high' as const : 'medium' as const,
    description: `${monitor.provider || monitor.serviceType} com ${monitor.responseTimeMs}ms, ${monitor.errorCount24h} erros em 24h e atraso de ${monitor.syncLagMinutes} min.`,
    ownerRole: 'NOC / Suporte tecnico',
  }));
  const actionPlan = [
    ...riskyMonitors.slice(0, 6).map((monitor) => ({
      title: `Validar ${monitor.name}`,
      ownerRole: 'NOC / Suporte tecnico',
      deadline: monitor.status === 'down' ? 'Agora' : 'Proximas 2h',
      priority: monitor.status === 'down' ? 'critical' as const : monitor.status === 'degraded' ? 'high' as const : 'medium' as const,
    })),
    ...(totalMonitors > 0 && down === 0 && degraded === 0 ? [{
      title: 'Executar varredura preventiva das integracoes criticas',
      ownerRole: 'NOC / Infraestrutura',
      deadline: 'Hoje',
      priority: 'low' as const,
    }] : []),
  ].slice(0, 8);

  res.json({
    organizationId,
    generatedAt: new Date().toISOString(),
    nocScore,
    summary: {
      totalMonitors,
      operational,
      degraded,
      down,
      maintenance,
      unknown,
      activeIncidents,
      criticalEvents24h,
      averageResponseTimeMs,
      averageUptimePercent,
      syncLagMinutes,
    },
    monitors,
    events: eventResult.rows,
    riskRadar,
    actionPlan,
  });
}));

router.post('/organizations/:id/noc/monitors', asyncHandler(async (req, res) => {
  const organizationId = String(req.params.id);
  const membership = await requireOrganizationAccess(req as AuthenticatedRequest, organizationId);
  if (!membership) {
    forbidden(res, 'Sem acesso a organizacao informada');
    return;
  }

  const body = getBody(req as AuthenticatedRequest);
  const name = String(body.name || '').trim();
  if (!name) {
    badRequest(res, 'Nome do monitor obrigatorio');
    return;
  }

  const { rows } = await query(
    `INSERT INTO integration_monitors
       (organization_id, name, service_type, provider, endpoint_url, status, metadata)
     VALUES ($1, $2, $3, NULLIF($4, ''), NULLIF($5, ''), COALESCE(NULLIF($6, ''), 'unknown'), COALESCE($7::jsonb, '{}'::jsonb))
     RETURNING *`,
    [
      organizationId,
      name,
      String(body.serviceType || 'api'),
      String(body.provider || ''),
      String(body.endpointUrl || ''),
      String(body.status || 'unknown'),
      JSON.stringify(body.metadata || {}),
    ]
  );

  const inserted = await query(
    `${integrationMonitorSelect} WHERE id = $1`,
    [rows[0].id]
  );
  res.status(201).json(mapIntegrationMonitor(inserted.rows[0]));
}));

router.patch('/noc/monitors/:id', asyncHandler(async (req, res) => {
  const monitorId = String(req.params.id);
  const current = await query(`${integrationMonitorSelect} WHERE id = $1 LIMIT 1`, [monitorId]);
  if (!current.rows[0]) {
    res.status(404).json({ error: 'Monitor nao encontrado' });
    return;
  }

  const membership = await requireOrganizationAccess(req as AuthenticatedRequest, current.rows[0].organizationId);
  if (!membership) {
    forbidden(res, 'Sem acesso ao monitor informado');
    return;
  }

  const body = getBody(req as AuthenticatedRequest);
  const previous = mapIntegrationMonitor(current.rows[0]);
  const values = [
    monitorId,
    body.name ?? previous.name,
    body.serviceType ?? previous.serviceType,
    body.provider ?? previous.provider ?? null,
    body.endpointUrl ?? previous.endpointUrl ?? null,
    body.status ?? previous.status,
    body.responseTimeMs ?? previous.responseTimeMs,
    body.uptimePercent ?? previous.uptimePercent,
    body.errorCount24h ?? previous.errorCount24h,
    body.syncLagMinutes ?? previous.syncLagMinutes,
    body.isActive ?? previous.isActive,
  ];

  const updated = await query(
    `UPDATE integration_monitors
     SET name = $2,
         service_type = $3,
         provider = $4,
         endpoint_url = $5,
         status = $6,
         response_time_ms = $7,
         uptime_percent = $8,
         error_count_24h = $9,
         sync_lag_minutes = $10,
         is_active = $11,
         updated_at = NOW()
     WHERE id = $1
     RETURNING id`,
    values
  );

  if (body.status && body.status !== previous.status) {
    await query(
      `INSERT INTO integration_monitor_events (organization_id, monitor_id, severity, event_type, message, payload)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb)`,
      [
        previous.organizationId,
        monitorId,
        body.status === 'operational' ? 'resolved' : body.status === 'down' ? 'critical' : 'warning',
        body.status === 'operational' ? 'recovery' : body.status === 'down' ? 'downtime' : 'manual',
        `${previous.name} mudou de ${previous.status} para ${body.status}.`,
        JSON.stringify({ previousStatus: previous.status, currentStatus: body.status }),
      ]
    );
  }

  const refreshed = await query(`${integrationMonitorSelect} WHERE id = $1`, [updated.rows[0].id]);
  res.json(mapIntegrationMonitor(refreshed.rows[0]));
}));

// No real connector health probe is implemented. Never mark an integration as
// verified using synthetic response times or guessed recovery values.
router.post('/noc/monitors/:id/check', asyncHandler(async (_req, res) => {
  res.status(503).json({ success: false, code: 'NOC_CHECK_UNAVAILABLE', message: 'Verificação automática indisponível: nenhuma sonda real foi configurada.' });
}));

const mapOperationalPlaybook = (row: Record<string, any>) => ({
  id: row.id,
  organizationId: row.organizationId,
  name: row.name,
  sector: row.sector,
  triggerType: row.triggerType,
  description: row.description || undefined,
  conditions: row.conditions || {},
  actions: Array.isArray(row.actions) ? row.actions : [],
  isActive: Boolean(row.isActive),
  estimatedMinutesSaved: Number(row.estimatedMinutesSaved || 0),
  successRate: Number(row.successRate || 0),
  lastRunAt: row.lastRunAt || undefined,
  createdBy: row.createdBy || undefined,
  metadata: row.metadata || {},
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
});

const operationalPlaybookSelect = `
  SELECT
    id,
    organization_id AS "organizationId",
    name,
    sector,
    trigger_type AS "triggerType",
    description,
    conditions,
    actions,
    is_active AS "isActive",
    estimated_minutes_saved AS "estimatedMinutesSaved",
    success_rate AS "successRate",
    last_run_at AS "lastRunAt",
    created_by AS "createdBy",
    metadata,
    created_at AS "createdAt",
    updated_at AS "updatedAt"
  FROM operational_playbooks
`;

const automationQueueSelect = `
  SELECT
    id,
    organization_id AS "organizationId",
    automation_type AS "automationType",
    source_entity_type AS "sourceEntityType",
    source_entity_id AS "sourceEntityId",
    title,
    recommendation,
    status,
    priority,
    owner_role AS "ownerRole",
    due_at AS "dueAt",
    generated_payload AS "generatedPayload",
    created_by AS "createdBy",
    created_at AS "createdAt",
    updated_at AS "updatedAt"
  FROM operational_automation_queue
`;

const getAutomationQueueSnapshot = async (organizationId: string) => {
  const { rows } = await query(
    `${automationQueueSelect}
     WHERE organization_id = $1
     ORDER BY CASE status WHEN 'suggested' THEN 1 WHEN 'queued' THEN 2 WHEN 'running' THEN 3 WHEN 'done' THEN 4 ELSE 5 END,
              CASE priority WHEN 'critical' THEN 1 WHEN 'high' THEN 2 WHEN 'medium' THEN 3 ELSE 4 END,
              created_at DESC
     LIMIT 120`,
    [organizationId]
  );
  return {
    organizationId,
    generatedAt: new Date().toISOString(),
    summary: {
      suggested: rows.filter((item) => item.status === 'suggested').length,
      queued: rows.filter((item) => item.status === 'queued').length,
      done: rows.filter((item) => item.status === 'done').length,
      critical: rows.filter((item) => item.priority === 'critical' && !['done', 'dismissed'].includes(item.status)).length,
      estimatedMinutesSaved: rows.filter((item) => ['queued', 'done'].includes(item.status)).length * 20,
    },
    items: rows,
  };
};

const enqueueAutomationSuggestion = async (
  organizationId: string,
  item: {
    automationType: string;
    sourceEntityType?: string | null;
    sourceEntityId?: string | null;
    title: string;
    recommendation: string;
    priority?: string;
    ownerRole?: string;
    dueAt?: string | null;
    generatedPayload?: Record<string, unknown>;
    createdBy?: string | null;
  }
) => {
  await query(
    `INSERT INTO operational_automation_queue (
       id, organization_id, automation_type, source_entity_type, source_entity_id,
       title, recommendation, status, priority, owner_role, due_at, generated_payload, created_by
     )
     SELECT $1, $2, $3, $4, $5, $6, $7, 'suggested', COALESCE($8, 'medium'), $9, $10,
            COALESCE($11::jsonb, '{}'::jsonb), $12
     WHERE NOT EXISTS (
       SELECT 1 FROM operational_automation_queue
       WHERE organization_id = $2
         AND automation_type = $3
         AND COALESCE(source_entity_id::text, '') = COALESCE($5::text, '')
         AND status IN ('suggested', 'queued', 'running')
     )`,
    [
      randomUUID(),
      organizationId,
      item.automationType,
      item.sourceEntityType || null,
      item.sourceEntityId || null,
      item.title,
      item.recommendation,
      item.priority || 'medium',
      item.ownerRole || null,
      item.dueAt || null,
      JSON.stringify(item.generatedPayload || {}),
      item.createdBy || null,
    ]
  );
};

const seedOperationalPlaybooks = async (organizationId: string, userId?: string) => {
  const defaults = [
    {
      name: 'Escalonar SLA vencido',
      sector: 'support',
      triggerType: 'support_sla_overdue',
      description: 'Agrupa chamados com SLA vencido e orienta a fila de escalonamento do suporte.',
      conditions: { overdueSlaGreaterThan: 0 },
      actions: [
        { type: 'prioritize_support_queue', label: 'Priorizar chamados com SLA vencido' },
        { type: 'create_manager_followup', label: 'Abrir follow-up para coordenação de suporte' },
      ],
      estimatedMinutesSaved: 45,
    },
    {
      name: 'Preparar Go Live assistido',
      sector: 'implementation',
      triggerType: 'implementation_golive_window',
      description: 'Aciona conferência preventiva para projetos com Go Live nos próximos 14 dias.',
      conditions: { forecastDateWithinDays: 14 },
      actions: [
        { type: 'review_checklists', label: 'Revisar checklists pendentes' },
        { type: 'schedule_assisted_golive', label: 'Confirmar agenda de Go Live assistido' },
      ],
      estimatedMinutesSaved: 60,
    },
    {
      name: 'Recuperar cliente sem treinamento',
      sector: 'customer_success',
      triggerType: 'client_without_training',
      description: 'Gera rotina de CS para clientes ativos sem cobertura de treinamento.',
      conditions: { activeClientsWithoutTrainingGreaterThan: 0 },
      actions: [
        { type: 'create_cs_action', label: 'Criar ação de treinamento para CS' },
        { type: 'recommend_training_calendar', label: 'Sugerir agenda de capacitação' },
      ],
      estimatedMinutesSaved: 35,
    },
    {
      name: 'Triar Dev Fire',
      sector: 'product',
      triggerType: 'product_dev_fire',
      description: 'Separa bugs críticos de melhorias e orienta fila de desenvolvimento/QA.',
      conditions: { criticalBugsGreaterThan: 0 },
      actions: [
        { type: 'prioritize_backlog', label: 'Priorizar backlog por impacto e urgência' },
        { type: 'prepare_release_comms', label: 'Preparar comunicação de correção' },
      ],
      estimatedMinutesSaved: 50,
    },
    {
      name: 'Responder incidente NOC',
      sector: 'noc',
      triggerType: 'noc_active_incident',
      description: 'Padroniza resposta para integrações degradadas ou indisponíveis.',
      conditions: { activeIncidentsGreaterThan: 0 },
      actions: [
        { type: 'run_health_checks', label: 'Executar verificações dos conectores críticos' },
        { type: 'open_incident_timeline', label: 'Registrar linha do tempo do incidente' },
      ],
      estimatedMinutesSaved: 40,
    },
  ];

  await Promise.all(defaults.map((playbook) =>
    query(
      `INSERT INTO operational_playbooks
         (organization_id, name, sector, trigger_type, description, conditions, actions,
          estimated_minutes_saved, success_rate, created_by)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb, $7::jsonb, $8, 100, $9)
       ON CONFLICT (organization_id, trigger_type) DO NOTHING`,
      [
        organizationId,
        playbook.name,
        playbook.sector,
        playbook.triggerType,
        playbook.description,
        JSON.stringify(playbook.conditions),
        JSON.stringify(playbook.actions),
        playbook.estimatedMinutesSaved,
        userId || null,
      ]
    )
  ));
};

router.get('/organizations/:id/automation-queue', asyncHandler(async (req, res) => {
  const organizationId = String(req.params.id);
  const allowed = await hasOrganizationManagementAccess(req as AuthenticatedRequest, organizationId);
  if (!allowed) {
    forbidden(res, 'Sem acesso a organizacao informada');
    return;
  }
  res.json(await getAutomationQueueSnapshot(organizationId));
}));

router.post('/organizations/:id/automation-queue/generate', asyncHandler(async (req, res) => {
  const organizationId = String(req.params.id);
  const membership = await requireOrganizationAccess(req as AuthenticatedRequest, organizationId);
  if (!membership || !['admin', 'gestor'].includes(String(membership.role))) {
    forbidden(res, 'Sem permissao para gerar automacoes operacionais');
    return;
  }
  const userId = getUser(req as AuthenticatedRequest)?.id || null;

  const [slaResult, recurrentResult, releaseResult, projectRiskResult] = await Promise.all([
    query(
      `SELECT id, title, priority
       FROM support_tickets
       WHERE organization_id = $1
         AND sla_due_at IS NOT NULL
         AND sla_due_at < NOW()
         AND status NOT IN ('resolved', 'closed')
       ORDER BY sla_due_at ASC
       LIMIT 5`,
      [organizationId]
    ),
    query(
      `SELECT id, title, recurrence_count
       FROM support_tickets
       WHERE organization_id = $1
         AND recurrence_count > 1
         AND status IN ('resolved', 'closed')
       ORDER BY updated_at DESC
       LIMIT 5`,
      [organizationId]
    ),
    query(
      `SELECT r.id, r.version, p.name AS "productName"
       FROM product_releases r
       JOIN products p ON p.id = r.product_id
       WHERE r.organization_id = $1
         AND r.status IN ('planned', 'in_progress')
       ORDER BY r.release_date ASC NULLS LAST, r.created_at DESC
       LIMIT 5`,
      [organizationId]
    ),
    query(
      `SELECT id, name, progress, forecast_date
       FROM projects
       WHERE organization_id = $1
         AND status NOT IN ('completed', 'cancelled')
         AND forecast_date IS NOT NULL
         AND forecast_date < CURRENT_DATE + INTERVAL '14 days'
         AND COALESCE(progress, 0) < 85
       ORDER BY forecast_date ASC
       LIMIT 5`,
      [organizationId]
    ),
  ]);

  await enqueueAutomationSuggestion(organizationId, {
    automationType: 'daily_report',
    title: 'Preparar relatório executivo diário',
    recommendation: 'Consolidar indicadores de suporte, implantação, QA, desenvolvimento, CS e financeiro para envio à diretoria.',
    priority: 'medium',
    ownerRole: 'Diretoria / Gestores',
    dueAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    generatedPayload: { channelTargets: ['dashboard', 'email', 'whatsapp'] },
    createdBy: userId,
  });

  for (const ticket of recurrentResult.rows) {
    await enqueueAutomationSuggestion(organizationId, {
      automationType: 'support_kb_article',
      sourceEntityType: 'support_ticket',
      sourceEntityId: ticket.id,
      title: `Gerar artigo para chamado recorrente: ${ticket.title}`,
      recommendation: 'Criar resumo, causa raiz, solução e procedimento na base de conhecimento.',
      priority: 'high',
      ownerRole: 'Suporte / Conhecimento',
      generatedPayload: { recurrenceCount: ticket.recurrence_count },
      createdBy: userId,
    });
  }

  for (const release of releaseResult.rows) {
    await enqueueAutomationSuggestion(organizationId, {
      automationType: 'release_notes',
      sourceEntityType: 'product_release',
      sourceEntityId: release.id,
      title: `Preparar release notes: ${release.productName} ${release.version}`,
      recommendation: 'Gerar comunicado, documentação e treinamento vinculados ao release.',
      priority: 'medium',
      ownerRole: 'Produto / CS',
      generatedPayload: { productName: release.productName, version: release.version },
      createdBy: userId,
    });
  }

  for (const ticket of slaResult.rows) {
    await enqueueAutomationSuggestion(organizationId, {
      automationType: 'action_plan',
      sourceEntityType: 'support_ticket',
      sourceEntityId: ticket.id,
      title: `Plano de ação para SLA vencido: ${ticket.title}`,
      recommendation: 'Escalar atendimento, definir responsável e comunicar o cliente com previsão de solução.',
      priority: ticket.priority === 'critical' ? 'critical' : 'high',
      ownerRole: 'Suporte',
      createdBy: userId,
    });
  }

  for (const project of projectRiskResult.rows) {
    await enqueueAutomationSuggestion(organizationId, {
      automationType: 'action_plan',
      sourceEntityType: 'project',
      sourceEntityId: project.id,
      title: `Plano de ação para implantação em risco: ${project.name}`,
      recommendation: 'Revisar pendências críticas, agenda de treinamento e aceite antes do Go Live.',
      priority: 'high',
      ownerRole: 'PMO / Implantação',
      generatedPayload: { progress: project.progress, forecastDate: project.forecast_date },
      createdBy: userId,
    });
  }

  await auditPlatformEvent(req as AuthenticatedRequest, {
    organizationId,
    action: 'automation_queue.generate',
    resource: 'operational_automation_queue',
    details: {
      sla: slaResult.rows.length,
      recurrent: recurrentResult.rows.length,
      releases: releaseResult.rows.length,
      projects: projectRiskResult.rows.length,
    },
  });

  res.json(await getAutomationQueueSnapshot(organizationId));
}));

router.patch('/automation-queue/:id', asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  if (!['suggested', 'queued', 'running', 'done', 'dismissed'].includes(String(body.status || ''))) {
    badRequest(res, 'status invalido');
    return;
  }
  const current = await query(`${automationQueueSelect} WHERE id = $1 LIMIT 1`, [req.params.id]);
  const organizationId = current.rows[0]?.organizationId;
  if (!organizationId) {
    res.status(404).json({ error: 'Automacao nao encontrada' });
    return;
  }
  const membership = await requireOrganizationAccess(req as AuthenticatedRequest, organizationId);
  if (!membership || !['admin', 'gestor'].includes(String(membership.role))) {
    forbidden(res, 'Sem permissao para atualizar automacao');
    return;
  }

  const { rows } = await query(
    `UPDATE operational_automation_queue
     SET status = $2,
         updated_at = NOW()
     WHERE id = $1
     RETURNING id`,
    [req.params.id, body.status]
  );
  const updated = await query(`${automationQueueSelect} WHERE id = $1 LIMIT 1`, [rows[0].id]);
  await auditPlatformEvent(req as AuthenticatedRequest, {
    organizationId,
    action: 'automation_queue.update',
    resource: 'operational_automation_queue',
    resourceId: rows[0].id,
    previousValue: current.rows[0],
    newValue: updated.rows[0],
    details: { status: body.status },
  });
  res.json(updated.rows[0]);
}));

router.get('/organizations/:id/operational-playbooks', asyncHandler(async (req, res) => {
  const organizationId = String(req.params.id);
  const user = getUser(req as AuthenticatedRequest);
  const allowed = await hasOrganizationManagementAccess(req as AuthenticatedRequest, organizationId);
  if (!allowed) {
    forbidden(res, 'Sem acesso a organizacao informada');
    return;
  }

  const count = async (sql: string, params: unknown[] = [organizationId]) => {
    const { rows } = await query(sql, params);
    return Number(rows[0]?.count || 0);
  };

  const [
    overdueSla,
    projectsNearGoLive,
    clientsWithoutTraining,
    criticalBugs,
    nocIncidents,
    runsToday,
    runsMonth,
    playbookResult,
    runResult,
  ] = await Promise.all([
    count("SELECT COUNT(*)::int AS count FROM support_tickets WHERE organization_id = $1 AND sla_due_at IS NOT NULL AND sla_due_at < NOW() AND status NOT IN ('resolved', 'closed')"),
    count("SELECT COUNT(*)::int AS count FROM projects WHERE organization_id = $1 AND forecast_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '14 days' AND status <> 'completed'"),
    count(`SELECT COUNT(*)::int AS count
           FROM clients c
           WHERE c.organization_id = $1
             AND c.status = 'active'
             AND NOT EXISTS (
               SELECT 1 FROM trainings t
               WHERE t.client_id = c.id AND t.status IN ('scheduled', 'completed')
             )`),
    count("SELECT COUNT(*)::int AS count FROM product_backlog_items WHERE organization_id = $1 AND item_type = 'bug' AND impact >= 4 AND urgency >= 4 AND status NOT IN ('production', 'cancelled')"),
    count("SELECT COUNT(*)::int AS count FROM integration_monitors WHERE organization_id = $1 AND is_active = true AND status IN ('degraded', 'down', 'unknown')"),
    count("SELECT COUNT(*)::int AS count FROM operational_playbook_runs WHERE organization_id = $1 AND created_at >= CURRENT_DATE"),
    count("SELECT COUNT(*)::int AS count FROM operational_playbook_runs WHERE organization_id = $1 AND created_at >= date_trunc('month', CURRENT_DATE)"),
    query(`${operationalPlaybookSelect} WHERE organization_id = $1 ORDER BY is_active DESC, sector ASC, name ASC`, [organizationId]),
    query(
      `SELECT
         r.id,
         r.organization_id AS "organizationId",
         r.playbook_id AS "playbookId",
         p.name AS "playbookName",
         r.status,
         r.trigger_context AS "triggerContext",
         r.actions_executed AS "actionsExecuted",
         r.result_summary AS "resultSummary",
         r.created_by AS "createdBy",
         r.started_at AS "startedAt",
         r.completed_at AS "completedAt",
         r.created_at AS "createdAt"
       FROM operational_playbook_runs r
       JOIN operational_playbooks p ON p.id = r.playbook_id
       WHERE r.organization_id = $1
       ORDER BY r.created_at DESC
       LIMIT 12`,
      [organizationId]
    ),
  ]);

  const playbooks = playbookResult.rows.map(mapOperationalPlaybook) as ReturnType<typeof mapOperationalPlaybook>[];
  const playbookByTrigger = new Map<string, ReturnType<typeof mapOperationalPlaybook>>(
    playbooks.map((playbook) => [playbook.triggerType, playbook])
  );
  const recommendationSeeds = [
    {
      triggerType: 'support_sla_overdue',
      value: overdueSla,
      title: 'Escalonar SLA vencido',
      description: `${overdueSla} chamados estao com SLA vencido e precisam de fila priorizada.`,
      severity: overdueSla > 3 ? 'critical' as const : overdueSla > 0 ? 'high' as const : 'low' as const,
      expectedImpact: 'Reduzir atraso de atendimento e ruído com clientes',
    },
    {
      triggerType: 'implementation_golive_window',
      value: projectsNearGoLive,
      title: 'Preparar Go Live assistido',
      description: `${projectsNearGoLive} projetos possuem Go Live nos proximos 14 dias.`,
      severity: projectsNearGoLive > 5 ? 'high' as const : projectsNearGoLive > 0 ? 'medium' as const : 'low' as const,
      expectedImpact: 'Evitar viradas com checklist incompleto',
    },
    {
      triggerType: 'client_without_training',
      value: clientsWithoutTraining,
      title: 'Recuperar cliente sem treinamento',
      description: `${clientsWithoutTraining} clientes ativos nao possuem treinamento registrado.`,
      severity: clientsWithoutTraining > 5 ? 'high' as const : clientsWithoutTraining > 0 ? 'medium' as const : 'low' as const,
      expectedImpact: 'Aumentar adoção e reduzir chamados de uso',
    },
    {
      triggerType: 'product_dev_fire',
      value: criticalBugs,
      title: 'Triar Dev Fire',
      description: `${criticalBugs} bugs de alto impacto/urgencia estao fora de producao.`,
      severity: criticalBugs > 2 ? 'critical' as const : criticalBugs > 0 ? 'high' as const : 'low' as const,
      expectedImpact: 'Separar incidentes reais de melhorias e acelerar QA',
    },
    {
      triggerType: 'noc_active_incident',
      value: nocIncidents,
      title: 'Responder incidente NOC',
      description: `${nocIncidents} monitores ativos estao degradados, indisponiveis ou desconhecidos.`,
      severity: nocIncidents > 1 ? 'critical' as const : nocIncidents > 0 ? 'high' as const : 'low' as const,
      expectedImpact: 'Reduzir MTTR de integrações criticas',
    },
  ];

  const recommendations = recommendationSeeds
    .filter((seed) => seed.value > 0)
    .map((seed) => ({
      playbookId: playbookByTrigger.get(seed.triggerType)?.id || '',
      title: seed.title,
      description: seed.description,
      severity: seed.severity,
      expectedImpact: seed.expectedImpact,
    }))
    .filter((recommendation) => Boolean(recommendation.playbookId));

  const activePlaybooks = playbooks.filter((playbook) => playbook.isActive);
  const averageSuccessRate = activePlaybooks.length
    ? Number((activePlaybooks.reduce((sum, playbook) => sum + playbook.successRate, 0) / activePlaybooks.length).toFixed(1))
    : 0;

  res.json({
    organizationId,
    generatedAt: new Date().toISOString(),
    summary: {
      totalPlaybooks: playbooks.length,
      activePlaybooks: activePlaybooks.length,
      recommendations: recommendations.length,
      runsToday,
      estimatedHoursSavedMonth: Number(((runsMonth * activePlaybooks.reduce((sum, playbook) => sum + playbook.estimatedMinutesSaved, 0)) / Math.max(activePlaybooks.length, 1) / 60).toFixed(1)),
      averageSuccessRate,
    },
    signals: [
      { key: 'overdueSla', label: 'SLA vencido', value: overdueSla, severity: overdueSla > 3 ? 'critical' : overdueSla > 0 ? 'high' : 'low' },
      { key: 'projectsNearGoLive', label: 'Go Live 14 dias', value: projectsNearGoLive, severity: projectsNearGoLive > 5 ? 'high' : projectsNearGoLive > 0 ? 'medium' : 'low' },
      { key: 'clientsWithoutTraining', label: 'Sem treinamento', value: clientsWithoutTraining, severity: clientsWithoutTraining > 5 ? 'high' : clientsWithoutTraining > 0 ? 'medium' : 'low' },
      { key: 'criticalBugs', label: 'Dev Fires', value: criticalBugs, severity: criticalBugs > 2 ? 'critical' : criticalBugs > 0 ? 'high' : 'low' },
      { key: 'nocIncidents', label: 'Incidentes NOC', value: nocIncidents, severity: nocIncidents > 1 ? 'critical' : nocIncidents > 0 ? 'high' : 'low' },
    ],
    playbooks,
    recommendations,
    recentRuns: runResult.rows,
  });
}));

router.patch('/operational-playbooks/:id', asyncHandler(async (req, res) => {
  const playbookId = String(req.params.id);
  const current = await query(`${operationalPlaybookSelect} WHERE id = $1 LIMIT 1`, [playbookId]);
  if (!current.rows[0]) {
    res.status(404).json({ error: 'Playbook nao encontrado' });
    return;
  }

  const membership = await requireOrganizationAccess(req as AuthenticatedRequest, current.rows[0].organizationId);
  if (!membership) {
    forbidden(res, 'Sem acesso ao playbook informado');
    return;
  }

  const body = getBody(req as AuthenticatedRequest);
  const previous = mapOperationalPlaybook(current.rows[0]);
  const { rows } = await query(
    `UPDATE operational_playbooks
     SET is_active = $2,
         estimated_minutes_saved = $3,
         success_rate = $4,
         updated_at = NOW()
     WHERE id = $1
     RETURNING id`,
    [
      playbookId,
      body.isActive ?? previous.isActive,
      body.estimatedMinutesSaved ?? previous.estimatedMinutesSaved,
      body.successRate ?? previous.successRate,
    ]
  );

  const refreshed = await query(`${operationalPlaybookSelect} WHERE id = $1`, [rows[0].id]);
  res.json(mapOperationalPlaybook(refreshed.rows[0]));
}));

router.post('/operational-playbooks/:id/run', asyncHandler(async (req, res) => {
  const playbookId = String(req.params.id);
  const user = getUser(req as AuthenticatedRequest);
  const current = await query(`${operationalPlaybookSelect} WHERE id = $1 LIMIT 1`, [playbookId]);
  if (!current.rows[0]) {
    res.status(404).json({ error: 'Playbook nao encontrado' });
    return;
  }

  const playbook = mapOperationalPlaybook(current.rows[0]);
  const membership = await requireOrganizationAccess(req as AuthenticatedRequest, playbook.organizationId);
  if (!membership) {
    forbidden(res, 'Sem acesso ao playbook informado');
    return;
  }

  const body = getBody(req as AuthenticatedRequest);
  const triggerContext = body.triggerContext || {};
  const resultSummary = `${playbook.name} executado com ${playbook.actions.length} acoes padronizadas.`;

  const { rows } = await query(
    `INSERT INTO operational_playbook_runs
       (organization_id, playbook_id, status, trigger_context, actions_executed, result_summary, created_by, completed_at)
     VALUES ($1, $2, 'completed', $3::jsonb, $4::jsonb, $5, $6, NOW())
     RETURNING id`,
    [
      playbook.organizationId,
      playbook.id,
      JSON.stringify(triggerContext),
      JSON.stringify(playbook.actions),
      resultSummary,
      user?.id || null,
    ]
  );

  await query(
    `UPDATE operational_playbooks
     SET last_run_at = NOW(),
         success_rate = LEAST(100, success_rate + 0.1),
         updated_at = NOW()
     WHERE id = $1`,
    [playbook.id]
  );

  const run = await query(
    `SELECT
       r.id,
       r.organization_id AS "organizationId",
       r.playbook_id AS "playbookId",
       p.name AS "playbookName",
       r.status,
       r.trigger_context AS "triggerContext",
       r.actions_executed AS "actionsExecuted",
       r.result_summary AS "resultSummary",
       r.created_by AS "createdBy",
       r.started_at AS "startedAt",
       r.completed_at AS "completedAt",
       r.created_at AS "createdAt"
     FROM operational_playbook_runs r
     JOIN operational_playbooks p ON p.id = r.playbook_id
     WHERE r.id = $1`,
    [rows[0].id]
  );

  res.status(201).json(run.rows[0]);
}));

router.get('/organizations/:id/notifications', notificationAccess('id'), asyncHandler(async (req, res) => {
  const rows = await listRows(
    `SELECT id, user_id AS "userId", company_id AS "companyId", organization_id AS "organizationId",
            type, title, message, is_read AS "isRead", action_url AS "actionUrl", created_at AS "createdAt"
     FROM notifications
     WHERE organization_id = $1 AND user_id = $2 AND ${notificationIdentitySql('notifications.organization_id','$2')}
     ORDER BY COALESCE(created_at, '-infinity'::timestamptz) DESC, id DESC
     LIMIT 50`,
    [req.params.id,(req as AuthenticatedRequest).user.id]
  );
  res.json(rows);
}));

// The anchor and page are checked in one statement for this recipient and organization.
router.get('/organizations/:id/notifications/older', notificationAccess('id'), asyncHandler(async (req, res) => {
  const cursor = req.query.before;
  if (typeof cursor !== 'string' || !z.string().uuid().safeParse(cursor).success) {
    badRequest(res, 'Cursor de notificações inválido.'); return;
  }
  const rows = await listRows(
    `SELECT page.id, page.user_id AS "userId", page.company_id AS "companyId", page.organization_id AS "organizationId",
            page.type, page.title, page.message, page.is_read AS "isRead", page.action_url AS "actionUrl", page.created_at AS "createdAt"
     FROM notifications anchor
     LEFT JOIN LATERAL (
       SELECT n.* FROM notifications n
       WHERE n.organization_id = $1 AND n.user_id = $2
         AND ${notificationIdentitySql('n.organization_id', '$2')}
         AND (COALESCE(n.created_at, '-infinity'::timestamptz), n.id) < (COALESCE(anchor.created_at, '-infinity'::timestamptz), anchor.id)
       ORDER BY COALESCE(n.created_at, '-infinity'::timestamptz) DESC, n.id DESC
       LIMIT 50
     ) page ON true
     WHERE anchor.id = $3 AND anchor.organization_id = $1 AND anchor.user_id = $2
       AND ${notificationIdentitySql('anchor.organization_id', '$2')}`,
    [req.params.id, (req as AuthenticatedRequest).user.id, cursor]
  );
  if (!rows.length) { res.status(409).json({ error: 'A referência da lista não está mais disponível. Atualize as notificações.' }); return; }
  res.json(rows.filter(row => row.id !== null));
}));

router.get('/organizations/:id/dashboard-preferences', asyncHandler(async (_req, res) => {
  res.json({ widgets: [], layout: 'default' });
}));

router.put('/organizations/:id/dashboard-preferences', asyncHandler(async (req, res) => {
  res.json(getBody(req as AuthenticatedRequest));
}));

// No persistent implementation exists yet; do not claim a successful save.
router.get('/organizations/:orgId/projects/:projectId/workspace-preferences', (_req, res) => {
  res.status(503).json({ code: 'WORKSPACE_PREFERENCES_UNAVAILABLE', message: 'Preferências de workspace ainda não são persistidas.' });
});
router.put('/organizations/:orgId/projects/:projectId/workspace-preferences', (_req, res) => {
  res.status(503).json({ code: 'WORKSPACE_PREFERENCES_UNAVAILABLE', message: 'Preferências de workspace ainda não são persistidas.' });
});

router.patch('/organizations/:orgId/notifications/:id/read', notificationAccess('orgId'), asyncHandler(async (req, res) => {
  const { rows } = await query(
    `UPDATE notifications
     SET is_read = true
     WHERE id = $1 AND organization_id = $2 AND user_id = $3 AND ${notificationIdentitySql('notifications.organization_id','$3')}
     RETURNING id, user_id AS "userId", company_id AS "companyId", organization_id AS "organizationId",
       type, title, message, is_read AS "isRead", action_url AS "actionUrl", created_at AS "createdAt"`,
    [req.params.id, req.params.orgId, (req as AuthenticatedRequest).user.id]
  );
  if (!rows[0]) {res.status(404).json({error:'Notificação não encontrada.'});return;}
  res.json(rows[0]);
}));

router.patch('/organizations/:id/notifications/read-all', notificationAccess('id'), asyncHandler(async (req, res) => {
  const result = await query(`UPDATE notifications SET is_read = true WHERE organization_id = $1 AND user_id = $2 AND is_read=false AND ${notificationIdentitySql('notifications.organization_id','$2')}`, [req.params.id,(req as AuthenticatedRequest).user.id]);
  res.json({ updated: result.rowCount || 0 });
}));

router.get('/visits', visitManagementAccess('query'), asyncHandler(async (req, res) => {
  const organizationId = String(req.query.organizationId || req.organizationId || '');
  const rows = await listRows(
    `SELECT id, title, description, company_id AS "companyId", organization_id AS "organizationId",
            project_id AS "projectId", client_name AS "clientName", client_contact AS "clientContact",
            address, scheduled_date AS "scheduledDate", duration, status, priority,
            assigned_to AS "assignedTo", created_by AS "createdBy", notes, checklist, attachments,
            location, reminder_sent AS "reminderSent", completed_at AS "completedAt",
            cancelled_at AS "cancelledAt", cancellation_reason AS "cancellationReason",
            created_at AS "createdAt", updated_at AS "updatedAt"
     FROM visits
     WHERE ($1::uuid IS NULL OR organization_id = $1::uuid)
     ORDER BY scheduled_date DESC`,
    [organizationId || null]
  );
  res.json(rows);
}));

router.post('/visits', visitManagementAccess('body'), asyncHandler(async (_req, res) => {
  res.status(503).json({success:false,code:'VISIT_CREATION_UNAVAILABLE',message:'Criação nesta central indisponível até validar empresa, projeto e responsável.'});
}));

// Only status is supported here; changes and their audit record commit together.
router.patch('/visits/:id', visitManagementAccess('visit'), asyncHandler(async (req, res) => {
  const parsed=z.object({status:z.enum(['scheduled','confirmed','in_progress','completed','cancelled'])}).strict().safeParse(getBody(req as AuthenticatedRequest));
  if (!parsed.success) {badRequest(res,'Informe somente um status de visita válido.');return;}
  const actor=(req as AuthenticatedRequest).user;
  const org=res.locals.visitOrganizationId as string;
  const result=await transaction(async db=>{
    const identity=(await db.query('SELECT role,is_active FROM users WHERE id=$1 FOR SHARE',[actor.id])).rows[0];
    if (!identity || !identity.is_active || identity.role==='client_director') throw Object.assign(new Error('Sem acesso à visita.'),{status:403,code:'VISIT_FORBIDDEN'});
    if (identity.role!=='admin_saas') {
      const membership=(await db.query("SELECT role FROM organization_memberships WHERE organization_id=$1 AND user_id=$2 FOR SHARE",[org,actor.id])).rows[0];
      if (!membership || !['admin','gestor'].includes(membership.role)) throw Object.assign(new Error('Sem acesso à visita.'),{status:403,code:'VISIT_FORBIDDEN'});
    }
    const existing=(await db.query('SELECT status,company_id FROM visits WHERE id=$1 AND organization_id=$2 FOR UPDATE',[req.params.id,org])).rows[0];
    if (!existing) throw Object.assign(new Error('Visita não encontrada.'),{status:404,code:'NOT_FOUND'});
    const rows=await db.query(`UPDATE visits SET status=$1, updated_at=CASE WHEN status<>$1 THEN NOW() ELSE updated_at END
      WHERE id=$2 AND organization_id=$3
      RETURNING id, title, description, company_id AS "companyId", organization_id AS "organizationId",
        project_id AS "projectId", client_name AS "clientName", client_contact AS "clientContact",
        address, scheduled_date AS "scheduledDate", duration, status, priority, assigned_to AS "assignedTo",
        created_by AS "createdBy", notes, checklist, attachments, location, reminder_sent AS "reminderSent",
        completed_at AS "completedAt", cancelled_at AS "cancelledAt", cancellation_reason AS "cancellationReason",
        created_at AS "createdAt", updated_at AS "updatedAt"`,[parsed.data.status,req.params.id,org]);
    if (existing.status!==parsed.data.status) {
      await db.query(`INSERT INTO audit_logs(user_id,company_id,organization_id,action,resource,resource_id,details,ip_address,user_agent,timestamp)
        VALUES($1,$2,$3,'visit.status_changed','visits',$4,$5::jsonb,$6,$7,NOW())`,
        [actor.id,existing.company_id,org,req.params.id,JSON.stringify({from:existing.status,to:parsed.data.status}),req.ip||null,req.get('user-agent')||null]);
    }
    return rows.rows[0];
  });
  res.json(result);
}));

router.delete('/visits/:id', visitManagementAccess('visit'), asyncHandler(async (req, res) => {
  const deleted=await deleteVisitSafely(String(req.params.id),res.locals.visitOrganizationId,(req as AuthenticatedRequest).user.id,{ipAddress:req.ip,userAgent:req.get('user-agent')});
  if (!deleted) {res.status(404).json({error:'Visita não encontrada.'});return;}
  res.json({ success: true });
}));

const portalAccessSelect = `
  SELECT
    cpa.id,
    cpa.organization_id AS "organizationId",
    cpa.user_id AS "userId",
    u.name AS "userName",
    u.email AS "userEmail",
    cpa.client_id AS "clientId",
    c.company AS "clientName",
    cpa.profile,
    cpa.project_scope AS "projectScope",
    cpa.project_ids AS "projectIds",
    cpa.is_active AS "isActive",
    cpa.metadata,
    cpa.created_by AS "createdBy",
    cpa.created_at AS "createdAt",
    cpa.updated_at AS "updatedAt"
  FROM client_portal_access_profiles cpa
  JOIN users u ON u.id = cpa.user_id
  LEFT JOIN clients c ON c.id = cpa.client_id
`;

const normalizePortalProjectIds = (value: unknown): string[] => {
  if (Array.isArray(value)) return value.map(String);
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      return [];
    }
  }
  return [];
};

const getPortalPermissions = (profile: string) => ({
  canComment: true,
  canConfirmAppointments: ['internal_admin', 'client_admin', 'client_manager'].includes(profile),
  canUploadDocuments: process.env.NODE_ENV !== 'production' && ['client_admin', 'client_manager', 'client_user'].includes(profile),
  canApproveDocuments: ['client_admin', 'client_manager'].includes(profile),
  canApprovePhase: ['client_admin', 'client_manager'].includes(profile),
  canCompleteChecklist: ['internal_admin', 'client_admin', 'client_manager', 'client_user'].includes(profile),
});

const getPortalAccessContext = async (req: AuthenticatedRequest, organizationId: string) => {
  const membership = await requireOrganizationAccess(req, organizationId);
  const user = getUser(req);
  if (!membership || !user?.id) {
    return { hasAccess: false, restricted: true, profile: 'client_user', clientIds: [] as string[], projectIds: [] as string[], grants: [] };
  }

  const isExternalClient = user.role === 'client_director' || membership.role === 'cliente';
  if (!isExternalClient) {
    return { hasAccess: true, restricted: false, profile: 'internal_admin', clientIds: [] as string[], projectIds: [] as string[], grants: [] };
  }

  const { rows } = await query(
    `${portalAccessSelect}
     WHERE cpa.organization_id = $1
       AND cpa.user_id = $2
       AND cpa.is_active = true`,
    [organizationId, user.id]
  );
  const priority = ['client_admin', 'client_manager', 'client_user'];
  const profile = rows
    .map((row) => String(row.profile || 'client_user'))
    .sort((a, b) => priority.indexOf(a) - priority.indexOf(b))[0] || 'client_user';

  return {
    hasAccess: rows.length > 0,
    restricted: true,
    profile,
    clientIds: rows.map((row) => row.clientId).filter(Boolean).map(String),
    projectIds: rows.flatMap((row) => normalizePortalProjectIds(row.projectIds)),
    grants: rows.map((row) => ({
      clientId: row.clientId ? String(row.clientId) : null,
      projectScope: String(row.projectScope),
      projectIds: normalizePortalProjectIds(row.projectIds),
      profile: String(row.profile),
    })),
  };
};

type PortalPermission = keyof ReturnType<typeof getPortalPermissions>;

// Internal portal is another representation of the same project. Recheck the
// current identity and assignment rather than treating a stale admin JWT as authority.
const portalProjectIdentityAllowed = async (req: AuthenticatedRequest, organizationId: string, projectId: string) => {
  const { rows } = await query(`SELECT u.role AS user_role,u.is_active,m.role AS membership_role,
    EXISTS(SELECT 1 FROM project_memberships pm WHERE pm.organization_id=$2 AND pm.project_id=$3 AND pm.user_id=u.id) AS assigned
    FROM users u LEFT JOIN organization_memberships m ON m.organization_id=$2 AND m.user_id=u.id WHERE u.id=$1`,[req.user.id,organizationId,projectId]);
  const user=rows[0];
  if (!user || user.is_active === false || user.user_role !== req.user.role) return false;
  if (user.user_role === 'client_director' || user.membership_role === 'cliente' || user.user_role === 'admin_saas') return true;
  return !['consultor','desenvolvimento'].includes(user.membership_role) || user.assigned;
};

const requirePortalProjectAccess = async (req: AuthenticatedRequest, res: Response, projectId: string, permission?: PortalPermission) => {
  const { rows } = await query(`SELECT p.id, p.organization_id, p.client_id, c.id AS portal_client_id FROM projects p LEFT JOIN clients c ON c.legacy_company_id = p.client_id AND c.organization_id = p.organization_id WHERE p.id = $1 LIMIT 1`, [projectId]);
  const project = rows[0];
  if (!project) {
    res.status(404).json({ error: 'Projeto nao encontrado' });
    return null;
  }
  if (!(await portalProjectIdentityAllowed(req,project.organization_id,projectId))) { forbidden(res, 'Sem acesso ao projeto no portal'); return null; }
  const context = await getPortalAccessContext(req, project.organization_id);
  const profile = !context.hasAccess ? null : context.restricted
    ? resolvePortalProjectProfile(context.grants, String(project.id), project.portal_client_id ? String(project.portal_client_id) : null)
    : 'internal_admin';
  if (!profile || (permission && !getPortalPermissions(profile)[permission])) {
    forbidden(res, 'Sem permissao para acessar este projeto no portal');
    return null;
  }
  return { project, profile };
};

const buildProjectWorkspaceSnapshot = async (req: AuthenticatedRequest, projectId: string) => {
  const { rows: projectRows } = await query(
    `SELECT id, organization_id, name, status, COALESCE(progress, 0) AS progress, system_name AS "systemName",
            forecast_date AS "forecastDate", client_id AS "clientId", template_id AS "templateId",
            methodology_id AS "methodologyId"
     FROM projects WHERE id = $1 LIMIT 1`,
    [projectId]
  );

  const project = projectRows[0];
  if (!project) {
    return { project: { id: projectId }, phases: [], checklist: [], trainings: [], comments: [], history: [], tasks: [] };
  }

  const [phases, checklist, trainings, comments, history, tasks] = await Promise.all([
    listRows(
      `SELECT id, organization_id AS "organizationId", project_id AS "projectId", methodology_phase_id AS "methodologyPhaseId",
              name, description, phase_order AS "phaseOrder", status, progress_percentual AS "progressPercentual",
              start_date AS "startDate", target_date AS "targetDate", completed_at AS "completedAt",
              client_approval_status AS "clientApprovalStatus", client_approval_verified AS "clientApprovalVerified", client_approved_by AS "clientApprovedBy",
              client_approved_at AS "clientApprovedAt", guide_steps AS "guideSteps", created_at AS "createdAt",
              updated_at AS "updatedAt"
       FROM project_phases WHERE project_id = $1 ORDER BY phase_order ASC`,
      [projectId]
    ),
    listRows(
      `SELECT id, organization_id AS "organizationId", project_id AS "projectId", project_phase_id AS "projectPhaseId",
              title, description, is_required AS "isRequired", is_completed AS "isCompleted",
              completed_at AS "completedAt", completed_by AS "completedBy", created_at AS "createdAt"
       FROM project_checklists WHERE project_id = $1 ORDER BY created_at ASC`,
      [projectId]
    ),
    listRows(
      `SELECT id, organization_id AS "organizationId", client_id AS "clientId", project_id AS "projectId",
              project_phase_id AS "projectPhaseId", consultant_id AS "consultantId", module_name AS "moduleName",
              training_date AS "trainingDate", duration_hours AS "durationHours", participants,
              material_url AS "materialUrl", recording_url AS "recordingUrl", status,
              created_at AS "createdAt", updated_at AS "updatedAt"
       FROM trainings WHERE project_id = $1 ORDER BY training_date ASC`,
      [projectId]
    ),
    listRows(
      `SELECT c.id, c.organization_id AS "organizationId", c.project_id AS "projectId", c.project_phase_id AS "projectPhaseId",
              c.author_id AS "authorId", u.name AS "authorName", c.content, c.created_at AS "createdAt", c.updated_at AS "updatedAt"
       FROM project_phase_comments c LEFT JOIN users u ON u.id = c.author_id WHERE c.project_id = $1 ORDER BY c.created_at DESC`,
      [projectId]
    ),
    listRows(
      `SELECT h.id, h.organization_id AS "organizationId", h.project_id AS "projectId", h.project_phase_id AS "projectPhaseId",
              h.user_id AS "userId", u.name AS "userName", h.action, h.description, h.metadata, h.created_at AS "createdAt"
       FROM project_phase_history h LEFT JOIN users u ON u.id = h.user_id WHERE h.project_id = $1 ORDER BY h.created_at DESC`,
      [projectId]
    ),
    listRows(
      `SELECT t.id, t.title, t.description, t.status, t.priority, t.due_date AS "dueDate", t.project_id AS "projectId",
              t.phase_id AS "phaseId", t.task_order AS "taskOrder", COALESCE(t.progress, 0) AS progress,
              t.estimated_hours AS "estimatedHours", t.actual_hours AS "actualHours", t.assignee_id AS "assigneeId", u.name AS "assigneeName"
       FROM tasks t LEFT JOIN users u ON u.id=t.assignee_id WHERE t.project_id = $1 ORDER BY t.task_order NULLS LAST, t.created_at ASC`,
      [projectId]
    ),
  ]);

  // History descriptions and arbitrary JSON can include links, names or digests.
  // Do not expose any of it without document-read permission; preserve event identity
  // and timestamp while avoiding a brittle list of sensitive JSON keys.
  const { rows: historyAccess } = await query(`SELECT u.role AS user_role,u.is_active,m.role AS membership_role FROM users u
    LEFT JOIN organization_memberships m ON m.user_id=u.id AND m.organization_id=$2 WHERE u.id=$1`, [req.user.id,project.organization_id]);
  const historyRole = historyAccess[0];
  const canReadDocumentHistory = Boolean(historyRole && historyRole.is_active !== false && historyRole.user_role !== 'client_director' && historyRole.membership_role !== 'cliente'
    && (historyRole.user_role === 'admin_saas' || ['admin','gestor','consultor'].includes(historyRole.membership_role)));
  const visibleHistory = canReadDocumentHistory ? history : history.map((entry: any) => ({
    ...entry, description: 'Detalhes restritos.', metadata: null,
  }));
  const { organization_id: _organizationId, ...publicProject } = project;
  return { project: publicProject, phases, checklist, trainings, comments, history: visibleHistory, tasks };
};

const requireProjectWorkspacePermission = async (
  req: AuthenticatedRequest,
  res: Response,
  projectId: string
) => {
  const { rows } = await query(`SELECT p.organization_id, u.role AS user_role, u.is_active,
    m.role AS membership_role, EXISTS(SELECT 1 FROM project_memberships pm WHERE pm.organization_id=p.organization_id AND pm.project_id=p.id AND pm.user_id=u.id) AS assigned
    FROM projects p JOIN users u ON u.id=$2
    LEFT JOIN organization_memberships m ON m.organization_id=p.organization_id AND m.user_id=u.id
    WHERE p.id=$1`, [projectId, req.user.id]);
  const access=rows[0];
  if (!access || access.is_active === false || access.user_role === 'client_director' || access.membership_role === 'cliente') {
    forbidden(res, 'Sem permissao para acessar projetos internos.'); return null;
  }
  const admin=access.user_role === 'admin_saas';
  if (!admin && (!['admin','gestor','consultor','desenvolvimento'].includes(access.membership_role) ||
    (['consultor','desenvolvimento'].includes(access.membership_role) && !access.assigned))) {
    forbidden(res, 'Sem permissao para acessar este projeto.'); return null;
  }
  const membership = { role: admin ? 'admin' : access.membership_role };
  return membership;
};

const requireProjectWorkspacePermissionByQuery = async (
  req: AuthenticatedRequest,
  res: Response,
  sql: string,
  id: string
) => {
  const { rows } = await query(sql, [id]);
  const projectId = rows[0]?.projectId;
  if (!projectId) {
    res.status(404).json({ error: 'Registro do workspace nao encontrado' });
    return null;
  }

  const membership = await requireProjectWorkspacePermission(req, res, projectId);
  return membership ? projectId : null;
};

const requirePhaseManagement = async (req: AuthenticatedRequest, res: Response, projectId: string) => {
  const membership = await requireProjectWorkspacePermission(req, res, projectId);
  if (!membership) return false;
  if (!['admin', 'gestor', 'consultor'].includes(String(membership.role))) {
    forbidden(res, 'Sem permissao para gerenciar fases');
    return false;
  }
  return true;
};

const buildClientPortalProjectSnapshot = async (req: AuthenticatedRequest, projectId: string) => {
  const { rows } = await query(
    `SELECT p.id, p.name, p.status, COALESCE(p.progress, 0) AS progress, p.forecast_date, p.client_id, p.organization_id, c.id AS portal_client_id
     FROM projects p LEFT JOIN clients c ON c.legacy_company_id = p.client_id AND c.organization_id = p.organization_id
     WHERE p.id = $1
     LIMIT 1`,
    [projectId]
  );

  const project = rows[0];
  if (!project) {
    return { projectId, phases: [], documents: [], comments: [] };
  }

  if (!(await portalProjectIdentityAllowed(req,project.organization_id,projectId))) return null;
  const portalContext = await getPortalAccessContext(req, project.organization_id);
  const projectProfile = portalContext.hasAccess
    ? portalContext.restricted
      ? resolvePortalProjectProfile(portalContext.grants, String(project.id), project.portal_client_id ? String(project.portal_client_id) : null)
      : 'internal_admin'
    : null;
  const canSeeProject = Boolean(projectProfile);
  if (!canSeeProject) {
    return null;
  }

  const internalDocumentScope = portalContext.restricted ? null : await getInternalDocumentScope(req,project.organization_id);
  const canViewDocuments = portalContext.restricted || Boolean(internalDocumentScope && await documentProjectAllowed(internalDocumentScope,project.organization_id,project.id));

  const [phases, documents, comments, checklist, trainings, appointments] = await Promise.all([
    listRows(
      `SELECT id, name, status, progress_percentual AS "progressPercentual", target_date AS "targetDate",
              completed_at AS "completedAt", client_approval_status AS "clientApprovalStatus", client_approval_verified AS "clientApprovalVerified",
              client_approved_by AS "clientApprovedBy", client_approved_at AS "clientApprovedAt"
       FROM project_phases WHERE project_id = $1 ORDER BY phase_order`,
      [project.id]
    ),
    canViewDocuments ? listRows(
      `SELECT id, title, category, file_name AS "fileName", file_url AS "fileUrl", is_client_visible AS "isClientVisible",
              approval_status AS "approvalStatus", client_approval_status AS "clientApprovalStatus", client_approval_verified AS "clientApprovalVerified",
              client_approved_by AS "clientApprovedBy", client_approved_at AS "clientApprovedAt",
              version_number AS "versionNumber", content_sha256 AS "contentSha256", created_at AS "createdAt"
       FROM documents WHERE project_id = $1 AND is_client_visible = true ORDER BY created_at DESC`,
      [project.id]
    ) : Promise.resolve([]),
    listRows(
      `SELECT c.id, c.organization_id AS "organizationId", c.project_id AS "projectId", c.author_id AS "authorId",
              u.name AS "authorName", c.author_role AS "authorRole", c.content, c.created_at AS "createdAt"
       FROM client_portal_comments c
       LEFT JOIN users u ON u.id = c.author_id
       WHERE c.project_id = $1
       ORDER BY c.created_at DESC`,
      [project.id]
    ),
    listRows(
      `SELECT id, title, is_required AS "isRequired", is_completed AS "isCompleted", completed_at AS "completedAt", created_at AS "createdAt"
       FROM project_checklists WHERE project_id = $1 ORDER BY created_at`,
      [project.id]
    ),
    listRows('SELECT * FROM trainings WHERE project_id = $1 ORDER BY training_date', [project.id]),
    listRows('SELECT * FROM appointments WHERE project_id = $1 ORDER BY appointment_date, appointment_time', [project.id]),
  ]);

  return {
    projectId: project.id,
    projectName: project.name,
    status: project.status,
    progressPercentual: project.progress,
    forecastDate: project.forecast_date,
    portalProfile: projectProfile,
    phases,
    appointments,
    trainings,
    pendingTasks: [],
    documents,
    checklist,
    comments,
    permissions: getPortalPermissions(projectProfile!),
  };
};

// Minimal read-only client overview. All identity, membership and grants are checked
// in the same SQL statement as the data; no internal ticket metadata is returned.
router.get('/organizations/:id/portal/overview', asyncHandler(async (req, res) => {
  const actor = (req as AuthenticatedRequest).user;
  const org = String(req.params.id);
  if (!z.string().uuid().safeParse(org).success || org !== actor.organizationId) { forbidden(res, 'Sem acesso ao portal desta organização.'); return; }
  const { rows } = await query(`
    WITH actor AS (
      SELECT u.id FROM users u
      JOIN organization_memberships m ON m.user_id=u.id AND m.organization_id=$1 AND m.role='cliente'
      WHERE u.id=$2 AND u.is_active=true AND u.role='client_director' AND u.role=$3
        AND EXISTS (SELECT 1 FROM client_portal_access_profiles g WHERE g.organization_id=$1 AND g.user_id=u.id AND g.is_active=true)
    ), allowed_projects AS (
      SELECT p.id, p.name, p.status, COALESCE(p.progress,0) AS progress, p.forecast_date
      FROM projects p JOIN actor a ON true
      WHERE p.organization_id=$1 AND EXISTS (
        SELECT 1 FROM client_portal_access_profiles g
        WHERE g.organization_id=p.organization_id AND g.user_id=a.id AND g.is_active=true AND (
          (g.project_scope='client' AND g.client_id IS NOT NULL AND EXISTS (
            SELECT 1 FROM clients c WHERE c.id=g.client_id AND c.organization_id=p.organization_id AND c.legacy_company_id=p.client_id
            AND (SELECT count(*) FROM clients cx WHERE cx.organization_id=p.organization_id AND cx.legacy_company_id=p.client_id)=1
          )) OR
          (g.project_scope='assigned_projects' AND jsonb_typeof(g.project_ids)='array' AND g.project_ids ? p.id::text AND
            (g.client_id IS NULL OR EXISTS (
              SELECT 1 FROM clients c WHERE c.id=g.client_id AND c.organization_id=p.organization_id AND c.legacy_company_id=p.client_id
              AND (SELECT count(*) FROM clients cx WHERE cx.organization_id=p.organization_id AND cx.legacy_company_id=p.client_id)=1
            )))
        )
      ) ORDER BY p.updated_at DESC NULLS LAST, p.id DESC LIMIT 101
    ), allowed_tickets AS (
      SELECT t.id,t.title,t.status,t.priority,t.updated_at
      FROM support_tickets t JOIN actor a ON true
      WHERE t.organization_id=$1 AND EXISTS (
        SELECT 1 FROM client_portal_access_profiles g
        WHERE g.organization_id=t.organization_id AND g.user_id=a.id AND g.is_active=true AND (
          (g.project_scope='client' AND g.client_id=t.client_id AND EXISTS
            (SELECT 1 FROM clients c WHERE c.id=g.client_id AND c.organization_id=t.organization_id)) OR
          (g.project_scope='assigned_projects' AND t.project_id IS NOT NULL AND jsonb_typeof(g.project_ids)='array' AND g.project_ids ? t.project_id::text AND EXISTS (
            SELECT 1 FROM projects p WHERE p.id=t.project_id AND p.organization_id=t.organization_id AND
              (g.client_id IS NULL OR (g.client_id=t.client_id AND EXISTS (
                SELECT 1 FROM clients c WHERE c.id=g.client_id AND c.organization_id=p.organization_id AND c.legacy_company_id=p.client_id
                AND (SELECT count(*) FROM clients cx WHERE cx.organization_id=p.organization_id AND cx.legacy_company_id=p.client_id)=1
              )))
          ))
        )
      ) ORDER BY t.updated_at DESC NULLS LAST,t.id DESC LIMIT 101
    )
    SELECT EXISTS(SELECT 1 FROM actor) AS allowed,
      COALESCE((SELECT json_agg(json_build_object('id',p.id,'name',p.name,'status',p.status,'progress',p.progress,'forecastDate',p.forecast_date)) FROM allowed_projects p), '[]'::json) AS projects,
      COALESCE((SELECT json_agg(json_build_object('id',t.id,'title',t.title,'status',t.status,'priority',t.priority,'updatedAt',t.updated_at)) FROM allowed_tickets t), '[]'::json) AS tickets`,
    [org, actor.id, actor.role]);
  const data=rows[0];
  if (!data.allowed) { forbidden(res, 'Sem acesso atual ao portal do cliente.'); return; }
  res.json({ projects: data.projects.slice(0,100), tickets: data.tickets.slice(0,100), projectsTruncated: data.projects.length>100, ticketsTruncated: data.tickets.length>100 });
}));

router.get('/portal/projects/:id', asyncHandler(async (req, res) => {
  const snapshot = await buildClientPortalProjectSnapshot(req as AuthenticatedRequest, String(req.params.id));
  if (!snapshot) { forbidden(res, 'Sem acesso ao projeto no portal'); return; }
  res.json(snapshot);
}));

router.get('/portal/tickets/:id', asyncHandler(async (req, res) => {
  const { rows: ticketRows } = await query(`${supportTicketSelect} WHERE t.id = $1 LIMIT 1`, [req.params.id]);
  const ticket = ticketRows[0];
  if (!ticket) {
    res.status(404).json({ error: 'Chamado nao encontrado' });
    return;
  }

  const portalContext = await getPortalAccessContext(req as AuthenticatedRequest, ticket.organizationId);
  const userId = getUser(req as AuthenticatedRequest)?.id || null;
  const canSeeTicket = portalContext.hasAccess && (
    !portalContext.restricted ||
    portalContext.clientIds.includes(String(ticket.clientId || '')) ||
    ticket.requesterId === userId
  );
  if (!canSeeTicket) {
    forbidden(res, 'Sem acesso ao chamado no portal');
    return;
  }

  const interactions = await listRows(
    `SELECT
       i.id,
       i.organization_id AS "organizationId",
       i.ticket_id AS "ticketId",
       i.author_id AS "authorId",
       u.name AS "authorName",
       i.interaction_type AS "interactionType",
       i.content,
       i.is_internal AS "isInternal",
       i.metadata,
       i.created_at AS "createdAt"
     FROM ticket_interactions i
     LEFT JOIN users u ON u.id = i.author_id
     WHERE i.ticket_id = $1
       AND i.is_internal = false
     ORDER BY i.created_at ASC`,
    [ticket.id]
  );

  res.json({ ticket, interactions, portalProfile: portalContext.profile });
}));

router.get('/organizations/:id/portal/access-profiles', asyncHandler(async (req, res) => {
  const organizationId = String(req.params.id);
  const membership = await requireOrganizationAccess(req as AuthenticatedRequest, organizationId);
  if (!membership || !['admin', 'gestor'].includes(String(membership.role))) {
    forbidden(res, 'Sem permissao para gerenciar acessos do portal');
    return;
  }

  const rows = await listRows(
    `${portalAccessSelect}
     WHERE cpa.organization_id = $1
     ORDER BY c.company ASC NULLS LAST, u.name ASC`,
    [organizationId]
  );
  res.json(rows.map((row) => ({ ...row, projectIds: normalizePortalProjectIds(row.projectIds) })));
}));

router.post('/portal/access-profiles', asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  const organizationId = body.organizationId || req.organizationId;
  if (!organizationId || !body.userId) {
    badRequest(res, 'organizationId e userId sao obrigatorios');
    return;
  }
  const membership = await requireOrganizationAccess(req as AuthenticatedRequest, organizationId);
  if (!membership || !['admin', 'gestor'].includes(String(membership.role))) {
    forbidden(res, 'Sem permissao para gerenciar acessos do portal');
    return;
  }

  const { rows } = await query(
    `INSERT INTO client_portal_access_profiles (
       id, organization_id, user_id, client_id, profile, project_scope, project_ids,
       is_active, metadata, created_by
     )
     VALUES ($1, $2, $3, $4, COALESCE($5, 'client_user'), COALESCE($6, 'client'),
             COALESCE($7::jsonb, '[]'::jsonb), COALESCE($8, true),
             COALESCE($9::jsonb, '{}'::jsonb), $10)
     ON CONFLICT (organization_id, user_id, client_id) DO UPDATE
     SET profile = EXCLUDED.profile,
         project_scope = EXCLUDED.project_scope,
         project_ids = EXCLUDED.project_ids,
         is_active = EXCLUDED.is_active,
         updated_at = NOW()
     RETURNING id`,
    [
      randomUUID(),
      organizationId,
      body.userId,
      body.clientId || null,
      body.profile || null,
      body.projectScope || null,
      JSON.stringify(body.projectIds || []),
      body.isActive ?? true,
      JSON.stringify(body.metadata || {}),
      getUser(req as AuthenticatedRequest)?.id || null,
    ]
  );
  const created = await query(`${portalAccessSelect} WHERE cpa.id = $1 LIMIT 1`, [rows[0].id]);
  await auditPlatformEvent(req as AuthenticatedRequest, {
    organizationId,
    action: 'client_portal_access.upsert',
    resource: 'client_portal_access_profiles',
    resourceId: rows[0].id,
    newValue: created.rows[0],
    details: { userId: body.userId, clientId: body.clientId, profile: body.profile },
    severity: 'warning',
  });
  res.status(201).json({ ...created.rows[0], projectIds: normalizePortalProjectIds(created.rows[0].projectIds) });
}));

router.post('/portal/projects/:id/comments', asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  const access = await requirePortalProjectAccess(req as AuthenticatedRequest, res, String(req.params.id), 'canComment');
  if (!access) return;
  const organizationId = access.project.organization_id;
  const content = typeof body.content === 'string' ? body.content.trim() : '';
  if (!content || content.length > 10000) { badRequest(res, 'Comentario deve ter entre 1 e 10000 caracteres.'); return; }

  const rows = await listRows(
    `INSERT INTO client_portal_comments (id, organization_id, project_id, author_id, author_role, content)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id, organization_id AS "organizationId", project_id AS "projectId", author_id AS "authorId",
               author_role AS "authorRole", content, created_at AS "createdAt"`,
    [randomUUID(), organizationId, req.params.id, getUser(req as AuthenticatedRequest)?.id || null, access.profile === 'internal_admin' ? 'admin' : 'cliente', content]
  );

  res.status(201).json(await buildClientPortalProjectSnapshot(req as AuthenticatedRequest, String(req.params.id)));
}));

router.post('/portal/projects/:id/documents/upload', asyncHandler(async (req, res, next) => {
  assertStorageEnabled();
  if (!(await requirePortalProjectAccess(req as AuthenticatedRequest, res, String(req.params.id), 'canUploadDocuments'))) return;
  next();
}), privateDocumentUpload, asyncHandler(async (req, res) => {
  const access = await requirePortalProjectAccess(req as AuthenticatedRequest, res, String(req.params.id), 'canUploadDocuments');
  if (!access) return;
  const body = getBody(req as AuthenticatedRequest);
  if (body.projectPhaseId) {
    const phase = await query('SELECT id FROM project_phases WHERE id=$1 AND project_id=$2', [body.projectPhaseId, req.params.id]);
    if (!phase.rows[0]) { badRequest(res, 'Fase nao pertence ao projeto.'); return; }
  }
  await storeUploadedDocument(req as AuthenticatedRequest, access.project.organization_id, {
    projectId: String(req.params.id), clientId: access.project.portal_client_id || null, projectPhaseId: body.projectPhaseId || null,
    title: String(body.title || '').trim().slice(0, 200), category: String(body.category || 'portal').trim().slice(0, 100), isClientVisible: true,
  });
  res.status(201).json(await buildClientPortalProjectSnapshot(req as AuthenticatedRequest, String(req.params.id)));
}));

router.patch('/portal/projects/:projectId/phases/:phaseId/approve', asyncHandler(async (req, res) => {
  const access = await requirePortalProjectAccess(req as AuthenticatedRequest, res, String(req.params.projectId), 'canApprovePhase');
  if (!access) return;
  await transaction((db) => approvePhase(db, String(req.params.projectId), String(req.params.phaseId), getUser(req as AuthenticatedRequest)?.id || null));
  const snapshot = await buildClientPortalProjectSnapshot(req as AuthenticatedRequest, String(req.params.projectId));
  res.json(snapshot);
}));

router.get('/documents/:id/download', asyncHandler(async (req, res) => {
  const { rows } = await query('SELECT organization_id,project_id,is_client_visible,storage_key,content_sha256,file_name FROM documents WHERE id=$1', [req.params.id]);
  const doc = rows[0];
  if (!doc || !doc.storage_key) { res.status(404).json({ message: 'Arquivo local nao encontrado.' }); return; }
  const identity = await query('SELECT role,is_active FROM users WHERE id=$1',[(req as AuthenticatedRequest).user.id]);
  if (!identity.rows[0] || identity.rows[0].is_active === false || identity.rows[0].role !== (req as AuthenticatedRequest).user.role) { forbidden(res, 'Sessao desatualizada ou usuario inativo.'); return; }
  const context = await getPortalAccessContext(req as AuthenticatedRequest, doc.organization_id);
  if (!context.hasAccess) { forbidden(res, 'Sem acesso ao documento.'); return; }
  if (context.restricted) {
    if (!doc.is_client_visible || !doc.project_id) { forbidden(res, 'Sem acesso ao documento.'); return; }
    if (!(await requirePortalProjectAccess(req as AuthenticatedRequest, res, String(doc.project_id)))) return;
  } else {
    const membership=await requireInternalDocumentAccess(req as AuthenticatedRequest,res,doc.organization_id);
    if (!membership || !(await requireDocumentProjectAccess(res,membership,doc.organization_id,doc.project_id))) return;
  }
  let bytes: Buffer;
  try { bytes = await readVerifiedDocument(doc.storage_key, doc.content_sha256); }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') { res.status(404).json({ message: 'Arquivo indisponivel no armazenamento local.' }); return; }
    throw error;
  }
  res.setHeader('Content-Type', 'application/octet-stream');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store');
  res.attachment(doc.file_name.replace(/[\r\n]/g, '_'));
  res.setHeader('Content-Type', 'application/octet-stream');
  res.send(bytes);
}));

router.patch('/portal/documents/:id/approve', asyncHandler(async (req, res) => {
  const { rows: documentRows } = await query(
    `SELECT d.organization_id, d.project_id
     FROM documents d
     WHERE d.id = $1 AND d.is_client_visible = true
     LIMIT 1`,
    [req.params.id]
  );
  if (!documentRows[0]?.project_id) { res.status(404).json({ error: 'Recurso nao encontrado' }); return; }
  const access = await requirePortalProjectAccess(req as AuthenticatedRequest, res, String(documentRows[0].project_id), 'canApproveDocuments');
  if (!access) return;
  await transaction(db => acceptDocument(db, String(req.params.id), String(documentRows[0].project_id), String(documentRows[0].organization_id), (req as AuthenticatedRequest).user.id));
  const snapshot = await buildClientPortalProjectSnapshot(req as AuthenticatedRequest, documentRows[0]?.project_id);
  res.json(snapshot);
}));

router.patch('/portal/checklists/:id/complete', asyncHandler(async (req, res) => {
  const { rows: checklistRows } = await query(
    `SELECT p.organization_id
            , p.id AS project_id
     FROM project_checklists pc
     JOIN projects p ON p.id = pc.project_id
     WHERE pc.id = $1
     LIMIT 1`,
    [req.params.id]
  );
  if (!checklistRows[0]?.project_id) { res.status(404).json({ error: 'Recurso nao encontrado' }); return; }
  const access = await requirePortalProjectAccess(req as AuthenticatedRequest, res, String(checklistRows[0].project_id), 'canCompleteChecklist');
  if (!access) return;
  const { rows } = await query(
    `UPDATE project_checklists
     SET is_completed = true,
         completed_at = NOW(),
         completed_by = COALESCE($1, completed_by)
     WHERE id = $2
     RETURNING id, is_completed AS "isCompleted", completed_at AS "completedAt"`,
    [getUser(req as AuthenticatedRequest)?.id || null, req.params.id]
  );
  const snapshot = await buildClientPortalProjectSnapshot(req as AuthenticatedRequest, checklistRows[0]?.project_id);
  res.json(snapshot || rows[0] || { checklistItemId: req.params.id, isCompleted: true });
}));

router.patch('/portal/appointments/:id/confirm', asyncHandler(async (req, res) => {
  const { rows: appointmentRows } = await query(
    `SELECT p.organization_id
            , p.id AS project_id
     FROM appointments a
     JOIN projects p ON p.id = a.project_id
     WHERE a.id = $1
     LIMIT 1`,
    [req.params.id]
  );
  if (!appointmentRows[0]?.project_id) { res.status(404).json({ error: 'Recurso nao encontrado' }); return; }
  const access = await requirePortalProjectAccess(req as AuthenticatedRequest, res, String(appointmentRows[0].project_id), 'canConfirmAppointments');
  if (!access) return;
  const { rows } = await query(
    `UPDATE appointments SET status = 'confirmed', updated_at = NOW() WHERE id = $1
     RETURNING id, status, updated_at AS "updatedAt"`,
    [req.params.id]
  );
  const snapshot = await buildClientPortalProjectSnapshot(req as AuthenticatedRequest, appointmentRows[0]?.project_id);
  res.json(snapshot || rows[0] || { appointmentId: req.params.id, status: 'confirmed' });
}));

// Internal survey draft, initially restricted to active managers in the token organization.
// This feature requires migration 053; no exposure through the client portal.
const surveyDraftSchema = z.object({
  expectedRevision:z.number().int().min(0).max(2147483646),
  selected:z.array(z.enum(['estoque','fiscal','producao','integracoes'])).max(4).refine(v=>new Set(v).size===v.length),
  answers:z.object({vendas:z.string().max(2000).optional(),precos:z.string().max(2000).optional(),receber:z.string().max(2000).optional(),pagar:z.string().max(2000).optional(),movimento:z.string().max(2000).optional(),documentos:z.string().max(2000).optional(),producao:z.string().max(2000).optional(),integracoes:z.string().max(2000).optional()}).strict(),
}).strict();
const surveyAccessError = () => Object.assign(new Error('Sem acesso ao levantamento deste projeto.'),{status:403,code:'FORBIDDEN'});
const surveyStorageError = (error:unknown) => {
  if ((error as {code?:string})?.code==='42P01') throw Object.assign(new Error('Levantamento persistente ainda não está disponível.'),{status:503,code:'SURVEY_UNAVAILABLE'});
  throw error;
};
router.get('/projects/:id/process-survey', asyncHandler(async (req,res)=>{
  const actor=(req as AuthenticatedRequest).user, project=String(req.params.id);
  if (!z.string().uuid().safeParse(project).success || !z.string().uuid().safeParse(actor.organizationId).success) {badRequest(res,'Projeto inválido.');return;}
  try {
    const {rows}=await query(`SELECT s.revision,s.schema_version AS "schemaVersion",s.selected_modules AS selected,s.answers,s.updated_at AS "updatedAt"
      FROM projects p JOIN users u ON u.id=$2 AND u.is_active=true AND u.role=$3
      LEFT JOIN organization_memberships m ON m.organization_id=p.organization_id AND m.user_id=u.id
      LEFT JOIN project_process_surveys s ON s.project_id=p.id AND s.organization_id=p.organization_id
      WHERE p.id=$1 AND p.organization_id=$4 AND (u.role='admin_saas' OR (u.role='project_manager' AND m.role IN ('admin','gestor')))`,[project,actor.id,actor.role,actor.organizationId]);
    if (!rows[0]) {forbidden(res,'Sem acesso ao levantamento deste projeto.');return;}
    const draft=rows[0];res.json(draft.revision===null?{revision:0,schemaVersion:1,selected:[],answers:{},updatedAt:null}:draft);
  } catch(error) {surveyStorageError(error);}
}));
router.put('/projects/:id/process-survey', asyncHandler(async (req,res)=>{
  const actor=(req as AuthenticatedRequest).user, project=String(req.params.id), body=surveyDraftSchema.safeParse(req.body);
  if (!z.string().uuid().safeParse(project).success || !z.string().uuid().safeParse(actor.organizationId).success || !body.success) {badRequest(res,'Rascunho inválido.');return;}
  try {
    const saved=await transaction(async db=>{
      const user=(await db.query('SELECT role,is_active FROM users WHERE id=$1 FOR SHARE',[actor.id])).rows[0];
      if (!user || user.is_active!==true || user.role!==actor.role || !['admin_saas','project_manager'].includes(user.role)) throw surveyAccessError();
      if (user.role!=='admin_saas') {
        const member=(await db.query('SELECT role FROM organization_memberships WHERE organization_id=$1 AND user_id=$2 FOR SHARE',[actor.organizationId,actor.id])).rows[0];
        if (!member || !['admin','gestor'].includes(member.role)) throw surveyAccessError();
      }
      const p=(await db.query('SELECT id FROM projects WHERE id=$1 AND organization_id=$2 FOR UPDATE',[project,actor.organizationId])).rows[0];
      if (!p) throw surveyAccessError();
      const current=(await db.query('SELECT revision FROM project_process_surveys WHERE project_id=$1 AND organization_id=$2 FOR UPDATE',[project,actor.organizationId])).rows[0];
      if ((current?.revision || 0)!==body.data.expectedRevision) throw Object.assign(new Error('O levantamento foi alterado. Recarregue antes de salvar.'),{status:409,code:'SURVEY_CONFLICT'});
      const revision=body.data.expectedRevision+1;
      const {rows}=await db.query(`INSERT INTO project_process_surveys(project_id,organization_id,schema_version,revision,selected_modules,answers,updated_by,updated_at)
        VALUES($1,$2,1,$3,$4::jsonb,$5::jsonb,$6,now())
        ON CONFLICT(project_id) DO UPDATE SET revision=EXCLUDED.revision,selected_modules=EXCLUDED.selected_modules,answers=EXCLUDED.answers,updated_by=EXCLUDED.updated_by,updated_at=now()
        RETURNING revision,schema_version AS "schemaVersion",selected_modules AS selected,answers,updated_at AS "updatedAt"`,[project,actor.organizationId,revision,JSON.stringify(body.data.selected),JSON.stringify(body.data.answers),actor.id]);
      await db.query(`INSERT INTO project_phase_history(id,organization_id,project_id,user_id,action,description,metadata)
        VALUES($1,$2,$3,$4,'process_survey_saved','Rascunho de levantamento atualizado.',$5::jsonb)`,[randomUUID(),actor.organizationId,project,actor.id,JSON.stringify({revision})]);
      return rows[0];
    });
    res.json(saved);
  } catch(error) {surveyStorageError(error);}
}));

router.get('/projects/:id/workspace', asyncHandler(async (req, res) => {
  const membership = await requireProjectWorkspacePermission(req as AuthenticatedRequest, res, String(req.params.id));
  if (!membership) return;
  res.json(await buildProjectWorkspaceSnapshot(req as AuthenticatedRequest, String(req.params.id)));
}));

router.get('/projects/:id/task-assignees', asyncHandler(async (req,res) => {
  if (!(await requireProjectWorkspacePermission(req as AuthenticatedRequest,res,String(req.params.id)))) return;
  const {rows}=await query(`SELECT u.id,u.name FROM projects p
    JOIN organization_memberships m ON m.organization_id=p.organization_id
    JOIN users u ON u.id=m.user_id
    WHERE p.id=$1 AND u.is_active IS NOT FALSE AND u.role <> 'client_director'
    AND (m.role IN ('admin','gestor') OR (m.role IN ('consultor','desenvolvimento') AND EXISTS
      (SELECT 1 FROM project_memberships pm WHERE pm.organization_id=p.organization_id AND pm.project_id=p.id AND pm.user_id=u.id)))
    ORDER BY u.name,u.id`,[req.params.id]);
  res.json(rows);
}));

const parseTaskAssignee = (body: any) => {
  const present=Object.prototype.hasOwnProperty.call(body,'assigneeId') || Object.prototype.hasOwnProperty.call(body,'assignedTo');
  if (!present) return {present:false,value:null as string|null};
  if (body.assigneeId !== undefined && body.assignedTo !== undefined && body.assigneeId !== body.assignedTo) throw Object.assign(new Error('Responsaveis informados sao divergentes.'),{status:400,code:'TASK_ASSIGNEE_INVALID'});
  const value=body.assigneeId !== undefined ? body.assigneeId : body.assignedTo;
  if (value !== null && !z.string().uuid().safeParse(value).success) throw Object.assign(new Error('Responsavel invalido.'),{status:400,code:'TASK_ASSIGNEE_INVALID'});
  return {present:true,value:value as string|null};
};

router.post('/projects/:id/tasks', asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  if (!(await requirePhaseManagement(req as AuthenticatedRequest, res, String(req.params.id)))) return;
  if (typeof body.title !== 'string' || !body.title.trim()) {badRequest(res,'Projeto e titulo da tarefa sao obrigatorios'); return;}
  const assignee=parseTaskAssignee(body);
  await transaction(async db=>{
    const {rows}=await db.query('SELECT organization_id,client_id FROM projects WHERE id=$1 FOR UPDATE',[req.params.id]);
    const project=rows[0]; if(!project) throw new PhaseConflict('Projeto nao encontrado.');
    await assertTaskAssignee(db,project.organization_id,String(req.params.id),assignee.value);
    const order=await db.query(`SELECT COALESCE(MAX(task_order),-1)+1 AS next_order FROM tasks
      WHERE project_id=$1 AND COALESCE(phase_id,'')=COALESCE($2,'')`,[req.params.id,body.phaseId || null]);
    const taskId=randomUUID();
    await db.query(`INSERT INTO tasks(id,organization_id,client_id,title,description,status,priority,assignee_id,reporter_id,due_date,project_id,phase_id,task_order,estimated_hours,actual_hours,progress,tags,attachments)
      VALUES($1,$2,$3,$4,COALESCE($5,''),COALESCE($6,'pending'),COALESCE($7,'medium'),$8,$9,COALESCE($10::date,CURRENT_DATE+INTERVAL '7 days'),$11,$12,$13,COALESCE($14,0),0,COALESCE($15,0),'[]'::jsonb,'[]'::jsonb)`,
      [taskId,project.organization_id,project.client_id,body.title.trim(),body.description || null,body.status || null,body.priority || null,assignee.value,req.user.id,body.dueDate || null,req.params.id,body.phaseId || null,Number(order.rows[0].next_order),body.estimatedHours ?? null,body.progress ?? null]);
    await db.query(`INSERT INTO project_phase_history(id,organization_id,project_id,project_phase_id,user_id,action,description,metadata)
      VALUES($1,$2,$3,$4,$5,'task_created','Tarefa criada.',$6::jsonb)`,[randomUUID(),project.organization_id,req.params.id,body.phaseId || null,req.user.id,JSON.stringify({taskId,assigneeId:assignee.value})]);
  });
  res.status(201).json(await buildProjectWorkspaceSnapshot(req as AuthenticatedRequest,String(req.params.id)));
}));

router.post('/projects/:id/checklist-items', asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  const membership = await requireProjectWorkspacePermission(req as AuthenticatedRequest, res, String(req.params.id));
  if (!membership) return;
  if (!(await requirePhaseManagement(req as AuthenticatedRequest, res, String(req.params.id)))) return;
  const { rows: projectRows } = await query('SELECT organization_id FROM projects WHERE id = $1 LIMIT 1', [req.params.id]);
  const rows = await listRows(
    `INSERT INTO project_checklists (id, organization_id, project_id, project_phase_id, title, description, is_required)
     VALUES ($1, $2, $3, $4, $5, $6, COALESCE($7, true))
     RETURNING id, organization_id AS "organizationId", project_id AS "projectId", project_phase_id AS "projectPhaseId",
               title, description, is_required AS "isRequired", is_completed AS "isCompleted", created_at AS "createdAt"`,
    [randomUUID(), projectRows[0]?.organization_id || req.organizationId, req.params.id, body.projectPhaseId || null, body.title || 'Checklist', body.description || null, body.isRequired !== false]
  );
  await query(
    `INSERT INTO project_phase_history (id, organization_id, project_id, project_phase_id, user_id, action, description, metadata)
     VALUES ($1, $2, $3, $4, $5, 'checklist.created', $6, '{}'::jsonb)`,
    [
      randomUUID(),
      projectRows[0]?.organization_id || req.organizationId,
      req.params.id,
      body.projectPhaseId || null,
      getUser(req as AuthenticatedRequest)?.id || null,
      rows[0]?.title || 'Checklist criado',
    ]
  ).catch(() => undefined);
  res.status(201).json(await buildProjectWorkspaceSnapshot(req as AuthenticatedRequest, String(req.params.id)));
}));

router.post('/projects/:id/trainings', asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  const membership = await requireProjectWorkspacePermission(req as AuthenticatedRequest, res, String(req.params.id));
  if (!membership) return;
  if (!(await requirePhaseManagement(req as AuthenticatedRequest, res, String(req.params.id)))) return;
  if (!z.iso.date().safeParse(body.trainingDate).success) { badRequest(res, 'Informe uma data válida para o treinamento (AAAA-MM-DD).'); return; }
  const { rows: projectRows } = await query(`SELECT p.organization_id, c.id AS portal_client_id FROM projects p
    LEFT JOIN clients c ON c.legacy_company_id = p.client_id AND c.organization_id = p.organization_id
    WHERE p.id = $1 LIMIT 1`, [req.params.id]);
  const rows = await listRows(
    `INSERT INTO trainings (id, organization_id, client_id, project_id, project_phase_id, consultant_id, module_name, training_date, duration_hours, participants, material_url, recording_url, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, COALESCE($9, 1), COALESCE($10::jsonb, '[]'::jsonb), $11, $12, COALESCE($13, 'scheduled'))
     RETURNING id, organization_id AS "organizationId", client_id AS "clientId", project_id AS "projectId",
               project_phase_id AS "projectPhaseId", consultant_id AS "consultantId", module_name AS "moduleName", training_date AS "trainingDate",
               duration_hours AS "durationHours", participants, material_url AS "materialUrl",
               recording_url AS "recordingUrl", status, created_at AS "createdAt", updated_at AS "updatedAt"`,
    [
      randomUUID(),
      projectRows[0]?.organization_id || req.organizationId,
      projectRows[0]?.portal_client_id || null,
      req.params.id,
      body.projectPhaseId || null,
      body.consultantId || null,
      body.moduleName || 'Treinamento',
      body.trainingDate,
      body.durationHours || 1,
      JSON.stringify(body.participants || []),
      body.materialUrl || null,
      body.recordingUrl || null,
      body.status || null,
    ]
  );
  res.status(201).json(await buildProjectWorkspaceSnapshot(req as AuthenticatedRequest, String(req.params.id)));
}));

router.post('/projects/:id/phases', asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  const membership = await requireProjectWorkspacePermission(req as AuthenticatedRequest, res, String(req.params.id));
  if (!membership) return;
  if (!(await requirePhaseManagement(req as AuthenticatedRequest, res, String(req.params.id)))) return;
  if (body.status && body.status !== 'pending') { badRequest(res, 'Novas fases devem iniciar pendentes'); return; }
  await transaction(async (db) => {
    const project = await db.query('SELECT organization_id FROM projects WHERE id = $1 FOR UPDATE', [req.params.id]);
    if (!project.rows[0]) throw new PhaseConflict('Projeto nao encontrado.');
    const order = await db.query('SELECT COALESCE(MAX(phase_order), -1) + 1 AS next_order FROM project_phases WHERE project_id = $1', [req.params.id]);
    await db.query(`INSERT INTO project_phases (id, organization_id, project_id, name, description, phase_order, status, progress_percentual, target_date, guide_steps)
      VALUES ($1, $2, $3, $4, $5, $6, 'pending', 0, $7::date, $8::jsonb)`,
      [randomUUID(), project.rows[0].organization_id, req.params.id, body.name || 'Fase', body.description || null,
       Number(order.rows[0].next_order), body.targetDate || null, JSON.stringify(body.guideSteps || [])]);
  });
  res.status(201).json(await buildProjectWorkspaceSnapshot(req as AuthenticatedRequest, String(req.params.id)));
}));

router.post('/projects/:id/comments', asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  const membership = await requireProjectWorkspacePermission(req as AuthenticatedRequest, res, String(req.params.id));
  if (!membership) return;
  if (!(await requirePhaseManagement(req as AuthenticatedRequest, res, String(req.params.id)))) return;
  const content = typeof body.content === 'string' ? body.content.trim() : '';
  if (!content || content.length > 10000) { badRequest(res, 'Comentario deve ter entre 1 e 10000 caracteres.'); return; }
  if (body.projectPhaseId) {
    const phase = await query('SELECT id FROM project_phases WHERE id = $1 AND project_id = $2', [body.projectPhaseId, req.params.id]);
    if (!phase.rows[0]) { badRequest(res, 'Fase nao pertence ao projeto.'); return; }
  }
  const { rows: projectRows } = await query('SELECT organization_id FROM projects WHERE id = $1 LIMIT 1', [req.params.id]);
  const rows = await listRows(
    `INSERT INTO project_phase_comments (id, organization_id, project_id, project_phase_id, author_id, content)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id, organization_id AS "organizationId", project_id AS "projectId", project_phase_id AS "projectPhaseId",
               author_id AS "authorId", content, created_at AS "createdAt", updated_at AS "updatedAt"`,
    [randomUUID(), projectRows[0]?.organization_id || req.organizationId, req.params.id, body.projectPhaseId || null, getUser(req as AuthenticatedRequest)?.id || null, content]
  );
  res.status(201).json(await buildProjectWorkspaceSnapshot(req as AuthenticatedRequest, String(req.params.id)));
}));

router.post('/projects/:id/bootstrap-template', asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  if (!(await requirePhaseManagement(req as AuthenticatedRequest, res, String(req.params.id)))) return;
  const application = await transaction(db => applyProjectTemplate(db, String(req.params.id), body.templateId, (req as AuthenticatedRequest).user.id));
  const snapshot = await buildProjectWorkspaceSnapshot(req as AuthenticatedRequest, String(req.params.id));
  res.json({ ...snapshot, templateApplication: application });
}));

router.patch('/project-trainings/:id', asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  const allowedProjectId = await requireProjectWorkspacePermissionByQuery(
    req as AuthenticatedRequest,
    res,
    'SELECT project_id AS "projectId" FROM trainings WHERE id = $1 LIMIT 1',
    String(req.params.id)
  );
  if (!allowedProjectId) return;
  if (!(await requirePhaseManagement(req as AuthenticatedRequest, res, String(allowedProjectId)))) return;

  const { rows } = await query(
    `UPDATE trainings SET status = COALESCE($1, status),
         training_date = COALESCE($2::date, training_date),
         duration_hours = COALESCE($3, duration_hours),
         updated_at = NOW()
     WHERE id = $4
     RETURNING id, project_id AS "projectId", status, updated_at AS "updatedAt"`,
    [body.status || null, body.trainingDate || null, body.durationHours ?? null, req.params.id]
  );
  const projectId = rows[0]?.projectId;
  res.json(projectId ? await buildProjectWorkspaceSnapshot(req as AuthenticatedRequest, projectId) : { id: req.params.id });
}));

router.patch('/project-phases/:id', asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  const allowedProjectId = await requireProjectWorkspacePermissionByQuery(
    req as AuthenticatedRequest,
    res,
    'SELECT project_id AS "projectId" FROM project_phases WHERE id = $1 LIMIT 1',
    String(req.params.id)
  );
  if (!allowedProjectId) return;
  if (!(await requirePhaseManagement(req as AuthenticatedRequest, res, String(allowedProjectId)))) return;

  await transaction((db) => updatePhase(db, String(allowedProjectId), String(req.params.id), body, getUser(req as AuthenticatedRequest)?.id || null));
  res.json(await buildProjectWorkspaceSnapshot(req as AuthenticatedRequest, String(allowedProjectId)));
}));

router.delete('/project-phases/:id', asyncHandler(async (req, res) => {
  const allowedProjectId = await requireProjectWorkspacePermissionByQuery(
    req as AuthenticatedRequest,
    res,
    'SELECT project_id AS "projectId" FROM project_phases WHERE id = $1 LIMIT 1',
    String(req.params.id)
  );
  if (!allowedProjectId) return;
  if (!(await requirePhaseManagement(req as AuthenticatedRequest, res, String(allowedProjectId)))) return;

  await transaction(async (db) => {
    await db.query('SELECT id FROM projects WHERE id = $1 FOR UPDATE', [allowedProjectId]);
    const { rows } = await db.query(`SELECT p.project_id AS "projectId" FROM project_phases p
    WHERE p.id = $1 AND p.status = 'pending'
      AND NOT EXISTS (SELECT 1 FROM project_phase_history h WHERE h.project_phase_id = p.id)
      AND NOT EXISTS (SELECT 1 FROM project_checklists c WHERE c.project_phase_id = p.id)
      AND NOT EXISTS (SELECT 1 FROM tasks t WHERE t.phase_id = p.id::text AND t.project_id = p.project_id)
      AND NOT EXISTS (SELECT 1 FROM trainings t WHERE t.project_phase_id = p.id)
      AND NOT EXISTS (SELECT 1 FROM project_phase_comments c WHERE c.project_phase_id = p.id)
      AND NOT EXISTS (SELECT 1 FROM documents d WHERE d.project_phase_id = p.id)`, [req.params.id]);
    if (!rows[0]) throw new PhaseConflict('Somente fases pendentes sem historico ou registros vinculados podem ser excluidas.');
    await db.query('DELETE FROM project_phases WHERE id = $1', [req.params.id]);
  });
  res.json(await buildProjectWorkspaceSnapshot(req as AuthenticatedRequest, String(allowedProjectId)));
}));

router.post('/project-phases/:id/reopen', asyncHandler(async (req, res) => {
  const projectId = await requireProjectWorkspacePermissionByQuery(
    req as AuthenticatedRequest, res,
    'SELECT project_id AS "projectId" FROM project_phases WHERE id = $1 LIMIT 1', String(req.params.id)
  );
  if (!projectId) return;
  const membership = await requireProjectWorkspacePermission(req as AuthenticatedRequest, res, String(projectId));
  const user = getUser(req as AuthenticatedRequest);
  if (!membership || !user || user.role === 'client_director' || (user.role !== 'admin_saas' && !['admin', 'gestor'].includes(String(membership.role)))) {
    forbidden(res, 'Somente administradores e gestores podem reabrir fases.');
    return;
  }
  const { reason } = getBody(req as AuthenticatedRequest);
  await transaction((db) => reopenPhase(db, String(projectId), String(req.params.id), user.id, reason));
  res.json(await buildProjectWorkspaceSnapshot(req as AuthenticatedRequest, String(projectId)));
}));

router.post('/project-phases/:id/promote', asyncHandler(async (req, res) => {
  const allowedProjectId = await requireProjectWorkspacePermissionByQuery(
    req as AuthenticatedRequest,
    res,
    'SELECT project_id AS "projectId" FROM project_phases WHERE id = $1 LIMIT 1',
    String(req.params.id)
  );
  if (!allowedProjectId) return;
  if (!(await requirePhaseManagement(req as AuthenticatedRequest, res, String(allowedProjectId)))) return;

  await transaction((db) => promotePhase(db, String(allowedProjectId), String(req.params.id), getUser(req as AuthenticatedRequest)?.id || null));
  res.json(await buildProjectWorkspaceSnapshot(req as AuthenticatedRequest, String(allowedProjectId)));
}));

router.patch('/project-checklists/:id', asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  const allowedProjectId = await requireProjectWorkspacePermissionByQuery(
    req as AuthenticatedRequest,
    res,
    'SELECT project_id AS "projectId" FROM project_checklists WHERE id = $1 LIMIT 1',
    String(req.params.id)
  );
  if (!allowedProjectId) return;
  if (!(await requirePhaseManagement(req as AuthenticatedRequest, res, String(allowedProjectId)))) return;

  const { rows } = await query(
    `UPDATE project_checklists
     SET is_completed = COALESCE($1, is_completed),
         completed_at = CASE WHEN COALESCE($1, is_completed) THEN COALESCE(completed_at, NOW()) ELSE NULL END,
         completed_by = CASE WHEN COALESCE($1, is_completed) THEN COALESCE($2, completed_by) ELSE NULL END
     WHERE id = $3
     RETURNING id, project_id AS "projectId", is_completed AS "isCompleted", completed_at AS "completedAt", completed_by AS "completedBy"`,
    [body.isCompleted ?? null, getUser(req as AuthenticatedRequest)?.id || null, req.params.id]
  );
  const projectId = rows[0]?.projectId;
  res.json(projectId ? await buildProjectWorkspaceSnapshot(req as AuthenticatedRequest, projectId) : { id: req.params.id });
}));

router.patch('/project-checklists/:id/details', asyncHandler(async (req, res) => {
  const body = getBody(req as AuthenticatedRequest);
  const allowedProjectId = await requireProjectWorkspacePermissionByQuery(
    req as AuthenticatedRequest,
    res,
    'SELECT project_id AS "projectId" FROM project_checklists WHERE id = $1 LIMIT 1',
    String(req.params.id)
  );
  if (!allowedProjectId) return;
  if (!(await requirePhaseManagement(req as AuthenticatedRequest, res, String(allowedProjectId)))) return;

  const { rows } = await query(
    `UPDATE project_checklists
     SET title = COALESCE($1, title),
         description = COALESCE($2, description),
         is_required = COALESCE($3, is_required),
         project_phase_id = COALESCE($4, project_phase_id)
     WHERE id = $5
     RETURNING id, project_id AS "projectId", title, description, is_required AS "isRequired"`,
    [body.title || null, body.description || null, body.isRequired ?? null, body.projectPhaseId || null, req.params.id]
  );
  const projectId = rows[0]?.projectId;
  res.json(projectId ? await buildProjectWorkspaceSnapshot(req as AuthenticatedRequest, projectId) : { id: req.params.id });
}));

router.delete('/project-checklists/:id', asyncHandler(async (req, res) => {
  const allowedProjectId = await requireProjectWorkspacePermissionByQuery(
    req as AuthenticatedRequest,
    res,
    'SELECT project_id AS "projectId" FROM project_checklists WHERE id = $1 LIMIT 1',
    String(req.params.id)
  );
  if (!allowedProjectId) return;
  if (!(await requirePhaseManagement(req as AuthenticatedRequest, res, String(allowedProjectId)))) return;

  const { rows } = await query('SELECT project_id AS "projectId" FROM project_checklists WHERE id = $1 LIMIT 1', [req.params.id]);
  await query('DELETE FROM project_checklists WHERE id = $1', [req.params.id]);
  const projectId = rows[0]?.projectId;
  res.json(projectId ? await buildProjectWorkspaceSnapshot(req as AuthenticatedRequest, projectId) : { id: req.params.id });
}));

router.patch('/project-tasks/:id', asyncHandler(async (req,res) => {
  const body=getBody(req as AuthenticatedRequest);
  const projectId=await requireProjectWorkspacePermissionByQuery(req as AuthenticatedRequest,res,'SELECT project_id AS "projectId" FROM tasks WHERE id = $1 LIMIT 1',String(req.params.id));
  if (!projectId || !(await requirePhaseManagement(req as AuthenticatedRequest,res,String(projectId)))) return;
  const assignee=parseTaskAssignee(body);
  await transaction(async db=>{
    const project=await db.query('SELECT organization_id FROM projects WHERE id=$1 FOR UPDATE',[projectId]);
    if(!project.rows[0]) throw new PhaseConflict('Projeto nao encontrado.');
    const task=await db.query('SELECT assignee_id,phase_id FROM tasks WHERE id=$1 AND project_id=$2 FOR UPDATE',[req.params.id,projectId]);
    if(!task.rows[0]) throw new PhaseConflict('Tarefa foi alterada; atualize e tente novamente.');
    if(assignee.present) await assertTaskAssignee(db,project.rows[0].organization_id,String(projectId),assignee.value);
    const updated=await db.query(`UPDATE tasks SET title=COALESCE($1,title),description=COALESCE($2,description),phase_id=COALESCE($3,phase_id),
      status=COALESCE($4,status),progress=COALESCE($5,progress),priority=COALESCE($6,priority),due_date=COALESCE($7::date,due_date),
      task_order=COALESCE($8,task_order),assignee_id=CASE WHEN $10::boolean THEN $11::uuid ELSE assignee_id END,updated_at=NOW()
      WHERE id=$9 AND project_id=$12 RETURNING phase_id`,
      [body.title || null,body.description || null,body.phaseId ?? null,body.status || null,body.progress ?? null,body.priority || null,body.dueDate || null,body.destinationIndex ?? null,req.params.id,assignee.present,assignee.value,projectId]);
    if (assignee.present && task.rows[0].assignee_id !== assignee.value) await db.query(`INSERT INTO project_phase_history(id,organization_id,project_id,project_phase_id,user_id,action,description,metadata)
      VALUES($1,$2,$3,$4,$5,'task_assignment_changed','Responsavel da tarefa alterado.',$6::jsonb)`,[randomUUID(),project.rows[0].organization_id,projectId,updated.rows[0].phase_id || null,req.user.id,JSON.stringify({taskId:req.params.id,previousAssigneeId:task.rows[0].assignee_id,newAssigneeId:assignee.value})]);
  });
  res.json(await buildProjectWorkspaceSnapshot(req as AuthenticatedRequest,String(projectId)));
}));

export default router;
