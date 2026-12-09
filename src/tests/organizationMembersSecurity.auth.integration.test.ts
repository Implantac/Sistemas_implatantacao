// @vitest-environment node
import {afterEach,describe,expect,it,vi} from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import {app} from '../server';
import * as db from '../lib/database';
import {getJwtSecret} from '../lib/authConfig';
const org='11111111-1111-4111-8111-111111111111',other='22222222-2222-4222-8222-222222222222',actor='33333333-3333-4333-8333-333333333333',member='44444444-4444-4444-8444-444444444444';
const token=(role='project_manager')=>jwt.sign({id:actor,organizationId:org,role,permissions:[]},getJwtSecret(),{algorithm:'HS256'});
afterEach(()=>vi.restoreAllMocks());
describe('contenção de gestão de membros e convites',()=>{
 it('impede atribuição direta de papel administrativo por gestor',async()=>{
  const query=vi.spyOn(db,'query').mockResolvedValueOnce({rows:[{role:'gestor'}]} as any).mockResolvedValueOnce({rows:[{id:actor}]} as any).mockResolvedValueOnce({rows:[{id:member,role:'admin'}]} as any);
  const response=await request(app).post(`/api/v1/platform/organizations/${org}/memberships`).set('Authorization',`Bearer ${token()}`).send({email:'teste@example.invalid',role:'admin'});
  expect(response.status).toBe(503);expect(response.body.code).toBe('MEMBERSHIP_MANAGEMENT_UNAVAILABLE');expect(query).not.toHaveBeenCalled();
 });
 it('impede promoção de membro por alteração de papel',async()=>{
  const query=vi.spyOn(db,'query').mockResolvedValueOnce({rows:[{role:'gestor'}]} as any).mockResolvedValueOnce({rows:[{id:member,role:'admin'}]} as any);
  const response=await request(app).patch(`/api/v1/platform/organizations/${org}/memberships/${member}`).set('Authorization',`Bearer ${token()}`).send({role:'admin'});
  expect(response.status).toBe(503);expect(query).not.toHaveBeenCalled();
 });
 it.each(['get','post'] as const)('não expõe nem gera convites pela rota %s',async method=>{
  const query=vi.spyOn(db,'query');const endpoint=`/api/v1/platform/organizations/${org}/invitations`;
  const response=await (method==='get'?request(app).get(endpoint):request(app).post(endpoint)).set('Authorization',`Bearer ${token()}`).send({email:'teste@example.invalid',role:'admin'});
  expect(response.status).toBe(503);expect(response.body.code).toBe('INVITATIONS_UNAVAILABLE');expect(query).not.toHaveBeenCalled();
 });
 it('rejeita leitura da lista fora do tenant do token antes do banco',async()=>{
  const query=vi.spyOn(db,'query');const res=await request(app).get(`/api/v1/platform/organizations/${other}/memberships`).set('Authorization',`Bearer ${token()}`);
  expect(res.status).toBe(403);expect(query).not.toHaveBeenCalled();
 });
 it('nega leitura a usuário sem atribuição administrativa ativa',async()=>{
  const query=vi.spyOn(db,'query').mockResolvedValueOnce({rows:[]} as any);
  const res=await request(app).get(`/api/v1/platform/organizations/${org}/memberships`).set('Authorization',`Bearer ${token()}`);
  expect(res.status).toBe(403);expect(query).toHaveBeenCalledTimes(1);
 });
 it('permite consulta gerencial mediante verificação atual do banco',async()=>{
  const query=vi.spyOn(db,'query').mockResolvedValueOnce({rows:[{allowed:1}]} as any).mockResolvedValueOnce({rows:[{id:member,role:'consultor',userName:'Pessoa'}]} as any);
  const res=await request(app).get(`/api/v1/platform/organizations/${org}/memberships`).set('Authorization',`Bearer ${token()}`);
  expect(res.status).toBe(200);expect(res.body[0].id).toBe(member);expect(query.mock.calls[0][1]).toEqual([actor,org]);
 });
});
