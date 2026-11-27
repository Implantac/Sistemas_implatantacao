// @vitest-environment node
import {afterEach,describe,expect,it,vi} from 'vitest';
import request from 'supertest';import jwt from 'jsonwebtoken';
import {app} from '../server';import * as db from '../lib/database';import {getJwtSecret} from '../lib/authConfig';
const org='11111111-1111-4111-8111-111111111111',id='33333333-3333-4333-8333-333333333333';
const token=jwt.sign({id,organizationId:org,role:'admin_saas'},getJwtSecret(),{algorithm:'HS256'});
afterEach(()=>vi.restoreAllMocks());
describe('validação de identidade ao restaurar sessão',()=>{
 it.each([{role:'admin_saas',isActive:false},{role:'consultant',isActive:true},{role:'admin_saas',isActive:null}])('rejeita conta desativada ou papel alterado: %o',async state=>{
  vi.spyOn(db,'query').mockResolvedValueOnce({rows:[{id,organizationId:org,...state}]} as any);
  const r=await request(app).get('/api/v1/auth/me').set('Authorization',`Bearer ${token}`);expect(r.status).toBe(401);expect(r.body.success).toBe(false);
 });
 it('mantém sessão quando conta está ativa e papel corresponde',async()=>{
  vi.spyOn(db,'query').mockResolvedValueOnce({rows:[{id,organizationId:org,role:'admin_saas',isActive:true}]} as any);
  const r=await request(app).get('/api/v1/auth/me').set('Authorization',`Bearer ${token}`);expect(r.status).toBe(200);
 });
});
