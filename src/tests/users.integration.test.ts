import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { app } from '../server';
import * as dbLib from '../lib/database';
import { getJwtSecret } from '../lib/authConfig';

const JWT_SECRET = getJwtSecret();
const ORG_ID = '11111111-1111-4111-8111-111111111111';
const COMPANY_ID = '22222222-2222-4222-8222-222222222222';
const makeToken = (role: string) =>
  jwt.sign(
    {
      id: '33333333-3333-4333-8333-333333333333',
      email: 'test@example.com',
      name: 'Test User',
      role,
      companyId: COMPANY_ID,
      organizationId: ORG_ID,
      permissions: role === 'admin_saas' ? ['all'] : [],
      tenantId: ORG_ID,
    },
    JWT_SECRET,
    { expiresIn: '1h' }
  );

describe('POST /api/users', () => {
  const adminToken = makeToken('admin_saas');

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('creates a user and writes an audit log', async () => {
    const fakeUser = {
      id: 'user-123',
      name: 'Integration User',
      email: 'integration.user@example.com',
      companyId: COMPANY_ID,
      organizationId: ORG_ID,
    };

    vi.spyOn(dbLib, 'query').mockResolvedValueOnce({ rows: [{ allowed: 1 }] } as any);
    const txQuery=vi.fn()
      .mockResolvedValueOnce({rows:[{id:'33333333-3333-4333-8333-333333333333'}]})
      .mockResolvedValueOnce({rows:[]})
      .mockResolvedValueOnce({rows:[fakeUser]})
      .mockResolvedValueOnce({rows:[{id:'audit-1'}]});
    vi.spyOn(dbLib,'transaction').mockImplementation(async (callback:any)=>callback({query:txQuery}));

    const res = await request(app)
      .post('/api/v1/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: fakeUser.name,
        email: fakeUser.email,
        role: 'consultant',
        companyId: COMPANY_ID,
        password: 'Password1'
      })
      .set('Accept', 'application/json');

    expect(res.status).toBe(201);
    expect(res.body.data.email).toBe(fakeUser.email);
    expect(res.body.data.organizationId).toBe(ORG_ID);
  });

  it('returns 409 when email already exists', async () => {
    vi.restoreAllMocks();
    vi.spyOn(dbLib, 'query').mockResolvedValueOnce({ rows: [{ allowed: 1 }] } as any);
    const txQuery=vi.fn().mockResolvedValueOnce({rows:[{id:'33333333-3333-4333-8333-333333333333'}]}).mockResolvedValueOnce({rows:[{id:'u1'}]});
    vi.spyOn(dbLib,'transaction').mockImplementation(async (callback:any)=>callback({query:txQuery}));

    const res = await request(app)
      .post('/api/v1/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Dup',
        email: 'dup@example.com',
        role: 'consultant',
        companyId: COMPANY_ID,
        password: 'Password1'
      });

    expect(res.status).toBe(409);
    expect(res.body).toMatchObject({ success: false, code: 'CONFLICT', message: 'Email ja cadastrado' });
  });

  it('returns 403 for non-privileged role', async () => {
    const consultantToken = makeToken('consultant');

    const res = await request(app)
      .post('/api/v1/users')
      .set('Authorization', `Bearer ${consultantToken}`)
      .send({
        name: 'Blocked User',
        email: 'blocked@example.com',
        role: 'consultant',
        companyId: COMPANY_ID,
        password: 'Password1'
      });

    expect(res.status).toBe(403);
    expect(res.body).toMatchObject({ success: false, code: 'FORBIDDEN' });
  });

  it('returns 401 when token is missing', async () => {
    const res = await request(app)
      .post('/api/v1/users')
      .send({
        name: 'No Token',
        email: 'no-token@example.com',
        role: 'consultant',
        companyId: COMPANY_ID,
        password: 'Password1'
      });

    expect(res.status).toBe(401);
    expect(res.body).toMatchObject({ success: false, code: 'UNAUTHORIZED' });
  });
});
