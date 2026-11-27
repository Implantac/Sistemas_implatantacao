import React from 'react';
import {beforeEach,describe,expect,it,vi} from 'vitest';
import {cleanup,render,screen} from '@testing-library/react';
import {SupportTicketQueueContent} from '../components/platform/SupportTicketQueue';
const m=vi.hoisted(()=>({tickets:vi.fn(),clients:vi.fn(),products:vi.fn(),articles:vi.fn()}));
vi.mock('../services/api',()=>({api:{platform:{getSupportTickets:m.tickets,getClients:m.clients,getProducts:m.products,getKnowledgeArticles:m.articles,getTicketInteractions:vi.fn().mockResolvedValue([])}}}));
vi.mock('../contexts/DataContext',()=>({useData:()=>({users:[]})}));
vi.mock('../contexts/ToastContext',()=>({useToast:()=>({showSuccess:vi.fn(),showError:vi.fn()})}));
vi.mock('../components/platform/DevFirePanel',()=>({DevFirePanel:()=>null}));
vi.mock('../components/platform/SupportEscalationPanel',()=>({SupportEscalationPanel:()=>null}));
const t={id:'t1',title:'Chamado legítimo',organizationId:'org',status:'triage',priority:'medium',category:'geral',metadata:{}};
describe('disponibilidade da fila de suporte',()=>{
 beforeEach(()=>{cleanup();vi.resetAllMocks();m.tickets.mockResolvedValue([t]);m.clients.mockResolvedValue([]);m.products.mockResolvedValue([]);m.articles.mockResolvedValue([])});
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
});
