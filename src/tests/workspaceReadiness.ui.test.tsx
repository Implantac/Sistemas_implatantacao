import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { ProjectExecutionWorkspaceView } from '../components/projects/ProjectExecutionWorkspace';
const mock=vi.hoisted(()=>({workspace:vi.fn(),assignees:vi.fn()}));
vi.mock('../hooks/useTenantContext',()=>({useTenantContext:()=>({organizationId:''})}));
vi.mock('../services/api',()=>({api:{platform:{getProjectWorkspace:mock.workspace,getProjectTaskAssignees:mock.assignees}}}));
const state={project:{id:'p',name:'Projeto',status:'planning',progress:0},phases:[],checklist:[],trainings:[],comments:[],history:[],tasks:[]};
describe('leitura de prontidão da implantação',()=>{
 beforeEach(()=>{cleanup();mock.assignees.mockResolvedValue([]);});
 it('não declara aptidão sem checklist ou fases',async()=>{
  mock.workspace.mockResolvedValue(state);render(<ProjectExecutionWorkspaceView projectId="p"/>);
  expect(await screen.findByText(/Nenhum item de checklist cadastrado/)).toBeInTheDocument();expect(screen.queryByText(/Projeto apto/)).not.toBeInTheDocument();
 });
 it('checklist concluído sozinho não certifica homologação',async()=>{
  mock.workspace.mockResolvedValue({...state,checklist:[{id:'c',title:'Teste',isCompleted:true,isRequired:true}]});render(<ProjectExecutionWorkspaceView projectId="p"/>);
  expect(await screen.findByText(/Todos os itens de checklist estão concluídos/)).toHaveTextContent('Verifique também fases, tarefas, treinamentos e aceite');expect(screen.queryByText(/Projeto apto/)).not.toBeInTheDocument();
 });
});
