import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { app } from '../server';
import * as dbLib from '../lib/database';
import { getJwtSecret } from '../lib/authConfig';

const JWT_SECRET = getJwtSecret();
const ORG_ID = '11111111-1111-4111-8111-111111111111';
const COMPANY_ID = '22222222-2222-4222-8222-222222222222';
const TEST_PASSWORD = 'TestPassword123!';

describe('Authentication endpoints', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('POST /api/v1/auth/login authenticates an active tenant user', async () => {
    const passwordHash = await bcrypt.hash(TEST_PASSWORD, 10);
    const querySpy = vi.spyOn(dbLib, 'query');

    querySpy
      .mockResolvedValueOnce({
        rows: [{
          id: '33333333-3333-4333-8333-333333333333',
          name: 'Claudinei da Silva',
          email: 'etcsuporte889@gmail.com',
          password: passwordHash,
          role: 'admin_saas',
          companyId: COMPANY_ID,
          organizationId: ORG_ID,
          permissions: ['all'],
          isActive: true,
        }]
      } as any)
      .mockResolvedValueOnce({ rows: [] } as any);

    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'etcsuporte889@gmail.com',
        password: TEST_PASSWORD
      });

    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe('etcsuporte889@gmail.com');
    expect(res.body.data.user.role).toBe('admin_saas');
    expect(res.body.data.organizationId).toBe(ORG_ID);
    expect(typeof res.body.data.token).toBe('string');

    const decoded = jwt.verify(res.body.data.token, JWT_SECRET) as jwt.JwtPayload;
    expect(decoded.email).toBe('etcsuporte889@gmail.com');
    expect(decoded.role).toBe('admin_saas');
    expect(decoded.organizationId).toBe(ORG_ID);
  });

  it('POST /api/v1/auth/login rejects invalid password', async () => {
    const passwordHash = await bcrypt.hash('senha-correta', 10);

    vi.spyOn(dbLib, 'query').mockResolvedValueOnce({
      rows: [{
        id: '33333333-3333-4333-8333-333333333333',
        name: 'Claudinei da Silva',
        email: 'etcsuporte889@gmail.com',
        password: passwordHash,
        role: 'admin_saas',
        companyId: COMPANY_ID,
        organizationId: ORG_ID,
        permissions: ['all'],
        isActive: true,
      }]
    } as any);

    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'etcsuporte889@gmail.com',
        password: 'senha-incorreta'
      });

    expect(res.status).toBe(401);
    expect(res.body).toMatchObject({
      success: false,
      code: 'UNAUTHORIZED',
      message: 'Email ou senha invalidos',
    });
  });

  it('POST /api/v1/auth/login blocks deactivated users', async () => {
    vi.spyOn(dbLib, 'query').mockResolvedValueOnce({
      rows: [{
        id: '33333333-3333-4333-8333-333333333333',
        name: 'Claudinei da Silva',
        email: 'etcsuporte889@gmail.com',
        password: 'hash-nao-utilizado',
        role: 'admin_saas',
        companyId: COMPANY_ID,
        organizationId: ORG_ID,
        permissions: ['all'],
        isActive: false,
      }]
    } as any);

    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'etcsuporte889@gmail.com',
        password: TEST_PASSWORD
      });

    expect(res.status).toBe(401);
    expect(res.body).toMatchObject({
      success: false,
      code: 'UNAUTHORIZED',
      message: 'Email ou senha invalidos',
    });
  });

  it('GET /api/v1/auth/me returns the current user for a valid tenant token', async () => {
    const token = jwt.sign(
      {
        id: '33333333-3333-4333-8333-333333333333',
        email: 'etcsuporte889@gmail.com',
        name: 'Claudinei da Silva',
        role: 'admin_saas',
        companyId: COMPANY_ID,
        organizationId: ORG_ID,
        permissions: ['all'],
        tenantId: ORG_ID,
      },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    vi.spyOn(dbLib, 'query').mockResolvedValueOnce({
      rows: [{
        id: '33333333-3333-4333-8333-333333333333',
        name: 'Claudinei da Silva',
        email: 'etcsuporte889@gmail.com',
        role: 'admin_saas',
        companyId: COMPANY_ID,
        organizationId: ORG_ID,
        permissions: ['all'],
        isActive: true,
      }]
    } as any);

    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.email).toBe('etcsuporte889@gmail.com');
    expect(res.body.data.organizationId).toBe(ORG_ID);
  });
});
