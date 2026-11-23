import React from 'react';
import {beforeEach,describe,expect,it,vi} from 'vitest';
import {cleanup,render,screen,waitFor} from '@testing-library/react';
import {PlatformVisitCenter} from '../components/platform/PlatformVisitCenter';
const m=vi.hoisted(()=>({role:'consultant',visits:vi.fn(),clients:vi.fn(),remove:vi.fn(),error:vi.fn()}));
vi.mock('../contexts/AuthContext',()=>({useAuth:()=>({user:{role:m.role}})}));
vi.mock('../contexts/DataContext',()=>({useData:()=>({projects:[],users:[]})}));
vi.mock('../contexts/ToastContext',()=>({useToast:()=>({showError:m.error,showSuccess:vi.fn()})}));
vi.mock('../components/platform/PlatformGuard',()=>({PlatformGuard:({children}:any)=>children({organizationId:'org'})}));
vi.mock('../services/api',()=>({api:{platform:{getVisits:m.visits,getClients:m.clients,deleteVisit:m.remove}}}));
describe('contenção provisória da central de visitas',()=>{
 beforeEach(()=>{cleanup();vi.clearAllMocks();m.visits.mockResolvedValue([]);m.clients.mockResolvedValue([]);});
 it('informa restrição sem consultar dados para consultor',()=>{
  m.role='consultant';render(<PlatformVisitCenter/>);
  expect(screen.getByText(/temporariamente restritas à gestão/)).toBeInTheDocument();expect(m.visits).not.toHaveBeenCalled();
 });
 it('distingue falha de rede de agenda vazia e permite recarregar',async()=>{
  m.role='project_manager';m.visits.mockRejectedValueOnce(new Error('rede')).mockResolvedValueOnce([]);render(<PlatformVisitCenter/>);
  expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível carregar as visitas');
  expect(screen.queryByText('Nenhuma visita registrada.')).not.toBeInTheDocument();
  const {fireEvent}=await import('@testing-library/react');fireEvent.click(screen.getByRole('button',{name:'Recarregar'}));
  expect(await screen.findByText('Nenhuma visita registrada.')).toBeInTheDocument();
 });
 it('avisa quando a visita contém evidências e não remove o registro da lista',async()=>{
  m.role='project_manager';m.visits.mockResolvedValue([{id:'v',title:'Visita A',clientName:'Cliente',status:'scheduled',scheduledDate:'2026-11-17T09:00:00',address:'Rua'}]);
  m.remove.mockRejectedValue(new Error('Esta visita possui histórico, comentários ou anexos e não pode ser excluída.'));
  const confirm=vi.spyOn(window,'confirm').mockReturnValue(true);render(<PlatformVisitCenter/>);
  const {fireEvent}=await import('@testing-library/react');fireEvent.click(await screen.findByRole('button',{name:'Excluir visita Visita A'}));
  await waitFor(()=>expect(m.error).toHaveBeenCalledWith('Falha ao excluir visita',expect.stringContaining('histórico')));
  expect(screen.getByText('Visita A')).toBeInTheDocument();confirm.mockRestore();
 });
 it('mostra agenda para gestor e deixa clara a criação indisponível',async()=>{
  m.role='project_manager';render(<PlatformVisitCenter/>);
  await waitFor(()=>expect(m.visits).toHaveBeenCalled());
  expect(screen.queryByRole('button',{name:/Registrar visita/})).not.toBeInTheDocument();
  expect(screen.getByText(/Criação nesta central temporariamente indisponível/)).toBeInTheDocument();
 });
});
