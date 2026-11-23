import {afterEach,describe,expect,it,vi} from 'vitest';
import {api} from '../services/api';
import {httpClient} from '../lib/httpClient';
import {apiFetch} from '../api/client';
describe('API pelo mesmo domínio da interface',()=>{
 afterEach(()=>vi.restoreAllMocks());
 it('envia login pela rota relativa sem localhost no navegador',async()=>{
  const fetchSpy=vi.spyOn(globalThis,'fetch').mockResolvedValue(new Response(JSON.stringify({user:{id:'test'},token:'test',organizationId:'org'}),{status:200,headers:{'Content-Type':'application/json'}}));
  await api.auth.login('teste@example.test','senha');
  expect(fetchSpy.mock.calls[0][0]).toBe('/api/v1/auth/login');
 });
 it('usa a mesma base nos três clientes',async()=>{
  expect(httpClient.defaults.baseURL).toBe('/api/v1');
  const fetchSpy=vi.spyOn(globalThis,'fetch').mockResolvedValue(new Response(JSON.stringify({success:true,data:{ok:true}}),{status:200,headers:{'Content-Type':'application/json'}}));
  await apiFetch('/api/projects',{retries:0});expect(fetchSpy.mock.calls[0][0]).toBe('/api/v1/projects');
 });
});
