import React from 'react';
import {act,cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {AuthProvider,useAuth} from '../contexts/AuthContext';
import {AuthVerificationError} from '../lib/authSession';
import App from '../App';
const m=vi.hoisted(()=>({me:vi.fn(),logout:vi.fn()}));
vi.mock('../services/api',()=>({api:{auth:{me:m.me,logout:m.logout},platform:{getTenantAccess:vi.fn()}}}));
let auth:ReturnType<typeof useAuth>;
const Probe=()=>{auth=useAuth();return <div><p>{auth.user?.name || 'sem dados autenticados'}</p><p>{auth.sessionUnavailable?'indisponível':'não indisponível'}</p><button onClick={()=>void auth.retrySession()}>Reverificar</button></div>};
const user={id:'user',name:'Pessoa',email:'a@example.invalid',role:'consultant',organizationId:'org',isActive:true};
beforeEach(()=>{localStorage.clear();vi.clearAllMocks();m.logout.mockResolvedValue(undefined);localStorage.setItem('token','token-ficticio');localStorage.setItem('authUser',JSON.stringify(user));localStorage.setItem('orgId','org')});
afterEach(()=>{cleanup();localStorage.clear()});
describe('restauração de sessão indisponível',()=>{
 it.each([new TypeError('rede'),new AuthVerificationError(503),new AuthVerificationError(403),new Error('resposta inválida')])('não confia em cache nem apaga token diante de %s',async error=>{
  m.me.mockRejectedValue(error);render(<AuthProvider><Probe/></AuthProvider>);
  expect(await screen.findByText('indisponível')).toBeInTheDocument();expect(screen.getByText('sem dados autenticados')).toBeInTheDocument();expect(localStorage.getItem('token')).toBe('token-ficticio');expect(localStorage.getItem('authUser')).toBeNull();expect(localStorage.getItem('orgId')).toBeNull();
 });
 it('limpa credencial rejeitada com 401',async()=>{
  m.me.mockRejectedValue(new AuthVerificationError(401));render(<AuthProvider><Probe/></AuthProvider>);
  await waitFor(()=>expect(localStorage.getItem('token')).toBeNull());expect(screen.getByText('sem dados autenticados')).toBeInTheDocument();expect(auth.sessionUnavailable).toBe(false);
 });
 it('tenta novamente e só restaura após confirmação',async()=>{
  m.me.mockRejectedValueOnce(new TypeError('rede')).mockResolvedValueOnce(user);render(<AuthProvider><Probe/></AuthProvider>);
  await screen.findByText('indisponível');fireEvent.click(screen.getByText('Reverificar'));expect(await screen.findByText('Pessoa')).toBeInTheDocument();expect(auth.sessionUnavailable).toBe(false);
 });
 it('mostra bloqueio explícito no App e permite sair localmente',async()=>{
  m.me.mockRejectedValue(new TypeError('rede'));render(<AuthProvider><App/></AuthProvider>);
  expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível verificar sua sessão');expect(screen.queryByText('Dashboard temporariamente indisponível')).not.toBeInTheDocument();
  await act(async()=>{fireEvent.click(screen.getByRole('button',{name:'Sair e usar outra conta'}))});expect(localStorage.getItem('token')).toBeNull();expect(screen.queryByText('Não foi possível verificar sua sessão')).not.toBeInTheDocument();
 });
});
