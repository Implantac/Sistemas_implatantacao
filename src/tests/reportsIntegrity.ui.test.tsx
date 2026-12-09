import React from 'react';
import {afterEach,describe,expect,it,vi} from 'vitest';
import {cleanup,render,screen} from '@testing-library/react';
import {Reports} from '../components/reports/Reports';
import {Analytics} from '../components/analytics/Analytics';
afterEach(()=>{cleanup();vi.unstubAllGlobals()});
describe('contenção de relatórios e métricas não validados',()=>{
 it('não carrega recursos inexistentes nem oferece geração para administrador',()=>{
  const f=vi.fn();vi.stubGlobal('fetch',f);render(<Reports userRole="admin_saas"/>);
  expect(screen.getByRole('status')).toHaveTextContent('temporariamente indisponíveis');expect(screen.queryByRole('button',{name:/gerar/i})).not.toBeInTheDocument();expect(f).not.toHaveBeenCalled();
 });
 it('informa restrição para gestor sem buscar dados',()=>{
  const f=vi.fn();vi.stubGlobal('fetch',f);render(<Reports userRole="project_manager"/>);
  expect(screen.getByText(/restritos a administradores e ao perfil financeiro/)).toBeInTheDocument();expect(f).not.toHaveBeenCalled();
 });
 it('não apresenta crescimento inventado para administrador',()=>{
  render(<Analytics userRole="admin_saas"/>);expect(screen.getByRole('status')).toHaveTextContent('temporariamente indisponível');
  expect(screen.queryByText(/desde o mês passado/)).not.toBeInTheDocument();
 });
});
