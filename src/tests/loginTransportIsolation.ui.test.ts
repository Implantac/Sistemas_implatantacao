import {afterEach,describe,expect,it,vi} from 'vitest';
import {api} from '../services/api';
afterEach(()=>{localStorage.clear();vi.restoreAllMocks()});
describe('transporte de autenticação',()=>{
 it('não grava sessão antes de o contexto confirmar que o login ainda é atual',async()=>{
  localStorage.setItem('token','sessao-existente');localStorage.setItem('authToken','sessao-existente');
  vi.spyOn(globalThis,'fetch').mockResolvedValue(new Response(JSON.stringify({data:{user:{id:'u'},token:'novo-token',organizationId:'org'}}),{status:200}));
  const result=await api.auth.login('teste@example.invalid','senha');
  expect(result.token).toBe('novo-token');expect(localStorage.getItem('token')).toBe('sessao-existente');expect(localStorage.getItem('authToken')).toBe('sessao-existente');expect(localStorage.getItem('orgId')).toBeNull();
 });
});
