import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { DocumentCenterContent } from '../components/platform/DocumentCenter';

const mocks = vi.hoisted(() => ({ permissions: [] as string[], role: '' as string, documents: [] as any[], review: vi.fn(), history: vi.fn(), showError: vi.fn(), showSuccess: vi.fn() }));
vi.mock('../hooks/useTenantAccess', () => ({ useTenantAccess: () => ({ loading: false, role:mocks.role, hasPermission: (p: string) => mocks.permissions.includes('all') || mocks.permissions.includes(p) }) }));
vi.mock('../contexts/DataContext', () => ({ useData: () => ({ projects: [] }) }));
vi.mock('../contexts/ToastContext', () => ({ useToast: () => ({ showError: mocks.showError, showSuccess: mocks.showSuccess }) }));
vi.mock('../components/platform/DocumentGovernancePanel', () => ({ DocumentGovernancePanel: () => null }));
vi.mock('../services/api', () => ({ api: { platform: { getClients: vi.fn().mockResolvedValue([]), getDocuments: vi.fn(async () => mocks.documents), requestDocumentReview: mocks.review, getDocumentAcceptanceHistory: mocks.history } } }));

describe('permissões documentais na interface', () => {
  beforeEach(() => { cleanup(); mocks.permissions = []; mocks.role = ''; mocks.documents = [{ id:'d1', title:'Documento', category:'geral', fileName:'arquivo.txt', fileUrl:'https://example.test/file', versionNumber:1, isClientVisible:true, approvalStatus:'pending' }]; mocks.review.mockReset(); mocks.history.mockReset(); mocks.showError.mockReset(); mocks.showSuccess.mockReset(); });
  it('consultor pode enviar e alterar, mas não aprovar ou excluir', async () => {
    mocks.permissions = ['documents:view','documents:write'];
    render(<DocumentCenterContent organizationId="org" />);
    expect(await screen.findByText('Documento')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Enviar documento' })).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Aprovar' })).toBeDisabled();
    expect(screen.getByTitle('Sem permissão para excluir')).toBeDisabled();
  });
  it('sem permissão de escrita não apresenta envio ativo', async () => {
    mocks.permissions = ['documents:view'];
    render(<DocumentCenterContent organizationId="org" />);
    expect(await screen.findByText('Documento')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Enviar documento' })).toBeDisabled();
    expect(screen.getByText('Seu perfil não permite enviar ou alterar documentos.')).toBeInTheDocument();
  });
  it('gestor pode aprovar e excluir link', async () => {
    mocks.permissions = ['documents:view','documents:write','documents:approve','documents:delete'];
    render(<DocumentCenterContent organizationId="org" />);
    expect(await screen.findByText('Documento')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Aprovar' })).toBeEnabled();
    expect(screen.getByTitle('Excluir documento')).toBeEnabled();
  });
  it('solicita justificativa e apresenta conflito sem informar sucesso', async () => {
    mocks.permissions = ['documents:view','documents:write','documents:approve'];
    mocks.documents[0] = { ...mocks.documents[0], approvalStatus:'approved', clientApprovalStatus:'approved', clientApprovalVerified:true };
    mocks.review.mockRejectedValue(new Error('Reabra a fase primeiro'));
    render(<DocumentCenterContent organizationId="org" />);
    fireEvent.click(await screen.findByRole('button', { name: 'Solicitar revisão' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar revisão' }));
    expect(mocks.review).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText('Justificativa (10 a 1000 caracteres)'), {target:{value:'Corrigir dados do documento'}});
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar revisão' }));
    await waitFor(() => expect(mocks.showError).toHaveBeenCalledWith('Falha ao solicitar revisão', 'Reabra a fase primeiro'));
    expect(mocks.showSuccess).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Confirmar revisão' })).toBeInTheDocument();
  });
  it('exibe o histórico de aceite e a justificativa retornados pelo servidor', async () => {
    mocks.permissions = ['documents:view'];
    mocks.history.mockResolvedValue([{id:'e1',eventType:'review_requested',actorId:'u1',actorName:'Gestor',reason:'Corrigir documento',createdAt:'2026-11-17T12:00:00Z',snapshot:{title:'Documento'}}]);
    render(<DocumentCenterContent organizationId="org" />);
    fireEvent.click(await screen.findByRole('button', { name: 'Histórico de aceite' }));
    expect(await screen.findByText('Justificativa: Corrigir documento')).toBeInTheDocument();
  });

  it('informa que consultor precisa escolher um projeto atribuído', async () => {
    mocks.role='consultor'; mocks.permissions=['documents:view','documents:write'];
    render(<DocumentCenterContent organizationId="org" />);
    expect(await screen.findByText(/A central mostra somente documentos de projetos atribuídos/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button',{name:'Enviar documento'}));
    expect(mocks.showError).toHaveBeenCalledWith('Projeto obrigatório','Selecione um projeto atribuído para enviar documentos.');
  });

});
