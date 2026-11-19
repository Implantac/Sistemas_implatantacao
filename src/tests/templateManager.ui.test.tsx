import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { TemplateManagerContent } from '../components/platform/TemplateManager';

const mocks = vi.hoisted(() => ({ create:vi.fn(), list:vi.fn(), methods:vi.fn(), showSuccess:vi.fn(), showError:vi.fn() }));
vi.mock('../contexts/ToastContext', () => ({ useToast: () => ({ showSuccess:mocks.showSuccess, showError:mocks.showError }) }));
vi.mock('../services/api', () => ({ api:{ platform:{ getTemplates:mocks.list,getMethodologies:mocks.methods,createTemplate:mocks.create } } }));
describe('criação de templates na interface', () => {
  beforeEach(() => { cleanup(); vi.clearAllMocks(); mocks.list.mockResolvedValue([]); mocks.methods.mockResolvedValue([]); });
  it('envia tarefas reais e mostra o erro sem alegar sucesso', async () => {
    mocks.create.mockRejectedValue(new Error('Tarefas duplicadas'));
    render(<TemplateManagerContent organizationId="org" userId="user" />);
    fireEvent.click(await screen.findByRole('button',{name:'Salvar template'}));
    await waitFor(() => expect(mocks.showError).toHaveBeenCalledWith('Falha ao criar template','Tarefas duplicadas'));
    expect(mocks.create.mock.calls[0][0].tasks.length).toBeGreaterThan(0);
    expect(mocks.showSuccess).not.toHaveBeenCalled();
  });
  it('apresenta template salvo somente após o retorno da API', async () => {
    mocks.create.mockResolvedValue({id:'t1',name:'Modelo salvo',category:'ERP',tasks:[{id:'task',title:'Atividade'}]});
    render(<TemplateManagerContent organizationId="org" userId="user" />);
    fireEvent.click(await screen.findByRole('button',{name:'Salvar template'}));
    await waitFor(() => expect(mocks.showSuccess).toHaveBeenCalled());
    expect(await screen.findByText('Modelo salvo')).toBeInTheDocument();
  });
});
