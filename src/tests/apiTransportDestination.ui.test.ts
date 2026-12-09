import {afterEach,describe,expect,it,vi} from 'vitest';
import {httpClient} from '../lib/httpClient';
import {api} from '../services/api';

describe('proteção de destino nos transportes',()=>{
 afterEach(()=>{localStorage.clear();vi.restoreAllMocks();});
 it.each([
  ['URL externa', {url:'https://evil.example/api/v1/projects'}],
  ['base sobrescrita', {url:'/projects',baseURL:'https://evil.example/api/v1'}],
  ['saída por caminho', {url:'/../../outside'}],
  ['saída com separador codificado', {url:'/%2e%2e%2foutside'}],
 ])('Axios bloqueia %s antes do adapter',async (_name,config)=>{
  localStorage.setItem('token','token-ficticio');const adapter=vi.fn();
  await expect(httpClient.request({...config,adapter})).rejects.toThrow('Destino de API não permitido');expect(adapter).not.toHaveBeenCalled();
 });
 it('Axios preserva API relativa e cabeçalho do proxy',async()=>{
  localStorage.setItem('token','token-ficticio');const adapter=vi.fn(async config=>({data:{ok:true},status:200,statusText:'OK',headers:{},config}));
  await httpClient.get('/api/projects',{adapter});expect(adapter).toHaveBeenCalledOnce();
  const config=adapter.mock.calls[0][0];expect(config.url).toBe('/projects');expect(config.headers.Authorization).toBe('Bearer token-ficticio');expect(config.headers['X-ERP-Authorization']).toBe('Bearer token-ficticio');
 });
 it('serviço compartilhado não segue redirecionamento de login',async()=>{
  const fetch=vi.spyOn(globalThis,'fetch').mockResolvedValue(new Response(JSON.stringify({user:{id:'1'},token:'test',organizationId:'1'}),{status:200}));
  await api.auth.login('teste@example.invalid','senha');expect(fetch.mock.calls[0][1]?.redirect).toBe('error');
 });
 it('serviço compartilhado recusa rota interpolada que escapa da base',async()=>{
  const fetch=vi.spyOn(globalThis,'fetch');
  await expect(api.projects.getById('../../outside')).rejects.toThrow('Destino de API não permitido');expect(fetch).not.toHaveBeenCalled();
 });
});
