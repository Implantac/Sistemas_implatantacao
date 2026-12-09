// @vitest-environment node
import {afterEach,describe,expect,it,vi} from 'vitest';
import request from 'supertest';
import {app} from '../server';
import {AuthService} from '../services/AuthService';
const payload={name:'Teste',email:'teste@example.invalid',password:'SenhaFicticiaSegura',confirmPassword:'SenhaFicticiaSegura',role:'admin_saas'};
afterEach(()=>vi.restoreAllMocks());
describe('cadastro público',()=>{
 it('não cria usuário nem aceita papel privilegiado sem autenticação',async()=>{
  const register=vi.spyOn(AuthService.prototype,'register').mockResolvedValue({user:{id:'fake'} as any,token:'fake',organizationId:'org'});
  const response=await request(app).post('/api/v1/auth/register').set('X-Organization-Id','11111111-1111-4111-8111-111111111111').send(payload);
  expect(response.status).toBe(503);expect(response.body.code).toBe('REGISTRATION_UNAVAILABLE');expect(register).not.toHaveBeenCalled();
 });
 it.each(['admin_saas','project_manager','consultant','client_director'])('impede cadastro público para papel %s',async role=>{
  const register=vi.spyOn(AuthService.prototype,'register');
  const response=await request(app).post('/api/v1/auth/register').set('X-Organization-Id','11111111-1111-4111-8111-111111111111').send({...payload,role});
  expect(response.status).toBe(503);expect(response.body.code).toBe('REGISTRATION_UNAVAILABLE');expect(register).not.toHaveBeenCalled();
 });
 it('não encaminha requisição incompleta ao serviço',async()=>{
  const register=vi.spyOn(AuthService.prototype,'register');const response=await request(app).post('/api/v1/auth/register').send({});
  expect(response.status).toBe(503);expect(register).not.toHaveBeenCalled();
 });
});
