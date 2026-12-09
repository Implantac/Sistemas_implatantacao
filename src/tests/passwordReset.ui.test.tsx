import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, cleanup } from '@testing-library/react';
import { Login } from '../components/auth/Login';

const applyPasswordReset = vi.fn();
vi.mock('../contexts/AuthContext', () => ({
  useAuth: () => ({ signIn: vi.fn(), resetPassword: vi.fn(), applyPasswordReset }),
}));

describe('Redefinição de senha', () => {
  beforeEach(() => {
    cleanup();
    applyPasswordReset.mockReset();
    window.history.replaceState(null, '', '/reset-password?resetToken=token-de-teste');
  });

  const fillForm = () => {
    fireEvent.change(screen.getByLabelText('Nova senha'), { target: { value: 'senha-teste-123' } });
    fireEvent.change(screen.getByLabelText('Confirmar nova senha'), { target: { value: 'senha-teste-123' } });
  };

  it('mostra sucesso apenas após confirmação da API', async () => {
    applyPasswordReset.mockResolvedValue(undefined);
    render(<Login />);
    fillForm();
    fireEvent.submit(screen.getByLabelText('Nova senha').closest('form')!);
    await waitFor(() => expect(applyPasswordReset).toHaveBeenCalledWith('token-de-teste', 'senha-teste-123'));
    expect(await screen.findByText(/Senha redefinida com sucesso/)).toBeInTheDocument();
    expect(window.location.search).not.toContain('resetToken');
  });

  it('não mostra sucesso quando a API rejeita o token', async () => {
    applyPasswordReset.mockRejectedValue(new Error('Token invalido ou expirado'));
    render(<Login />);
    fillForm();
    fireEvent.submit(screen.getByLabelText('Nova senha').closest('form')!);
    expect(await screen.findByText('Token invalido ou expirado')).toBeInTheDocument();
    expect(screen.queryByText(/Senha redefinida com sucesso/)).not.toBeInTheDocument();
  });
});
