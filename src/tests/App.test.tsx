import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import App from '../App';
import { AuthProvider } from '../contexts/AuthContext';

describe('App', () => {
  it('renders the main application', () => {
    render(
      <AuthProvider>
        <App />
      </AuthProvider>
    );
    // Teste básico - verificar se o app renderiza sem erros
    expect(document.body).toBeInTheDocument();
  });
});
