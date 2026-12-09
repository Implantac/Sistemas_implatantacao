import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { app } from '../server';
import * as dbLib from '../lib/database';
import { getJwtSecret } from '../lib/authConfig';

const JWT_SECRET = getJwtSecret();
const ORG_ID = '11111111-1111-4111-8111-111111111111';
const COMPANY_ID = '22222222-2222-4222-8222-222222222222';

const makeToken = (id: string, role: string) =>
  jwt.sign(
    {
      id,
      email: `${id}@example.com`,
      name: id,
      role,
      companyId: COMPANY_ID,
      organizationId: ORG_ID,
      permissions: role === 'admin_saas' ? ['all'] : [],
      tenantId: ORG_ID,
    },
    JWT_SECRET,
    { expiresIn: '1h' }
  );

describe('Visits auth and tenant hardening', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('GET /api/visits returns 401 without token', async () => {
    const res = await request(app).get('/api/v1/visits');

    expect(res.status).toBe(401);
    expect(res.body).toMatchObject({ success: false, code: 'UNAUTHORIZED' });
  });

  it('POST /api/visits returns 401 without token', async () => {
    const res = await request(app)
      .post('/api/v1/visits')
      .send({});

    expect(res.status).toBe(401);
    expect(res.body).toMatchObject({ success: false, code: 'UNAUTHORIZED' });
  });

  it('POST /api/visits forces createdBy and organizationId from authenticated token', async () => {
    const authUserId = '33333333-3333-4333-8333-333333333333';
    const token = makeToken(authUserId, 'project_manager');

    const querySpy = vi.spyOn(dbLib, 'query');
    querySpy
      .mockResolvedValueOnce({ rows: [{ allowed: 1 }] } as any)
      .mockResolvedValueOnce({ rows: [{ id: COMPANY_ID }] } as any);
    const clientQuery=vi.fn()
      .mockResolvedValueOnce({ rows:[{id:authUserId,role:'project_manager',is_active:true}] })
      .mockResolvedValueOnce({ rows:[{user_id:authUserId,role:'gestor'}] })
      .mockResolvedValueOnce({ rows:[{id:COMPANY_ID}] })
      .mockResolvedValueOnce({ rows:[{id:'visit-1',title:'Visita Teste',company_id:COMPANY_ID,organization_id:ORG_ID,created_by:authUserId}] })
      .mockResolvedValueOnce({ rows:[{id:'audit-1'}] })
      .mockResolvedValueOnce({ rows:[] });
    vi.spyOn(dbLib,'transaction').mockImplementation(async (callback:any)=>callback({query:clientQuery}));


    const res = await request(app)
      .post('/api/v1/visits')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Visita Teste',
        description: 'desc',
        companyId: COMPANY_ID,
        clientName: 'Cliente X',
        address: 'Rua 1',
        scheduledDate: new Date().toISOString(),
        createdBy: { id: 'forged-created-by' },
        organizationId: 'forged-org',
      });

    expect(res.status).toBe(201);
    expect(res.body.data.created_by).toBe(authUserId);
    expect(res.body.data.organization_id).toBe(ORG_ID);

    const insertCall = clientQuery.mock.calls.find(
      (call) => typeof call[0] === 'string' && call[0].includes('INSERT INTO visits')
    );
    expect(insertCall).toBeTruthy();
    expect(insertCall?.[1]?.[12]).toBe(authUserId);
    expect(insertCall?.[1]?.[17]).toBe(ORG_ID);
  });

  it('PATCH /api/visits/:id returns 401 without token', async () => {
    const res = await request(app)
      .patch('/api/v1/visits/11111111-1111-4111-8111-111111111111')
      .send({ status: 'completed' });

    expect(res.status).toBe(401);
    expect(res.body).toMatchObject({ success: false, code: 'UNAUTHORIZED' });
  });

  it('DELETE /api/visits/:id returns 401 without token', async () => {
    const res = await request(app).delete('/api/v1/visits/11111111-1111-4111-8111-111111111111');

    expect(res.status).toBe(401);
    expect(res.body).toMatchObject({ success: false, code: 'UNAUTHORIZED' });
  });
});
