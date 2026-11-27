// @vitest-environment node
import {afterEach,describe,expect,it,vi} from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import {app} from '../server';
import {UserService} from '../services/UserService';
import * as db from '../lib/database';
import {getJwtSecret} from '../lib/authConfig';
const org='11111111-1111-4111-8111-111111111111';
const id='22222222-2222-4222-8222-222222222222';
const token=(role:string)=>jwt.sign({id,organizationId:org,role,permissions:[]},getJwtSecret(),{algorithm:'HS256'});
afterEach(()=>vi.restoreAllMocks());
describe('gestão legada de usuários',()=>{
 it('não permite gestor criar administrador global',async()=>{
  const spy=vi.spyOn(UserService.prototype,'create').mockResolvedValue({id} as any);
  const res=await request(app).post('/api/v1/users').set('Authorization',`Bearer ${token('project_manager')}`).send({name:'Teste',email:'teste@example.invalid',password:'SenhaFicticiaSegura',role:'admin_saas',permissions:['all']});
  expect(res.status).toBe(403);expect(spy).not.toHaveBeenCalled();
 });
 it('não permite gestor alterar papel ou permissões',async()=>{
  const spy=vi.spyOn(UserService.prototype,'update').mockResolvedValue({id} as any);
  const res=await request(app).put(`/api/v1/users/${id}`).set('Authorization',`Bearer ${token('project_manager')}`).send({role:'admin_saas',permissions:['all']});
  expect(res.status).toBe(403);expect(spy).not.toHaveBeenCalled();
 });
 it('não permite gestor excluir usuários pelo caminho legado',async()=>{
  const spy=vi.spyOn(UserService.prototype,'delete').mockResolvedValue(true);
  const res=await request(app).delete(`/api/v1/users/${id}`).set('Authorization',`Bearer ${token('project_manager')}`);
  expect(res.status).toBe(403);expect(spy).not.toHaveBeenCalled();
 });
 it('mantém criação para administrador, sujeita à validação existente',async()=>{
  vi.spyOn(db,'query').mockResolvedValueOnce({rows:[{allowed:1}]} as any);
  const spy=vi.spyOn(UserService.prototype,'create').mockResolvedValue({id} as any);
  const res=await request(app).post('/api/v1/users').set('Authorization',`Bearer ${token('admin_saas')}`).send({name:'Teste',email:'teste@example.invalid',password:'SenhaFicticiaSegura',role:'consultant'});
  expect(res.status).toBe(201);expect(spy).toHaveBeenCalledOnce();
 });
 it.each(['post','put','delete'] as const)('bloqueia administrador revogado ou desativado para %s',async method=>{
  const query=vi.spyOn(db,'query').mockResolvedValueOnce({rows:[]} as any);
  const create=vi.spyOn(UserService.prototype,'create');const update=vi.spyOn(UserService.prototype,'update');const del=vi.spyOn(UserService.prototype,'delete');
  const r=method==='post'?request(app).post('/api/v1/users'):method==='put'?request(app).put(`/api/v1/users/${id}`):request(app).delete(`/api/v1/users/${id}`);
  const res=await r.set('Authorization',`Bearer ${token('admin_saas')}`).send({name:'Teste',email:'teste@example.invalid',password:'SenhaFicticiaSegura',role:'consultant'});
  expect(res.status).toBe(403);expect(create).not.toHaveBeenCalled();expect(update).not.toHaveBeenCalled();expect(del).not.toHaveBeenCalled();
  expect(query.mock.calls[0][1]).toEqual([id,org]);expect(query.mock.calls[0][0]).toContain("u.is_active=true AND u.role='admin_saas'");
 });
 it('falha fechada se a consulta do administrador estiver indisponível',async()=>{
  vi.spyOn(db,'query').mockRejectedValueOnce(Object.assign(new Error('indisponível'),{code:'ECONNREFUSED'}));const create=vi.spyOn(UserService.prototype,'create');
  const res=await request(app).post('/api/v1/users').set('Authorization',`Bearer ${token('admin_saas')}`).send({name:'Teste',email:'teste@example.invalid',password:'SenhaFicticiaSegura',role:'consultant'});
  expect(res.status).toBe(503);expect(create).not.toHaveBeenCalled();
 });
 it('rejeita identificação malformada antes de consultar o banco',async()=>{
  const query=vi.spyOn(db,'query');const bad=jwt.sign({id:'invalido',organizationId:org,role:'admin_saas'},getJwtSecret(),{algorithm:'HS256'});
  const res=await request(app).post('/api/v1/users').set('Authorization',`Bearer ${bad}`).send({});expect(res.status).toBe(403);expect(query).not.toHaveBeenCalled();
 });
});
