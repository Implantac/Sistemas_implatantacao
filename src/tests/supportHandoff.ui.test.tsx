import React from 'react';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import {cleanup, fireEvent, render, screen, waitFor} from '@testing-library/react';
import {SupportTicketQueueContent} from '../components/platform/SupportTicketQueue';
const mock=vi.hoisted(()=>({tickets:vi.fn(),handoff:vi.fn(),success:vi.fn(),error:vi.fn()}));
vi.mock('../services/api',()=>({api:{platform:{getSupportTickets:mock.tickets,getClients:vi.fn().mockResolvedValue([]),getProducts:vi.fn().mockResolvedValue([]),getKnowledgeArticles:vi.fn().mockResolvedValue([]),getTicketInteractions:vi.fn().mockResolvedValue([]),handoffSupportTicket:mock.handoff}}}));
vi.mock('../contexts/DataContext',()=>({useData:()=>({users:[]})}));
vi.mock('../contexts/ToastContext',()=>({useToast:()=>({showSuccess:mock.success,showError:mock.error})}));
vi.mock('../components/platform/DevFirePanel',()=>({DevFirePanel:()=>null}));
vi.mock('../components/platform/SupportEscalationPanel',()=>({SupportEscalationPanel:()=>null}));
const ticket={id:'ticket',organizationId:'org',title:'Chamado de teste',description:'',priority:'medium',status:'triage',category:'geral',productId:'product',createdAt:'2026-01-01',metadata:{}};
describe('encaminhamento ao desenvolvimento',()=>{
 beforeEach(()=>{cleanup();vi.clearAllMocks();});
 it('permite encaminhamento explícito sem sugestão automática e usa comando dedicado',async()=>{
  mock.tickets.mockResolvedValue([ticket]);mock.handoff.mockResolvedValue({ticketId:'ticket',backlogItemId:'item-1',status:'waiting_development',alreadyLinked:false});
  render(<SupportTicketQueueContent organizationId="org"/>);const button=await screen.findByRole('button',{name:/Encaminhar ao desenvolvimento/});fireEvent.click(button);
  await waitFor(()=>expect(mock.handoff).toHaveBeenCalledWith('ticket',undefined));expect(await screen.findByRole('button',{name:/Verificar vínculo com desenvolvimento/})).toBeInTheDocument();expect(mock.success).toHaveBeenCalledWith('Encaminhado ao desenvolvimento',expect.stringContaining('Nenhuma notificação externa'));
 });
 it('não confunde sugestão de triagem com encaminhamento realizado',async()=>{
  mock.tickets.mockResolvedValue([{...ticket,metadata:{aiTriage:{routeToDevelopment:true,confidence:0.7,reason:'Regra de teste'}}}]);render(<SupportTicketQueueContent organizationId="org"/>);
  expect(await screen.findByText('Triagem por regras')).toBeInTheDocument();
  const label=screen.getByText('Aguardando desenvolvimento',{selector:'p'});expect(label.parentElement).toHaveTextContent('0');
  expect(screen.getByText(/pontuação da regra \(não validada\)/)).toBeInTheDocument();
 });
 it('informa ausência de produto e impede o envio',async()=>{
  mock.tickets.mockResolvedValue([{...ticket,productId:null}]);render(<SupportTicketQueueContent organizationId="org"/>);
  expect(await screen.findByText('Este chamado não possui produto vinculado.')).toBeInTheDocument();expect(screen.getByRole('button',{name:/Encaminhar ao desenvolvimento/})).toBeDisabled();
 });
});
