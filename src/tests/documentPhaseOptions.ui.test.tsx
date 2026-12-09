import React from 'react';
import {beforeEach,describe,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import {DocumentCenterContent} from '../components/platform/DocumentCenter';
const m=vi.hoisted(()=>({workspace:vi.fn(),upload:vi.fn(),error:vi.fn()}));
vi.mock('../hooks/useTenantAccess',()=>({useTenantAccess:()=>({loading:false,role:'gestor',hasPermission:()=>true})}));
vi.mock('../contexts/DataContext',()=>({useData:()=>({projects:[{id:'p1',name:'Projeto 1'},{id:'p2',name:'Projeto 2'}]})}));
vi.mock('../contexts/ToastContext',()=>({useToast:()=>({showError:m.error,showSuccess:vi.fn()})}));
vi.mock('../components/platform/DocumentGovernancePanel',()=>({DocumentGovernancePanel:()=>null}));
vi.mock('../services/api',()=>({api:{platform:{getClients:vi.fn().mockResolvedValue([]),getDocuments:vi.fn().mockResolvedValue([]),getProjectWorkspace:m.workspace,uploadDocument:m.upload}}}));
function projectSelect(){return screen.getAllByRole('combobox')[1]}
describe('fases no envio documental',()=>{
 beforeEach(()=>{cleanup();vi.clearAllMocks();m.workspace.mockReset();m.upload.mockReset()});
 it('busca fases reais do projeto e elimina seleção anterior ao trocar',async()=>{
  m.workspace.mockImplementation((id:string)=>Promise.resolve({project:{id},phases:[{id:'phase-'+id,name:'Fase '+id}]}));
  render(<DocumentCenterContent organizationId="org"/>);fireEvent.change(projectSelect(),{target:{value:'p1'}});
  expect(await screen.findByRole('option',{name:'Fase p1'})).toBeInTheDocument();let phase=screen.getAllByRole('combobox')[2];fireEvent.change(phase,{target:{value:'phase-p1'}});
  fireEvent.change(projectSelect(),{target:{value:'p2'}});expect(await screen.findByRole('option',{name:'Fase p2'})).toBeInTheDocument();phase=screen.getAllByRole('combobox')[2];expect(phase).toHaveValue('');expect(screen.queryByRole('option',{name:'Fase p1'})).not.toBeInTheDocument();
 });
 it('não confunde erro de consulta com ausência de fases ou envia silenciosamente',async()=>{
  m.workspace.mockRejectedValue(new Error('offline'));render(<DocumentCenterContent organizationId="org"/>);fireEvent.change(projectSelect(),{target:{value:'p1'}});
  expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível carregar as fases');fireEvent.click(screen.getByRole('button',{name:'Enviar documento'}));expect(m.upload).not.toHaveBeenCalled();expect(m.error).toHaveBeenCalledWith('Fases indisponíveis',expect.any(String));
 });
 it('descarta resposta atrasada do projeto anterior',async()=>{
  let resolve!: (x:any)=>void;const delayed=new Promise(r=>{resolve=r});m.workspace.mockImplementation((id:string)=>id==='p1'?delayed:Promise.resolve({project:{id},phases:[{id:'phase-p2',name:'Fase p2'}]}));
  render(<DocumentCenterContent organizationId="org"/>);fireEvent.change(projectSelect(),{target:{value:'p1'}});fireEvent.change(projectSelect(),{target:{value:'p2'}});await screen.findByRole('option',{name:'Fase p2'});resolve({project:{id:'p1'},phases:[{id:'old',name:'Fase antiga'}]});
  await waitFor(()=>expect(screen.queryByRole('option',{name:'Fase antiga'})).not.toBeInTheDocument());
 });
});
