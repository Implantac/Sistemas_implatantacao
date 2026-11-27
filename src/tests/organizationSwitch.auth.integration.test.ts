// @vitest-environment node
import {afterEach,describe,expect,it,vi} from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import {app} from '../server';
import * as db from '../lib/database';
import {getJwtSecret} from '../lib/authConfig';
const org='11111111-1111-4111-8111-111111111111';
const other='22222222-2222-4222-8222-222222222222';
const user='33333333-3333-4333-8333-333333333333';
const token=()=>jwt.sign({id:user,role:'consultant',organizationId:org,permissions:[]},getJwtSecret(),{algorithm:'HS256'});
afterEach(()=>vi.restoreAllMocks());
describe('contenção HTTP de mudança de organização',()=>{
 it('rejeita solicitação sem autenticação',async()=>{
  const r=await request(app).post('/api/v1/platform/organizations/active').send({organizationId:other});expect(r.status).toBe(401);
 });
 it('não afirma troca para outra organização nem consulta ou altera banco',async()=>{
  const query=vi.spyOn(db,'query');const r=await request(app).post('/api/v1/platform/organizations/active').set('Authorization',`Bearer ${token()}`).send({organizationId:other});
  expect(r.status).toBe(503);expect(r.body.code).toBe('ORGANIZATION_SWITCH_UNAVAILABLE');expect(query).not.toHaveBeenCalled();
 });
 it('mantém verificação de vínculo para a organização atual',async()=>{
  vi.spyOn(db,'query').mockResolvedValueOnce({rows:[{role:'consultor',is_primary:true}]} as any);
  const r=await request(app).post('/api/v1/platform/organizations/active').set('Authorization',`Bearer ${token()}`).send({organizationId:org});expect(r.status).toBe(200);expect(r.body.organizationId).toBe(org);
 });
 it('não permite confirmar organização atual sem vínculo',async()=>{
  vi.spyOn(db,'query').mockResolvedValueOnce({rows:[]} as any);
  const r=await request(app).post('/api/v1/platform/organizations/active').set('Authorization',`Bearer ${token()}`).send({organizationId:org});expect(r.status).toBe(403);
 });
});
