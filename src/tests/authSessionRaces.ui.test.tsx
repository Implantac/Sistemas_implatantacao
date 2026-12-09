import React from 'react';
import {act,cleanup,render,screen,waitFor} from '@testing-library/react';
import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {AuthProvider,useAuth} from '../contexts/AuthContext';
const m=vi.hoisted(()=>({me:vi.fn(),login:vi.fn(),logout:vi.fn()}));
vi.mock('../services/api',()=>({api:{auth:{me:m.me,login:m.login,logout:m.logout}}}));
let auth:ReturnType<typeof useAuth>;
const Probe=()=>{auth=useAuth();return <span>{auth.user?.name || 'sem sessão'}</span>};
const user=(name:string)=>({id:name,name,email:`${name}@example.invalid`,role:'consultant',organizationId:'org'});
const credentials=(name:string)=>({user:user(name),token:`token-${name}`,organizationId:'org'});
const deferred=<T,>()=>{let resolve!:(value:T)=>void, reject!:(reason?:unknown)=>void;const promise=new Promise<T>((a,b)=>{resolve=a;reject=b});return {promise,resolve,reject}};
beforeEach(()=>{vi.clearAllMocks();localStorage.clear();m.logout.mockResolvedValue(undefined)});
afterEach(()=>{cleanup();localStorage.clear()});
describe('concorrência de autenticação',()=>{
 it('não restaura sessão após logout',async()=>{
  const d=deferred<any>();localStorage.setItem('token','token-antigo');m.me.mockReturnValue(d.promise);render(<AuthProvider><Probe/></AuthProvider>);
  await waitFor(()=>expect(m.me).toHaveBeenCalledOnce());await act(async()=>{await auth.signOut()});
  await act(async()=>{d.resolve(user('antigo'));await d.promise});expect(screen.getByText('sem sessão')).toBeInTheDocument();expect(localStorage.getItem('token')).toBeNull();expect(localStorage.getItem('authUser')).toBeNull();
 });
 it('logout remoto atrasado não apaga novo login',async()=>{
  const d=deferred<void>();m.logout.mockReturnValue(d.promise);m.login.mockResolvedValue(credentials('novo'));localStorage.setItem('token','token-antigo');m.me.mockResolvedValue(user('antigo'));render(<AuthProvider><Probe/></AuthProvider>);await screen.findByText('antigo');
  let logout!:Promise<void>;act(()=>{logout=auth.signOut()});await act(async()=>{await auth.signIn('novo@example.invalid','senha')});expect(screen.getByText('novo')).toBeInTheDocument();
  await act(async()=>{d.resolve();await logout});expect(screen.getByText('novo')).toBeInTheDocument();expect(localStorage.getItem('token')).toBe('token-novo');
 });
 it('resposta de login antigo não sobrescreve login mais recente',async()=>{
  const d=deferred<any>();m.login.mockReturnValueOnce(d.promise).mockResolvedValueOnce(credentials('novo'));render(<AuthProvider><Probe/></AuthProvider>);
  let old!:Promise<void>;act(()=>{old=auth.signIn('antigo@example.invalid','senha')});const oldResult=old.catch(error=>error);
  await act(async()=>{await auth.signIn('novo@example.invalid','senha')});await act(async()=>{d.resolve(credentials('antigo'));await d.promise});expect(await oldResult).toBeInstanceOf(Error);
  expect(screen.getByText('novo')).toBeInTheDocument();expect(localStorage.getItem('token')).toBe('token-novo');
 });
 it('erro atrasado da restauração não remove login mais recente',async()=>{
  const d=deferred<any>();localStorage.setItem('token','token-antigo');m.me.mockReturnValue(d.promise);m.login.mockResolvedValue(credentials('novo'));render(<AuthProvider><Probe/></AuthProvider>);await waitFor(()=>expect(m.me).toHaveBeenCalledOnce());
  await act(async()=>{await auth.signIn('novo@example.invalid','senha')});await act(async()=>{d.reject(new Error('erro antigo'));try{await d.promise}catch{}});
  expect(screen.getByText('novo')).toBeInTheDocument();expect(localStorage.getItem('token')).toBe('token-novo');
 });
});
