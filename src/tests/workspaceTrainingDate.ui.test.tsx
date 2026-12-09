import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ProjectExecutionWorkspaceView } from '../components/projects/ProjectExecutionWorkspace';
const mock=vi.hoisted(()=>({workspace:vi.fn(),assignees:vi.fn(),create:vi.fn()}));
vi.mock('../hooks/useTenantContext',()=>({useTenantContext:()=>({organizationId:''})}));
vi.mock('../services/api',()=>({api:{platform:{getProjectWorkspace:mock.workspace,getProjectTaskAssignees:mock.assignees,createProjectTraining:mock.create}}}));
const state={project:{id:'p',name:'Projeto',status:'planning',progress:0},phases:[{id:'f',name:'Planejamento',phaseOrder:0,status:'pending',progressPercentual:0}],checklist:[],trainings:[],comments:[],history:[],tasks:[]};
describe('treinamento no workspace',()=>{
 beforeEach(()=>{cleanup();vi.clearAllMocks();mock.workspace.mockResolvedValue(state);mock.assignees.mockResolvedValue([]);mock.create.mockResolvedValue(state)});
 it('exige data e esclarece que registro não cria compromisso',async()=>{
  render(<ProjectExecutionWorkspaceView projectId="p"/>);
  const name=await screen.findByPlaceholderText('Treinamento da fase');const button=screen.getByRole('button',{name:'Novo treinamento'});
  fireEvent.change(name,{target:{value:'Treinamento teste'}});expect(button).toBeDisabled();
  expect(screen.getByText(/Este registro não cria compromisso na agenda/)).toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Data do treinamento: Planejamento'),{target:{value:'2027-02-01'}});
  expect(button).toBeEnabled();fireEvent.click(button);
  await waitFor(()=>expect(mock.create).toHaveBeenCalledWith('p',{moduleName:'Treinamento teste',projectPhaseId:'f',trainingDate:'2027-02-01'}));
 });
 it('mostra a data civil sem deslocamento de fuso',async()=>{
  mock.workspace.mockResolvedValue({...state,trainings:[{id:'tr',projectPhaseId:'f',moduleName:'Treino existente',trainingDate:'2027-02-01T00:00:00.000Z',durationHours:1,status:'scheduled'}]});
  render(<ProjectExecutionWorkspaceView projectId="p"/>);
  expect(await screen.findByText(/01\/02\/2027 • 1h/)).toBeInTheDocument();
 });
 it('preserva os dados e avisa sobre resultado incerto após falha',async()=>{
  mock.create.mockRejectedValue(new Error('Falha de rede'));render(<ProjectExecutionWorkspaceView projectId="p"/>);
  fireEvent.change(await screen.findByPlaceholderText('Treinamento da fase'),{target:{value:'Treinamento teste'}});
  fireEvent.change(screen.getByLabelText('Data do treinamento: Planejamento'),{target:{value:'2027-02-01'}});
  fireEvent.click(screen.getByRole('button',{name:'Novo treinamento'}));
  expect(await screen.findByRole('alert')).toHaveTextContent('verifique se o registro foi criado antes de tentar novamente');
  expect(screen.getByPlaceholderText('Treinamento da fase')).toHaveValue('Treinamento teste');
  expect(screen.getByLabelText('Data do treinamento: Planejamento')).toHaveValue('2027-02-01');
 });
});
