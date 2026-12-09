import React from 'react';
import {beforeEach,describe,expect,it,vi} from 'vitest';
import {act,cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import {SupportTicketQueueContent} from '../components/platform/SupportTicketQueue';
const m=vi.hoisted(()=>({tickets:vi.fn(),clients:vi.fn(),products:vi.fn(),articles:vi.fn(),catalog:vi.fn(),interactions:vi.fn(),add:vi.fn()}));
vi.mock('../services/api',()=>({api:{platform:{getSupportTickets:m.tickets,getClients:m.clients,getProducts:m.products,getKnowledgeArticles:m.articles,getSupportIntakeCatalog:m.catalog,getTicketInteractions:m.interactions,addTicketInteraction:m.add}}}));
vi.mock('../contexts/DataContext',()=>({useData:()=>({users:[]})}));
vi.mock('../contexts/ToastContext',()=>({useToast:()=>({showSuccess:vi.fn(),showError:vi.fn()})}));
vi.mock('../components/platform/DevFirePanel',()=>({DevFirePanel:()=>null}));
vi.mock('../components/platform/SupportEscalationPanel',()=>({SupportEscalationPanel:()=>null}));
const t={id:'t1',title:'Chamado legítimo',organizationId:'org',status:'triage',priority:'medium',category:'geral',metadata:{}};
describe('disponibilidade da fila de suporte',()=>{
 beforeEach(()=>{cleanup();vi.resetAllMocks();m.tickets.mockResolvedValue([t]);m.clients.mockResolvedValue([]);m.products.mockResolvedValue([]);m.articles.mockResolvedValue([]);m.interactions.mockResolvedValue([]);m.catalog.mockRejectedValue(new Error('403'))});
 it('mostra a fila quando catálogos falham e impede abertura sem vínculos',async()=>{
  m.clients.mockRejectedValue(new Error('403'));m.products.mockRejectedValue(new Error('403'));
  render(<SupportTicketQueueContent organizationId="org"/>);
  expect(await screen.findByRole('button',{name:/Chamado legítimo/})).toBeInTheDocument();
  expect(screen.getByText(/Clientes ou produtos indisponíveis/)).toBeInTheDocument();
  expect(screen.getByRole('button',{name:'Abrir chamado'})).toBeDisabled();
  expect(screen.queryByText(/Nenhum chamado encontrado/)).not.toBeInTheDocument();
 });
 it('não apresenta zero ou vazio como resultado de falha da fila',async()=>{
  m.tickets.mockRejectedValue(new Error('offline'));render(<SupportTicketQueueContent organizationId="org"/>);
  expect(await screen.findByText(/Não foi possível carregar a fila/)).toBeInTheDocument();
  expect(screen.queryByText(/Nenhum chamado encontrado/)).not.toBeInTheDocument();
  expect(screen.getByText('Abertos').parentElement).toHaveTextContent('—');expect(screen.getByRole('button',{name:'Abrir chamado'})).toBeDisabled();
 });
 it('usa catálogo reduzido e mantém indicação de módulos indisponíveis',async()=>{
  m.clients.mockRejectedValue(new Error('403'));m.products.mockRejectedValue(new Error('403'));
  m.catalog.mockImplementation(async (_org:string, kind:string)=>kind==='clients'?[{id:'c1',name:'Cliente teste'}]:[{id:'p1',name:'Produto teste'}]);
  render(<SupportTicketQueueContent organizationId="org"/>);
  expect(await screen.findByText(/Catálogo reduzido de atendimento/)).toBeInTheDocument();
  expect(screen.getByRole('button',{name:'Abrir chamado'})).toBeEnabled();
  expect(screen.getByRole('option',{name:'Cliente teste'})).toBeInTheDocument();
  expect(screen.getByRole('option',{name:'Produto teste'})).toBeInTheDocument();
 });

 it('descarta catálogo que terminou depois da troca de organização',async()=>{
  m.clients.mockRejectedValue(new Error('403'));m.products.mockRejectedValue(new Error('403'));
  let resolveOld!:(items:Array<{id:string;name:string}>)=>void;
  const old=new Promise<Array<{id:string;name:string}>>(resolve=>{resolveOld=resolve});
  m.catalog.mockImplementation((org:string,kind:string)=>org==='antiga'?old:Promise.resolve([{id:kind,name:kind==='clients'?'Cliente novo':'Produto novo'}]));
  const {rerender}=render(<SupportTicketQueueContent organizationId="antiga"/>);
  await waitFor(()=>expect(m.catalog).toHaveBeenCalledWith('antiga','clients'));
  rerender(<SupportTicketQueueContent organizationId="nova"/>);
  expect(await screen.findByRole('option',{name:'Cliente novo'})).toBeInTheDocument();
  resolveOld([{id:'antigo',name:'Cliente antigo'}]);
  await new Promise(resolve=>setTimeout(resolve,10));
  expect(screen.queryByRole('option',{name:'Cliente antigo'})).not.toBeInTheDocument();
  expect(screen.getByRole('option',{name:'Cliente novo'})).toBeInTheDocument();
 });

 it('descarta histórico atrasado ao trocar de chamado e ao voltar',async()=>{
  const second={...t,id:'t2',title:'Segundo chamado'}; m.tickets.mockResolvedValue([t,second]);
  let resolveOld!:(value:unknown[])=>void;
  const old=new Promise<unknown[]>(resolve=>{resolveOld=resolve});
  m.interactions.mockImplementationOnce(()=>old).mockResolvedValueOnce([{id:'b',content:'Histórico do segundo',createdAt:'2026-01-01'}]).mockResolvedValueOnce([{id:'a2',content:'Histórico atualizado do primeiro',createdAt:'2026-01-01'}]);
  render(<SupportTicketQueueContent organizationId="org"/>);
  await waitFor(()=>expect(m.interactions).toHaveBeenCalledWith('t1'));
  fireEvent.click(screen.getByRole('button',{name:/Segundo chamado/}));
  expect(await screen.findByText('Histórico do segundo')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button',{name:/Chamado legítimo/}));
  expect(await screen.findByText('Histórico atualizado do primeiro')).toBeInTheDocument();
  await act(async()=>{resolveOld([{id:'old',content:'Histórico antigo',createdAt:'2026-01-01'}]);await old});
  expect(screen.queryByText('Histórico antigo')).not.toBeInTheDocument();
  expect(screen.queryByText('Histórico do segundo')).not.toBeInTheDocument();
  expect(screen.getByText('Histórico atualizado do primeiro')).toBeInTheDocument();
 });
 it('distingue falha do histórico de uma lista vazia e permite tentar novamente',async()=>{
  m.interactions.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce([{id:'i',content:'Histórico recuperado',createdAt:'2026-01-01'}]);
  render(<SupportTicketQueueContent organizationId="org"/>);
  expect(await screen.findByText(/Não foi possível carregar o histórico/)).toBeInTheDocument();
  expect(screen.queryByText('Nenhuma interação registrada.')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button',{name:'Tentar novamente'}));
  expect(await screen.findByText('Histórico recuperado')).toBeInTheDocument();
 });

 it('não insere no chamado selecionado uma interação concluída após a troca',async()=>{
  m.tickets.mockResolvedValue([t,{...t,id:'t2',title:'Segundo chamado'}]);
  let finish!:(value:unknown)=>void;const pending=new Promise(resolve=>{finish=resolve});m.add.mockReturnValue(pending);
  m.interactions.mockImplementation(async(id:string)=>[{id:`history-${id}`,content:`Histórico ${id}`,createdAt:'2026-01-01'}]);
  render(<SupportTicketQueueContent organizationId="org"/>);
  expect(await screen.findByText('Histórico t1')).toBeInTheDocument();
  fireEvent.change(screen.getByPlaceholderText('Registrar interação'),{target:{value:'Comentário do primeiro'}});
  fireEvent.click(screen.getByRole('button',{name:'Registrar interação'}));
  await waitFor(()=>expect(m.add).toHaveBeenCalledWith('t1',expect.objectContaining({content:'Comentário do primeiro'})));
  fireEvent.click(screen.getByRole('button',{name:/Segundo chamado/}));
  expect(await screen.findByText('Histórico t2')).toBeInTheDocument();
  expect(screen.getByPlaceholderText('Registrar interação')).toHaveValue('');
  await act(async()=>{finish({id:'late',content:'Comentário do primeiro',createdAt:'2026-01-01'});await pending});
  expect(screen.queryByText('Comentário do primeiro')).not.toBeInTheDocument();
  expect(screen.getByText('Histórico t2')).toBeInTheDocument();
 });

});
