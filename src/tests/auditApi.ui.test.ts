import {afterEach,describe,expect,it,vi} from 'vitest';
import {api} from '../services/api';
afterEach(()=>vi.unstubAllGlobals());
describe('resposta da auditoria',()=>{
 it.each([403,500])('não converte erro HTTP %i em lista vazia',async status=>{
  vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response('{}',{status})));
  await expect(api.auditLogs.getAll()).rejects.toThrow('Não foi possível consultar auditoria');
 });
 it('rejeita resposta inesperada',async()=>{
  vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response(JSON.stringify({success:true,data:{}}),{status:200})));
  await expect(api.auditLogs.getAll()).rejects.toThrow('Resposta de auditoria inválida');
 });
 it('aceita uma lista efetivamente vazia',async()=>{
  vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response(JSON.stringify({success:true,data:[]}),{status:200})));
  await expect(api.auditLogs.getAll()).resolves.toEqual([]);
 });
});
