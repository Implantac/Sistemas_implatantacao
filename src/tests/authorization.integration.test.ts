import { afterEach, describe, it, expect, vi } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { app } from '../server';
import { getJwtSecret } from '../lib/authConfig';
import * as dbLib from '../lib/database';

const JWT_SECRET = getJwtSecret();
const ORG_ID = '11111111-1111-4111-8111-111111111111';
const COMPANY_ID = '22222222-2222-4222-8222-222222222222';

const makeToken = (role: string) =>
  jwt.sign(
    {
      id: 'integration-user',
      email: 'integration@example.com',
      name: 'Integration User',
      role,
      companyId: COMPANY_ID,
      organizationId: ORG_ID,
      permissions: role === 'admin_saas' ? ['all'] : [],
      tenantId: ORG_ID,
    },
    JWT_SECRET,
    { expiresIn: '1h' }
  );

describe('Authorization hardening', () => {
  afterEach(() => vi.restoreAllMocks());
  it('GET /api/projects returns 401 without token', async () => {
    const res = await request(app).get('/api/v1/projects');
    expect(res.status).toBe(401);
    expect(res.body).toMatchObject({ success: false, code: 'UNAUTHORIZED' });
  });

  it('GET /api/projects accepts active tenant member', async () => {
    vi.spyOn(dbLib, 'query')
      .mockResolvedValueOnce({ rows: [{user_role:'consultant', is_active:true, membership_role:'consultor'}] } as any)
      .mockResolvedValueOnce({ rows: [] } as any)
      .mockResolvedValueOnce({ rows: [{ count: '0' }] } as any);

    const token = makeToken('consultant');
    const res = await request(app)
      .get('/api/v1/projects')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ success: true, data: [] });
  });

  it('GET /api/audit-logs requires audit permission', async () => {
    const token = makeToken('trainee');
    const res = await request(app)
      .get('/api/v1/audit-logs')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({ success: false, code: 'FORBIDDEN' });
  });

  it('GET /api/audit-logs returns tenant audit logs for admin_saas', async () => {
    vi.spyOn(dbLib, 'query')
      .mockResolvedValueOnce({ rows: [] } as any)
      .mockResolvedValueOnce({ rows: [{ count: 0 }] } as any);

    const token = makeToken('admin_saas');
    const res = await request(app)
      .get('/api/v1/audit-logs')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ success: true, data: [], meta: { page: 1, limit: 50, total: 0, totalPages: 0 } });
  });

  it('POST /api/companies returns 403 for consultant', async () => {
    const token = makeToken('consultant');
    const res = await request(app)
      .post('/api/v1/companies')
      .set('Authorization', `Bearer ${token}`)
      .send({});

    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({ success: false, code: 'FORBIDDEN' });
  });

  it('GET /api/tasks returns 401 without token', async () => {
    const res = await request(app).get('/api/v1/tasks');
    expect(res.status).toBe(401);
    expect(res.body).toMatchObject({ success: false, code: 'UNAUTHORIZED' });
  });

  it('GET /api/dashboard returns metrics for privileged tenant token', async () => {
    vi.spyOn(dbLib, 'query')
      .mockResolvedValueOnce({ rows: [{ count: 1 }] } as any)
      .mockResolvedValueOnce({ rows: [{ count: 0 }] } as any)
      .mockResolvedValueOnce({ rows: [{ count: 2 }] } as any)
      .mockResolvedValueOnce({ rows: [{ count: 0 }] } as any)
      .mockResolvedValueOnce({ rows: [{ count: 3 }] } as any)
      .mockResolvedValueOnce({ rows: [{ count: 0 }] } as any)
      .mockResolvedValueOnce({ rows: [] } as any);
    const token = makeToken('admin_saas');
    const res = await request(app)
      .get('/api/v1/dashboard')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      activeProjects: 1,
      delayedProjects: 0,
      activeConsultants: 2,
      pendingChecklistItems: 3,
      executiveProjects: [],
    });
  });

  it('GET /api/platform/uploads/:filename returns 401 without token', async () => {
    const res = await request(app).get('/api/v1/platform/uploads/private-document.pdf');
    expect(res.status).toBe(401);
    expect(res.body).toMatchObject({ success: false, code: 'UNAUTHORIZED' });
  });
});
