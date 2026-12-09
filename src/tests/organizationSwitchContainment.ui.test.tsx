import React from 'react';
import {afterEach,describe,expect,it,vi} from 'vitest';
import {cleanup,render,screen,waitFor} from '@testing-library/react';
import {PlatformGuard} from '../components/platform/PlatformGuard';
import {useTenantContext} from '../hooks/useTenantContext';
const identity=(value:any)=>localStorage.setItem('authUser',JSON.stringify(value));
const Probe=()=>{const context=useTenantContext();return <span data-testid="org">{context.organizationId || 'indisponível'}</span>};
afterEach(()=>{cleanup();localStorage.clear()});
describe('isolamento do contexto de organização',()=>{
 it('não trata companyId como organizationId',async()=>{
  identity({id:'u',companyId:'11111111-1111-4111-8111-111111111111'});render(<Probe/>);
  await waitFor(()=>expect(screen.getByTestId('org')).toHaveTextContent('indisponível'));
 });
 it('usa organização explícita em vez da empresa legada',async()=>{
  identity({id:'u',organizationId:'22222222-2222-4222-8222-222222222222',companyId:'11111111-1111-4111-8111-111111111111'});render(<Probe/>);
  await waitFor(()=>expect(screen.getByTestId('org')).toHaveTextContent('22222222-2222-4222-8222-222222222222'));
 });
 it('não provisiona nem altera identidade local quando organização não está definida',async()=>{
  identity({id:'u',role:'admin_saas',companyId:'11111111-1111-4111-8111-111111111111'});
  const before=localStorage.getItem('authUser');const children=vi.fn(()=> <p>Conteúdo protegido</p>);
  render(<PlatformGuard title="Projetos" description="Descrição">{children}</PlatformGuard>);
  expect(await screen.findByRole('alert')).toHaveTextContent('Não é seguro ativar ou trocar');expect(children).not.toHaveBeenCalled();expect(localStorage.getItem('authUser')).toBe(before);expect(screen.queryByRole('button',{name:'Provisionar'})).not.toBeInTheDocument();
 });
 it('renderiza módulos quando há identidade e organização explícitas',async()=>{
  identity({id:'u',organizationId:'22222222-2222-4222-8222-222222222222'});
  render(<PlatformGuard title="Projetos" description="Descrição">{({organizationId})=><span>{organizationId}</span>}</PlatformGuard>);
  expect(await screen.findByText('22222222-2222-4222-8222-222222222222')).toBeInTheDocument();
 });
});
