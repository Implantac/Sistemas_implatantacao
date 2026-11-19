import { afterEach, describe, expect, it, vi } from 'vitest';
import { api } from '../services/api';
const json=(data:unknown,status=200)=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json'}});
describe('contrato HTTP de tarefas',()=>{
 afterEach(()=>vi.unstubAllGlobals());
 it('extrai envelope e preserva responsável real na criação',async()=>{
   const fetchMock=vi.fn().mockResolvedValue(json({success:true,data:{id:'task1',title:'Tarefa',projectId:'p1',assigneeId:'u1',assigneeName:'Ana',reporterId:'u2',reporterName:'Gestor'}},201));
   vi.stubGlobal('fetch',fetchMock);
   const task=await api.tasks.create({title:'Tarefa',projectId:'p1',assignee:{id:'u1'},reporter:{id:'u2'}} as any);
   expect(task.id).toBe('task1'); expect(task.assignee).toMatchObject({id:'u1',name:'Ana'}); expect(task.reporter).toMatchObject({id:'u2',name:'Gestor'});
   expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toMatchObject({assigneeId:'u1',reporterId:'u2'});
 });
 it('lê lista filtrada pelo projeto no envelope',async()=>{
   vi.stubGlobal('fetch',vi.fn().mockResolvedValue(json({success:true,data:[{id:'t1',title:'Tarefa',projectId:'p1'}]})));
   const tasks=await api.tasks.getByProject('p1'); expect(tasks).toHaveLength(1); expect(tasks[0].id).toBe('t1'); expect(tasks[0].assignee.name).toBe('Não atribuído');
 });
 it('apresenta mensagem de conflito do servidor',async()=>{
   vi.stubGlobal('fetch',vi.fn().mockResolvedValue(json({success:false,message:'Responsável sem acesso'},409)));
   await expect(api.tasks.update('t1',{title:'X'})).rejects.toThrow('Responsável sem acesso');
 });
});
