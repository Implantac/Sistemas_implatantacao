import React from 'react';
import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import {DataProvider} from '../contexts/DataContext';
import {AuditLogs} from '../components/audit/AuditLogs';
const m=vi.hoisted(()=>({other:vi.fn(),audit:vi.fn()}));
vi.mock('../services/api',()=>({api:{companies:{getAll:m.other},users:{getAll:m.other},projects:{getAll:m.other},tasks:{getAll:m.other},risks:{getAll:m.other},messages:{getAll:m.other},trainingModules:{getAll:m.other},feedbacks:{getAll:m.other},visits:{getAll:m.other},notifications:{getAll:m.other},auditLogs:{getAll:m.audit}}}));
describe('consulta de auditoria sob demanda',()=>{
 beforeEach(()=>{vi.clearAllMocks();localStorage.setItem('authToken','a'.repeat(40));m.other.mockResolvedValue([]);});
 afterEach(()=>{cleanup();localStorage.clear()});
 it('não consulta auditoria ao carregar dados comuns',async()=>{
  render(<DataProvider><div>Início</div></DataProvider>);await waitFor(()=>expect(m.other).toHaveBeenCalled());expect(m.audit).not.toHaveBeenCalled();
 });
 it('mostra erro e permite tentar novamente sem exibir zero registros falsamente',async()=>{
  m.audit.mockRejectedValueOnce(new Error('403')).mockResolvedValueOnce([]);
  render(<DataProvider><AuditLogs/></DataProvider>);
  expect(await screen.findByRole('alert')).toHaveTextContent('não tem permissão');expect(screen.queryByText('Exportar Logs')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button',{name:'Tentar novamente'}));
  expect(await screen.findByText('Exportar Logs')).toBeInTheDocument();expect(m.audit).toHaveBeenCalledTimes(2);
  expect(screen.getByText(/até 50 registros recentes/)).toBeInTheDocument();
 });
});
