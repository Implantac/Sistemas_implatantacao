import React from 'react';
import {act,cleanup,render,screen,waitFor} from '@testing-library/react';
import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {AuthProvider,useAuth} from '../contexts/AuthContext';
import {AuthVerificationError} from '../lib/authSession';
const m=vi.hoisted(()=>({me:vi.fn(),login:vi.fn(),logout:vi.fn()}));
vi.mock('../services/api',()=>({api:{auth:{me:m.me,login:m.login,logout:m.logout}}}));
let auth:ReturnType<typeof useAuth>;
const Probe=()=>{auth=useAuth();return <p>{auth.loading?'verificando':auth.user?.name || (auth.sessionUnavailable?'indisponível':'sem sessão')}</p>};
const user=(name:string)=>({id:name,name,email:`${name}@example.invalid`,role:'consultant',organizationId:'org',isActive:true});
const pending=<T,>()=>{let resolve!:(v:T)=>void,reject!:(e:unknown)=>void;const promise=new Promise<T>((a,b)=>{resolve=a;reject=b});return {promise,resolve,reject}};
const tokenEvent=()=>window.dispatchEvent(new StorageEvent('storage',{key:'token'}));
beforeEach(()=>{vi.resetAllMocks();localStorage.clear();m.logout.mockResolvedValue(undefined)});afterEach(()=>{cleanup();localStorage.clear()});
describe('alteração de sessão em outra aba',()=>{
 it('remove imediatamente identidade anterior e valida token da outra aba',async()=>{
  const d=pending<any>();localStorage.setItem('token','anterior');m.me.mockResolvedValueOnce(user('Antiga')).mockReturnValueOnce(d.promise);render(<AuthProvider><Probe/></AuthProvider>);await screen.findByText('Antiga');
  act(()=>{localStorage.setItem('token','nova');tokenEvent()});expect(screen.getByText('verificando')).toBeInTheDocument();expect(screen.queryByText('Antiga')).not.toBeInTheDocument();
  await act(async()=>{d.resolve(user('Nova'));await d.promise});expect(screen.getByText('Nova')).toBeInTheDocument();expect(m.me).toHaveBeenLastCalledWith('nova');
 });
 it('limpa a interface ao sair na outra aba',async()=>{
  localStorage.setItem('token','anterior');m.me.mockResolvedValue(user('Antiga'));render(<AuthProvider><Probe/></AuthProvider>);await screen.findByText('Antiga');
  act(()=>{localStorage.removeItem('token');tokenEvent()});expect(await screen.findByText('sem sessão')).toBeInTheDocument();expect(screen.queryByText('Antiga')).not.toBeInTheDocument();
 });
 it('não aceita resposta antiga mesmo antes da entrega do evento de outra aba',async()=>{
  const d=pending<any>();localStorage.setItem('token','anterior');m.me.mockReturnValue(d.promise);render(<AuthProvider><Probe/></AuthProvider>);await waitFor(()=>expect(m.me).toHaveBeenCalledOnce());
  localStorage.setItem('token','nova');await act(async()=>{d.resolve(user('Antiga'));await d.promise});expect(screen.queryByText('Antiga')).not.toBeInTheDocument();expect(screen.getByText('indisponível')).toBeInTheDocument();expect(localStorage.getItem('token')).toBe('nova');
 });
 it('não apaga novo token se uma rejeição 401 antiga chegar atrasada',async()=>{
  const d=pending<any>();localStorage.setItem('token','anterior');m.me.mockReturnValue(d.promise);render(<AuthProvider><Probe/></AuthProvider>);await waitFor(()=>expect(m.me).toHaveBeenCalledOnce());
  localStorage.setItem('token','nova');await act(async()=>{d.reject(new AuthVerificationError(401));try{await d.promise}catch{}});expect(localStorage.getItem('token')).toBe('nova');expect(screen.getByText('indisponível')).toBeInTheDocument();
 });
 it('não sobrescreve token de outra aba com resposta de login tardia',async()=>{
  const d=pending<any>();m.login.mockReturnValue(d.promise);render(<AuthProvider><Probe/></AuthProvider>);await screen.findByText('sem sessão');
  let login!:Promise<void>;act(()=>{login=auth.signIn('a@example.invalid','senha')});const result=login.catch(e=>e);localStorage.setItem('token','outra-aba');
  await act(async()=>{d.resolve({user:user('Antiga'),token:'login-antigo',organizationId:'org'});await d.promise});expect(await result).toBeInstanceOf(Error);expect(localStorage.getItem('token')).toBe('outra-aba');expect(screen.queryByText('Antiga')).not.toBeInTheDocument();
 });
 it('ignora alterações de armazenamento de sessão temporária',async()=>{
  localStorage.setItem('token','anterior');m.me.mockResolvedValue(user('Antiga'));render(<AuthProvider><Probe/></AuthProvider>);await screen.findByText('Antiga');
  act(()=>window.dispatchEvent(new StorageEvent('storage',{key:'token',storageArea:sessionStorage})));expect(m.me).toHaveBeenCalledOnce();expect(screen.getByText('Antiga')).toBeInTheDocument();
 });
});
