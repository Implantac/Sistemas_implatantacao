import {afterEach,describe,expect,it,vi} from 'vitest';
import {api} from '../services/api';

const collections = [
 ['empresas',()=>api.companies.getAll()],['usuários',()=>api.users.getAll()],
 ['projetos',()=>api.projects.getAll()],['tarefas',()=>api.tasks.getAll()],
 ['riscos',()=>api.risks.getAll()],['mensagens',()=>api.messages.getAll()],
 ['treinamentos',()=>api.trainingModules.getAll()],['feedbacks',()=>api.feedbacks.getAll()],
 ['visitas',()=>api.visits.getAll()],['notificações',()=>api.notifications.getAll()],
] as const;

describe('respostas das coleções compartilhadas',()=>{
 afterEach(()=>{vi.restoreAllMocks();localStorage.clear()});
 it.each(collections)('%s aceita lista vazia real',async(_label,get)=>{
  vi.spyOn(globalThis,'fetch').mockResolvedValue(new Response(JSON.stringify({data:[]}),{status:200}));
  expect(await get()).toEqual([]);
 });
 it.each(collections)('%s não converte resposta nula em lista vazia',async(_label,get)=>{
  vi.spyOn(globalThis,'fetch').mockResolvedValue(new Response('null',{status:200}));
  await expect(get()).rejects.toThrow('Resposta de lista inválida');
 });
 it.each(collections)('%s rejeita falha explícita mesmo com HTTP 200',async(_label,get)=>{
  vi.spyOn(globalThis,'fetch').mockResolvedValue(new Response(JSON.stringify({success:false,data:[]}),{status:200}));
  await expect(get()).rejects.toThrow('Não foi possível carregar a lista');
 });
 it.each(collections)('%s sinaliza recusa HTTP',async(_label,get)=>{
  vi.spyOn(globalThis,'fetch').mockResolvedValue(new Response('{}',{status:403}));
  await expect(get()).rejects.toThrow();
 });
});
