import React from 'react';
import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import {DataProvider,useData} from '../contexts/DataContext';
import {NotificationCenter} from '../components/dashboard/NotificationCenter';
const m=vi.hoisted(()=>({visits:vi.fn(),notifications:vi.fn(),others:vi.fn()}));
vi.mock('../services/api',()=>({api:{
 companies:{getAll:m.others},users:{getAll:m.others},projects:{getAll:m.others},tasks:{getAll:m.others},risks:{getAll:m.others},messages:{getAll:m.others},trainingModules:{getAll:m.others},feedbacks:{getAll:m.others},auditLogs:{getAll:m.others},
 visits:{getAll:m.visits},notifications:{getAll:m.notifications}
}}));
const Status=()=>{const {visitsLoadError,notificationsLoadError,refreshData}=useData();return <div><span>{visitsLoadError?'Visitas falharam':'Visitas disponíveis'}</span><span>{notificationsLoadError?'Notificações falharam':'Notificações disponíveis'}</span><button onClick={()=>void refreshData()}>Recarregar dados</button><NotificationCenter/></div>};
describe('disponibilidade dos dados',()=>{
 beforeEach(()=>{vi.clearAllMocks();localStorage.setItem('authToken','a'.repeat(40));m.others.mockResolvedValue([]);});
 afterEach(()=>{cleanup();localStorage.clear();});
 it('indica falhas sem declarar caixa vazia e recupera ao recarregar',async()=>{
  m.visits.mockRejectedValueOnce(new Error('403')).mockResolvedValue([]);
  m.notifications.mockRejectedValueOnce(new Error('rede')).mockResolvedValue([]);
  render(<DataProvider><Status/></DataProvider>);
  expect(await screen.findByText('Visitas falharam')).toBeInTheDocument();
  expect(screen.getByText('Notificações falharam')).toBeInTheDocument();
  const bell=screen.getByRole('button',{name:''});fireEvent.click(bell);
  expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível carregar as notificações');
  expect(screen.queryByText('Nenhuma notificação')).not.toBeInTheDocument();
  fireEvent.click(screen.getByText('Recarregar dados'));
  await waitFor(()=>expect(screen.getByText('Notificações disponíveis')).toBeInTheDocument());
  expect(screen.getByText('Visitas disponíveis')).toBeInTheDocument();
  expect(screen.getByText('Nenhuma notificação')).toBeInTheDocument();
 });
});
