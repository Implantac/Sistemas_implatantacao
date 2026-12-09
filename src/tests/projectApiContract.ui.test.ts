import { afterEach, describe, expect, it, vi } from 'vitest';
import { api } from '../services/api';

describe('contrato HTTP de projetos', () => {
 afterEach(() => vi.unstubAllGlobals());
 it('extrai o projeto da resposta real e mantém o gerente ao enviar', async () => {
   const fetchMock=vi.fn().mockResolvedValue(new Response(JSON.stringify({success:true,data:{id:'project-1',managerId:'manager-1'}}),{status:201,headers:{'Content-Type':'application/json'}}));
   vi.stubGlobal('fetch',fetchMock);
   const project=await api.projects.create({name:'Projeto',managerId:'manager-1',manager:{id:'manager-1'}} as any);
   expect(project.id).toBe('project-1');
   expect(JSON.parse(fetchMock.mock.calls[0][1].body).managerId).toBe('manager-1');
 });
 it('exibe mensagem do servidor em caso de conflito', async () => {
   vi.stubGlobal('fetch',vi.fn().mockResolvedValue(new Response(JSON.stringify({success:false,message:'Vínculo inválido'}),{status:409})));
   await expect(api.projects.update('project-1',{managerId:'other'})).rejects.toThrow('Vínculo inválido');
 });
});
