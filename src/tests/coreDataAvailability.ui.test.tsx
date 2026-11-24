import React from 'react';
import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {act,cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import {DataProvider,useData} from '../contexts/DataContext';
import {DataAvailabilityNotice} from '../components/common/DataAvailabilityNotice';
const m=vi.hoisted(()=>({companies:vi.fn(),projects:vi.fn(),other:vi.fn()}));
vi.mock('../services/api',()=>({api:{
 companies:{getAll:m.companies},projects:{getAll:m.projects},users:{getAll:m.other},tasks:{getAll:m.other},risks:{getAll:m.other},messages:{getAll:m.other},trainingModules:{getAll:m.other},feedbacks:{getAll:m.other},visits:{getAll:m.other},notifications:{getAll:m.other},auditLogs:{getAll:m.other}
}}));
const View=()=>{const {projects,refreshData}=useData();return <><DataAvailabilityNotice/><span data-testid="projects">{projects.map(p=>p.name).join(',')}</span><button onClick={()=>void refreshData()}>Outra atualização</button></>};
describe('aviso de dados essenciais indisponíveis',()=>{
 beforeEach(()=>{vi.clearAllMocks();localStorage.setItem('authToken','a'.repeat(40));m.other.mockResolvedValue([]);m.companies.mockResolvedValue([]);m.projects.mockResolvedValue([])});
 afterEach(()=>{cleanup();localStorage.clear()});
 it('avisa falhas e resposta inválida, recuperando sem confundir listas vazias',async()=>{
  m.companies.mockRejectedValueOnce(new Error('403'));m.projects.mockResolvedValueOnce(null);
  render(<DataProvider><View/></DataProvider>);
  expect(await screen.findByRole('alert')).toHaveTextContent('Empresas, Projetos');
  expect(screen.getByRole('alert')).toHaveTextContent('não confirmam ausência de registros');
  fireEvent.click(screen.getByText('Tentar carregar novamente'));
  await waitFor(()=>expect(screen.queryByRole('alert')).not.toBeInTheDocument());
 });
 it('ignora respostas de carregamento anterior concluídas depois do mais recente',async()=>{
  let resolveFirst!: (value:any[])=>void;const delayed=new Promise<any[]>(resolve=>{resolveFirst=resolve});
  m.projects.mockReturnValueOnce(delayed).mockResolvedValueOnce([{id:'new',name:'Mais recente'}]);
  render(<DataProvider><View/></DataProvider>);
  await waitFor(()=>expect(m.projects).toHaveBeenCalledTimes(1));
  fireEvent.click(screen.getByText('Outra atualização'));
  await waitFor(()=>expect(screen.getByTestId('projects')).toHaveTextContent('Mais recente'));
  await act(async()=>{resolveFirst([{id:'old',name:'Antigo'}]);await delayed;});
  expect(screen.getByTestId('projects')).toHaveTextContent('Mais recente');
  expect(screen.getByTestId('projects')).not.toHaveTextContent('Antigo');
 });
});
