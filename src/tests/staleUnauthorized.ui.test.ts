import {afterEach,describe,expect,it,vi} from 'vitest';
import {api} from '../services/api';import {apiFetch} from '../api/client';
const pending=()=>{let resolve!:(v:Response)=>void;const promise=new Promise<Response>(r=>{resolve=r});return {promise,resolve}};
afterEach(()=>{vi.restoreAllMocks();localStorage.clear()});
describe('resposta 401 de credencial antiga',()=>{
 it.each([
  ['serviço principal',()=>api.companies.getAll()],
  ['cliente compartilhado',()=>apiFetch('/api/projects',{retries:0})],
 ] as const)('%s não encerra sessão mais recente',async(_label,call)=>{
  const d=pending();localStorage.setItem('token','antigo.jwt.token');const fetch=vi.spyOn(globalThis,'fetch').mockReturnValue(d.promise);const handler=vi.fn();window.addEventListener('auth:expired',handler);
  try{const result=call().catch(e=>e);expect(fetch).toHaveBeenCalledOnce();localStorage.setItem('token','novo.jwt.token');d.resolve(new Response('{}',{status:401}));expect(await result).toBeInstanceOf(Error);expect(handler).not.toHaveBeenCalled();expect(localStorage.getItem('token')).toBe('novo.jwt.token');}
  finally{window.removeEventListener('auth:expired',handler)}
 });
 it('serviço encerra sessão ao receber 401 da própria credencial atual',async()=>{
  localStorage.setItem('token','atual.jwt.token');vi.spyOn(globalThis,'fetch').mockResolvedValue(new Response('{}',{status:401}));const handler=vi.fn();window.addEventListener('auth:expired',handler);
  try{await expect(api.companies.getAll()).rejects.toThrow();expect(handler).toHaveBeenCalledOnce();expect(localStorage.getItem('token')).toBeNull();}finally{window.removeEventListener('auth:expired',handler)}
 });
 it('cabeçalho explicitamente diferente não expira sessão atual',async()=>{
  localStorage.setItem('token','atual.jwt.token');vi.spyOn(globalThis,'fetch').mockResolvedValue(new Response('{}',{status:401}));const handler=vi.fn();window.addEventListener('auth:expired',handler);
  try{await expect(apiFetch('/api/projects',{headers:{Authorization:'Bearer outra.jwt.token'},retries:0})).rejects.toThrow();expect(handler).not.toHaveBeenCalled();expect(localStorage.getItem('token')).toBe('atual.jwt.token');}finally{window.removeEventListener('auth:expired',handler)}
 });
});
