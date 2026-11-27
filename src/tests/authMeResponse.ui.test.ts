import {afterEach,describe,expect,it,vi} from 'vitest';
import {api} from '../services/api';import {AuthVerificationError} from '../lib/authSession';
afterEach(()=>vi.restoreAllMocks());
describe('resposta da verificação de sessão',()=>{
 it('preserva o código HTTP de rejeição para decisão do contexto',async()=>{
  vi.spyOn(globalThis,'fetch').mockResolvedValue(new Response('{}',{status:401}));await expect(api.auth.me('jwt.ficticio.token')).rejects.toMatchObject({status:401});
 });
 it.each([null,{}, {data:{id:'x'}},{success:false,data:{id:'x',name:'a',email:'a',role:'consultant',organizationId:'org',isActive:true}}, {data:{id:'x',name:'a',email:'a',role:'consultant',organizationId:'org',isActive:false}}])('recusa identidade malformada ou inativa: %o',async body=>{
  vi.spyOn(globalThis,'fetch').mockResolvedValue(new Response(JSON.stringify(body),{status:200}));await expect(api.auth.me('jwt.ficticio.token')).rejects.toThrow('Resposta de identidade inválida');
 });
 it('aceita identidade válida',async()=>{
  const user={id:'x',name:'a',email:'a',role:'consultant',organizationId:'org',isActive:true};vi.spyOn(globalThis,'fetch').mockResolvedValue(new Response(JSON.stringify({success:true,data:user}),{status:200}));await expect(api.auth.me('jwt.ficticio.token')).resolves.toEqual(user);
 });
 it('classifica HTTP 503 como indisponibilidade',async()=>{
  vi.spyOn(globalThis,'fetch').mockResolvedValue(new Response('{}',{status:503}));await expect(api.auth.me('jwt.ficticio.token')).rejects.toBeInstanceOf(AuthVerificationError);
 });
});
