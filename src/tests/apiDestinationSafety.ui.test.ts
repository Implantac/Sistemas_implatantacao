import {afterEach,describe,expect,it,vi} from 'vitest';
import {apiFetch} from '../api/client';

describe('limites do destino do cliente API',()=>{
 afterEach(()=>{localStorage.clear();vi.restoreAllMocks();});
 it.each(['https://evil.example/steal','//evil.example/steal','/../../outside','/api/../../outside','https://evil.example/api/v1/x','https://evil.example@evil.example/api/v1/x','/api/v1/../../../outside','/api/%2e%2e%2foutside','/api/%2e%2e%5coutside'])('recusa destino fora da API: %s',async input=>{
  localStorage.setItem('token','jwt-ficticio');const fetch=vi.spyOn(globalThis,'fetch');
  await expect(apiFetch(input,{retries:0})).rejects.toThrow('Destino de API não permitido');expect(fetch).not.toHaveBeenCalled();
 });
 it('aceita API e impede seguimento automático de redirects mesmo quando solicitado',async()=>{
  localStorage.setItem('token','jwt-ficticio');const fetch=vi.spyOn(globalThis,'fetch').mockResolvedValue(new Response('{"success":true,"data":"ok"}',{status:200}));
  await expect(apiFetch('/api/projects',{redirect:'follow'})).resolves.toBe('ok');
  const [url,init]=fetch.mock.calls[0];expect(url).toBe('/api/v1/projects');expect(init?.redirect).toBe('error');expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer jwt-ficticio');
 });
 it('aceita URL absoluta pertencente à mesma API',async()=>{
  const fetch=vi.spyOn(globalThis,'fetch').mockResolvedValue(new Response('{"success":true,"data":1}',{status:200}));
  await expect(apiFetch(`${window.location.origin}/api/v1/projects`,{retries:0})).resolves.toBe(1);expect(fetch).toHaveBeenCalledTimes(1);
 });
});
