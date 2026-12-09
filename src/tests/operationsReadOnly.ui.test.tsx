import React from 'react';
import {afterEach,describe,expect,it,vi} from 'vitest';
import {cleanup,render,screen} from '@testing-library/react';
import {AppointmentCenter} from '../components/platform/AppointmentCenter';
import {TimeLogsPanel} from '../components/platform/TimeLogsPanel';
const m=vi.hoisted(()=>({appointments:vi.fn(),hours:vi.fn()}));
vi.mock('../components/platform/PlatformGuard',()=>({PlatformGuard:({children}:any)=>children({organizationId:'org'})}));
vi.mock('../services/api',()=>({api:{platform:{getAppointments:m.appointments,getTimeLogs:m.hours}}}));
afterEach(()=>{cleanup();vi.resetAllMocks()});
describe('contenção provisória de agenda e horas',()=>{
 it('informa indisponibilidade de alterações e de verificação de conflitos, formatando data',async()=>{
  m.appointments.mockResolvedValue([{id:'a',type:'treinamento',appointmentDate:'2027-02-01',appointmentTime:'10:00',durationMinutes:60,status:'scheduled'}]);render(<AppointmentCenter/>);
  expect(await screen.findByText(/01\/02\/2027/)).toBeInTheDocument();expect(screen.getByText(/conflitos ainda não são verificados/)).toBeInTheDocument();expect(screen.queryByRole('button',{name:'Agendar'})).not.toBeInTheDocument();
 });
 it('não apresenta estado de aprovação nem ações não verificadas',async()=>{
  m.hours.mockResolvedValue([{id:'b',activityType:'implantacao',workDate:'2027-02-01T00:00:00Z',hours:1.5,description:'Teste'}]);render(<TimeLogsPanel/>);
  expect(await screen.findByText('Aprovação não verificada')).toBeInTheDocument();expect(screen.getByText(/não use esta lista para faturamento/)).toBeInTheDocument();expect(screen.queryByRole('button',{name:'Aprovar'})).not.toBeInTheDocument();
 });
 it('não confunde falha de acesso com lista vazia',async()=>{
  m.hours.mockRejectedValue(new Error('forbidden'));render(<TimeLogsPanel/>);expect(await screen.findByRole('alert')).toHaveTextContent('não tem acesso');expect(screen.queryByText('Nenhum lançamento encontrado.')).not.toBeInTheDocument();
 });
});
