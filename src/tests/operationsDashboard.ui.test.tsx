import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { OperationsDashboardContent } from '../components/platform/OperationsDashboard';
const mock=vi.hoisted(()=>({get:vi.fn()}));
vi.mock('../services/api',()=>({api:{platform:{getDashboardMetrics:mock.get}}}));
vi.mock('../components/platform/ExecutiveControlTowerPanel',()=>({ExecutiveControlTowerPanel:()=> <div>BI gerencial</div>}));
vi.mock('../components/platform/NocOperationsPanel',()=>({NocOperationsPanel:()=> <div>NOC gerencial</div>}));
vi.mock('../components/platform/OperationalPlaybooksPanel',()=>({OperationalPlaybooksPanel:()=> <div>Playbooks gerenciais</div>}));
vi.mock('../components/platform/OperationalAutomationQueuePanel',()=>({OperationalAutomationQueuePanel:()=> <div>Automações gerenciais</div>}));
vi.mock('../components/projects/ProjectExecutionWorkspace',()=>({ProjectExecutionWorkspaceView:()=> <div>Workspace</div>}));
const data=(fullAccess:boolean)=>({fullAccess,activeProjects:1,delayedProjects:0,activeConsultants:1,scheduledTrainings:0,loggedHours:2,projectsNearGoLive:0,pendingChecklistItems:1,executiveProjects:[{projectId:'a',projectName:'Projeto atribuído',projectStatus:'in_progress',progressPercentual:10,delayedTasks:1,blockedTasks:1,pendingChecklistItems:1,scheduledTrainings:0}]});
describe('central de implantação',()=>{
 beforeEach(()=>{cleanup();mock.get.mockReset();});
 it('mostra apenas projetos permitidos e suas contagens, sem painéis gerenciais',async()=>{
  mock.get.mockResolvedValue(data(false));render(<OperationsDashboardContent organizationId="a"/>);
  expect(await screen.findByText('Projeto atribuído')).toBeInTheDocument();expect(screen.getByText(/Tarefas atrasadas: 1/)).toBeInTheDocument();
  expect(screen.queryByText('BI gerencial')).not.toBeInTheDocument();expect(screen.queryByText('NOC gerencial')).not.toBeInTheDocument();
 });
 it('apresenta erro em vez de dados zerados e permite tentar novamente',async()=>{
  mock.get.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(data(true));render(<OperationsDashboardContent organizationId="a"/>);
  expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível');expect(screen.queryByText('Projetos não encerrados')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button',{name:'Atualizar indicadores'}));expect(await screen.findByText('BI gerencial')).toBeInTheDocument();
 });
});
