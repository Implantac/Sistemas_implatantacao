import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ProjectExecutionWorkspaceView } from '../components/projects/ProjectExecutionWorkspace';
const mock=vi.hoisted(()=>({workspace:vi.fn(),assignees:vi.fn(),update:vi.fn()}));
vi.mock('../hooks/useTenantContext',()=>({useTenantContext:()=>({organizationId:''})}));
vi.mock('../services/api',()=>({api:{platform:{getProjectWorkspace:mock.workspace,getProjectTaskAssignees:mock.assignees,updateProjectTaskExecution:mock.update}}}));
const state={project:{id:'p',name:'Projeto',status:'in_progress',progress:0},phases:[],checklist:[],trainings:[],comments:[],history:[],tasks:[{id:'t1',title:'Configurar',description:'',status:'pending',priority:'medium',projectId:'p',progress:0,assigneeId:null}]};
describe('responsável de tarefa no workspace',()=>{
 beforeEach(()=>{cleanup();vi.clearAllMocks();mock.workspace.mockResolvedValue(state);mock.assignees.mockResolvedValue([{id:'u1',name:'Ana'}]);});
 it('envia a escolha e apresenta o responsável confirmado pela API',async()=>{
   mock.update.mockResolvedValue({...state,tasks:[{...state.tasks[0],assigneeId:'u1',assigneeName:'Ana'}]});
   render(<ProjectExecutionWorkspaceView projectId="p"/>);
   const select=await screen.findByLabelText('Responsável: Configurar');
   await waitFor(()=>expect(select).toBeEnabled()); fireEvent.change(select,{target:{value:'u1'}});
   await waitFor(()=>expect(mock.update).toHaveBeenCalledWith('t1',{assigneeId:'u1'}));
   await waitFor(()=>expect(select).toHaveValue('u1'));
 });
 it('não confirma alteração se o servidor a recusar',async()=>{
   mock.update.mockRejectedValue(new Error('Responsável sem acesso ao projeto'));
   render(<ProjectExecutionWorkspaceView projectId="p"/>);
   const select=await screen.findByLabelText('Responsável: Configurar');
   await waitFor(()=>expect(select).toBeEnabled()); fireEvent.change(select,{target:{value:'u1'}});
   expect(await screen.findByRole('alert')).toHaveTextContent('Responsável sem acesso'); expect(select).toHaveValue('');
 });
});
