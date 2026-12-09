import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ProjectManagement } from '../components/projects/ProjectManagement';

const mocks=vi.hoisted(()=>({add:vi.fn(),update:vi.fn(),refresh:vi.fn(),bootstrap:vi.fn(),templates:vi.fn(),success:vi.fn(),error:vi.fn(),info:vi.fn()}));
vi.mock('../contexts/DataContext',()=>({useData:()=>({projects:[],companies:[],addProject:mocks.add,updateProject:mocks.update,deleteProject:vi.fn(),refreshData:mocks.refresh})}));
vi.mock('../hooks/useTenantAccess',()=>({useTenantAccess:()=>({role:'admin'})}));
vi.mock('../hooks/useTenantContext',()=>({useTenantContext:()=>({organizationId:'org'})}));
vi.mock('../contexts/ToastContext',()=>({useToast:()=>({showSuccess:mocks.success,showError:mocks.error,showInfo:mocks.info})}));
vi.mock('../services/api',()=>({api:{platform:{getTemplates:mocks.templates,bootstrapProjectTemplate:mocks.bootstrap}}}));
vi.mock('../components/projects/ProjectForm',()=>({ProjectForm:({onSave}:any)=><button onClick={()=>onSave({name:'Projeto novo',companyId:'empresa',templateId:'template-1'})}>Salvar simulado</button>}));
vi.mock('../components/projects/ProjectExecutionWorkspace',()=>({ProjectExecutionWorkspaceView:()=>null}));
vi.mock('../components/projects/DevelopmentWorkspaceContainer',()=>({DevelopmentWorkspaceContainer:()=>null}));
describe('criação de projeto com template',()=>{
 beforeEach(()=>{cleanup();vi.clearAllMocks();mocks.templates.mockResolvedValue([]);mocks.add.mockResolvedValue({id:'projeto-1',name:'Projeto novo'});mocks.refresh.mockResolvedValue(undefined);});
 it('não atribui template antes da aplicação e informa projeto salvo quando aplicação falha',async()=>{
   mocks.bootstrap.mockRejectedValue(new Error('Projeto já possui estrutura'));
   render(<ProjectManagement userRole="admin_saas"/>);
   fireEvent.click(screen.getByRole('button',{name:'Novo Projeto'}));
   fireEvent.click(screen.getByRole('button',{name:'Salvar simulado'}));
   await waitFor(()=>expect(mocks.error).toHaveBeenCalledWith('Projeto salvo; template não confirmado',expect.stringContaining('Projeto já possui estrutura')));
   expect(mocks.add).toHaveBeenCalledOnce(); expect(mocks.add.mock.calls[0][0]).not.toHaveProperty('templateId');
   expect(mocks.bootstrap).toHaveBeenCalledWith('projeto-1','template-1');
   expect(mocks.success).not.toHaveBeenCalled(); expect(screen.queryByRole('button',{name:'Salvar simulado'})).not.toBeInTheDocument();
 });
 it('informa sucesso depois de aplicação confirmada',async()=>{
   mocks.bootstrap.mockResolvedValue({templateApplication:{state:'applied'}});
   render(<ProjectManagement userRole="admin_saas"/>);
   fireEvent.click(screen.getByRole('button',{name:'Novo Projeto'}));
   fireEvent.click(screen.getByRole('button',{name:'Salvar simulado'}));
   await waitFor(()=>expect(mocks.success).toHaveBeenCalledWith('Projeto salvo',expect.stringContaining('estrutura gerada')));
 });
});
