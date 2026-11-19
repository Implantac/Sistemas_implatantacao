import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ProjectExecutionWorkspaceView } from '../components/projects/ProjectExecutionWorkspace';

const mocks = vi.hoisted(() => ({ getWorkspace: vi.fn(), reopen: vi.fn() }));
vi.mock('../hooks/useTenantContext', () => ({ useTenantContext: () => ({ organizationId: '' }) }));
vi.mock('../services/api', () => ({ api: { platform: { getProjectWorkspace: mocks.getWorkspace, getProjectTaskAssignees: vi.fn().mockResolvedValue([]), reopenProjectPhase: mocks.reopen } } }));

const workspace = {
  project: { id: 'project-1', name: 'Projeto teste', status: 'in_progress', progress: 50 },
  phases: [{ id: 'phase-1', name: 'Implantacao', phaseOrder: 1, status: 'completed', progressPercentual: 100, clientApprovalStatus: 'approved', guideSteps: [] }],
  checklist: [], trainings: [], comments: [], history: [], tasks: [],
};

describe('reabertura de fase na interface', () => {
  beforeEach(() => {
    cleanup();
    mocks.getWorkspace.mockReset().mockResolvedValue(workspace);
    mocks.reopen.mockReset();
  });

  it('exige justificativa e mostra o conflito da API sem indicar sucesso', async () => {
    mocks.reopen.mockRejectedValue(new Error('Existe fase posterior iniciada'));
    render(<ProjectExecutionWorkspaceView projectId="project-1" />);
    fireEvent.click(await screen.findByRole('button', { name: 'Reabrir fase' }));
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar reabertura' }));
    expect(screen.getByRole('alert')).toHaveTextContent('pelo menos 10 caracteres');
    expect(mocks.reopen).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText('Justificativa obrigatoria'), { target: { value: 'Corrigir dados do cliente' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar reabertura' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Existe fase posterior iniciada');
    expect(mocks.reopen).toHaveBeenCalledWith('phase-1', 'Corrigir dados do cliente');
    expect(screen.getByRole('button', { name: 'Confirmar reabertura' })).toBeInTheDocument();
  });

  it('fecha a confirmação após resposta positiva da API', async () => {
    mocks.reopen.mockResolvedValue({ ...workspace, phases: [{ ...workspace.phases[0], status: 'in_progress', clientApprovalStatus: 'pending', progressPercentual: 0 }] });
    render(<ProjectExecutionWorkspaceView projectId="project-1" />);
    fireEvent.click(await screen.findByRole('button', { name: 'Reabrir fase' }));
    fireEvent.change(screen.getByLabelText('Justificativa obrigatoria'), { target: { value: 'Corrigir dados do cliente' } });
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar reabertura' }));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Confirmar reabertura' })).not.toBeInTheDocument());
    expect(screen.queryByRole('button', { name: 'Reabrir fase' })).not.toBeInTheDocument();
  });
});
