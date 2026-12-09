import React from 'react';
import {act,cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {HeaderNotifications} from '../components/layout/HeaderNotifications';
const m=vi.hoisted(()=>({get:vi.fn(),mark:vi.fn(),markAll:vi.fn(),older:vi.fn()}));
vi.mock('../services/api',()=>({api:{platform:{getNotifications:m.get,markNotificationAsRead:m.mark,markAllNotificationsAsRead:m.markAll,getOlderNotifications:m.older}}}));
const row={id:'1',title:'Aviso real',message:'Mensagem',isRead:false};
describe('notificações no cabeçalho ativo',()=>{
 beforeEach(()=>{vi.clearAllMocks();m.get.mockResolvedValue([])});afterEach(cleanup);
 it('não apresenta contagem simulada e consulta ao abrir',async()=>{
  m.get.mockResolvedValue([row]);render(<HeaderNotifications organizationId="org" userId="user"/>);
  expect(m.get).not.toHaveBeenCalled();expect(screen.queryByText('3')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button',{name:'Notificações'}));
  expect(await screen.findByText('Aviso real')).toBeInTheDocument();expect(screen.getByText(/50 por página/)).toBeInTheDocument();expect(screen.getByRole('button',{name:'Marcar Aviso real como lida'})).toBeInTheDocument();expect(m.get).toHaveBeenCalledWith('org');
 });
 it('exibe falha e permite nova tentativa sem afirmar que a lista está vazia',async()=>{
  m.get.mockRejectedValueOnce(new Error('rede')).mockResolvedValueOnce([]);
  render(<HeaderNotifications organizationId="org" userId="user"/>);fireEvent.click(screen.getByRole('button',{name:'Notificações'}));
  expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível');expect(screen.queryByText(/Nenhuma notificação/)).not.toBeInTheDocument();
  fireEvent.click(screen.getByText('Tentar novamente'));expect(await screen.findByText('Nenhuma notificação nesta consulta.')).toBeInTheDocument();
 });
 it('não confunde resposta malformada com lista vazia',async()=>{
  m.get.mockResolvedValue({});render(<HeaderNotifications organizationId="org" userId="user"/>);fireEvent.click(screen.getByRole('button',{name:'Notificações'}));expect(await screen.findByRole('alert')).toBeInTheDocument();
 });
 it('descarta resposta atrasada de outra organização',async()=>{
  let resolveOld!: (r:any)=>void;const old=new Promise(resolve=>{resolveOld=resolve});
  m.get.mockImplementation((org:string)=>org==='old'?old:Promise.resolve([{...row,id:'2',title:'Nova organização'}]));
  const v=render(<HeaderNotifications organizationId="old" userId="user"/>);fireEvent.click(screen.getByRole('button',{name:'Notificações'}));await waitFor(()=>expect(m.get).toHaveBeenCalledWith('old'));
  v.rerender(<HeaderNotifications organizationId="new" userId="user"/>);expect(await screen.findByText('Nova organização')).toBeInTheDocument();
  await act(async()=>{resolveOld([row]);await old});expect(screen.queryByText('Aviso real')).not.toBeInTheDocument();
 });
 it('não consulta sem identidade e indica indisponibilidade',async()=>{
  render(<HeaderNotifications organizationId=""/>);fireEvent.click(screen.getByRole('button',{name:'Notificações'}));expect(await screen.findByRole('alert')).toBeInTheDocument();expect(m.get).not.toHaveBeenCalled();
 });
 it('atualiza somente depois da confirmação do servidor e trava cliques repetidos',async()=>{
  let resolve!: (x:any)=>void;const writing=new Promise(resolveWrite=>{resolve=resolveWrite});m.get.mockResolvedValue([row]);m.mark.mockReturnValue(writing);
  render(<HeaderNotifications organizationId="org" userId="user"/>);fireEvent.click(screen.getByRole('button',{name:'Notificações'}));
  const button=await screen.findByRole('button',{name:'Marcar Aviso real como lida'});fireEvent.click(button);fireEvent.click(button);
  expect(m.mark).toHaveBeenCalledTimes(1);expect(screen.getByText('Não lida')).toBeInTheDocument();expect(button).toBeDisabled();
  await act(async()=>{resolve({...row,isRead:true});await writing});expect(screen.queryByText('Não lida')).not.toBeInTheDocument();
 });
 it('informa resultado incerto, preserva estado e exige atualizar antes de repetir',async()=>{
  m.get.mockResolvedValue([row]);m.mark.mockRejectedValue(new Error('rede'));render(<HeaderNotifications organizationId="org" userId="user"/>);fireEvent.click(screen.getByRole('button',{name:'Notificações'}));
  fireEvent.click(await screen.findByRole('button',{name:'Marcar Aviso real como lida'}));expect(await screen.findByRole('alert')).toHaveTextContent('pode ter sido salva');
  expect(screen.getByText('Não lida')).toBeInTheDocument();expect(screen.getByRole('button',{name:'Marcar Aviso real como lida'})).toBeDisabled();
  m.get.mockResolvedValue([{...row,isRead:true}]);fireEvent.click(screen.getByText('Atualizar lista'));await waitFor(()=>expect(screen.queryByText('Não lida')).not.toBeInTheDocument());
 });
 it('rejeita confirmação que não corresponde à notificação',async()=>{
  m.get.mockResolvedValue([row]);m.mark.mockResolvedValue({...row,id:'outro',isRead:true});render(<HeaderNotifications organizationId="org" userId="user"/>);fireEvent.click(screen.getByRole('button',{name:'Notificações'}));
  fireEvent.click(await screen.findByRole('button',{name:'Marcar Aviso real como lida'}));expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível confirmar');expect(screen.getByText('Não lida')).toBeInTheDocument();
 });
 it('ignora confirmação atrasada depois de trocar de organização',async()=>{
  let resolve!: (x:any)=>void;const writing=new Promise(r=>{resolve=r});m.get.mockImplementation((org:string)=>Promise.resolve(org==='org'?[row]:[{...row,title:'Outra organização'}]));m.mark.mockReturnValue(writing);
  const view=render(<HeaderNotifications organizationId="org" userId="user"/>);fireEvent.click(screen.getByRole('button',{name:'Notificações'}));fireEvent.click(await screen.findByRole('button',{name:'Marcar Aviso real como lida'}));
  view.rerender(<HeaderNotifications organizationId="nova" userId="user"/>);await screen.findByText('Outra organização');await act(async()=>{resolve({...row,isRead:true});await writing});expect(screen.getByText('Não lida')).toBeInTheDocument();
 });
 it('confirma o alcance de todas, evita duplicação e recarrega os dados reais',async()=>{
  let resolve!: (value:{updated:number})=>void;const writing=new Promise<{updated:number}>(r=>{resolve=r});
  m.get.mockResolvedValueOnce([row]).mockResolvedValueOnce([{...row,isRead:true}]);m.markAll.mockReturnValue(writing);
  render(<HeaderNotifications organizationId="org" userId="user"/>);fireEvent.click(screen.getByRole('button',{name:'Notificações'}));
  fireEvent.click(await screen.findByRole('button',{name:'Marcar todas como lidas'}));
  expect(screen.getByText(/inclusive as que não aparecem/)).toBeInTheDocument();expect(m.markAll).not.toHaveBeenCalled();
  const confirm=screen.getByRole('button',{name:'Confirmar leitura de todas'});fireEvent.click(confirm);fireEvent.click(confirm);
  expect(m.markAll).toHaveBeenCalledTimes(1);expect(m.markAll).toHaveBeenCalledWith('org');expect(screen.getByText('Não lida')).toBeInTheDocument();
  await act(async()=>{resolve({updated:3});await writing});await waitFor(()=>expect(m.get).toHaveBeenCalledTimes(2));await waitFor(()=>expect(screen.queryByText('Não lida')).not.toBeInTheDocument());
 });
 it('mantém resultado incerto após falha em leitura em lote',async()=>{
  m.get.mockResolvedValue([row]);m.markAll.mockRejectedValue(new Error('rede'));render(<HeaderNotifications organizationId="org" userId="user"/>);
  fireEvent.click(screen.getByRole('button',{name:'Notificações'}));fireEvent.click(await screen.findByRole('button',{name:'Marcar todas como lidas'}));fireEvent.click(screen.getByRole('button',{name:'Confirmar leitura de todas'}));
  expect(await screen.findByRole('alert')).toHaveTextContent('pode ter sido salva');expect(screen.getByText('Não lida')).toBeInTheDocument();expect(screen.getByRole('button',{name:'Confirmar leitura de todas'})).toBeDisabled();
 });
 it('ignora conclusão em lote após mudança de organização',async()=>{
  let resolve!: (value:{updated:number})=>void;const writing=new Promise<{updated:number}>(r=>{resolve=r});m.markAll.mockReturnValue(writing);
  m.get.mockImplementation((org:string)=>Promise.resolve([{...row,title:org}]));const view=render(<HeaderNotifications organizationId="antiga" userId="user"/>);
  fireEvent.click(screen.getByRole('button',{name:'Notificações'}));fireEvent.click(await screen.findByRole('button',{name:'Marcar todas como lidas'}));fireEvent.click(screen.getByRole('button',{name:'Confirmar leitura de todas'}));
  view.rerender(<HeaderNotifications organizationId="nova" userId="user"/>);await screen.findByText('nova');await act(async()=>{resolve({updated:1});await writing});
  expect(m.get).toHaveBeenCalledTimes(2);expect(screen.getByText('Não lida')).toBeInTheDocument();
 });
 it('carrega notificações anteriores sem duplicar cliques e preserva as recentes',async()=>{
  const recent=Array.from({length:50},(_,i)=>({...row,id:String(i),title:`Recente ${i}`}));
  let resolve!: (value:any[])=>void;const page=new Promise<any[]>(r=>{resolve=r});m.get.mockResolvedValue(recent);m.older.mockReturnValue(page);
  render(<HeaderNotifications organizationId="org" userId="user"/>);fireEvent.click(screen.getByRole('button',{name:'Notificações'}));
  const button=await screen.findByRole('button',{name:'Carregar anteriores'});fireEvent.click(button);fireEvent.click(button);expect(m.older).toHaveBeenCalledTimes(1);expect(m.older).toHaveBeenCalledWith('org','49');
  await act(async()=>{resolve([{...row,id:'old',title:'Antiga'}]);await page});expect(screen.getByText('Antiga')).toBeInTheDocument();expect(screen.getByText('Recente 0')).toBeInTheDocument();expect(screen.getByText(/Fim das notificações/)).toBeInTheDocument();
 });
 it('preserva a lista e permite tentar novamente após falha na paginação',async()=>{
  m.get.mockResolvedValue(Array.from({length:50},(_,i)=>({...row,id:String(i),title:`Recente ${i}`})));m.older.mockRejectedValue(new Error('rede'));
  render(<HeaderNotifications organizationId="org" userId="user"/>);fireEvent.click(screen.getByRole('button',{name:'Notificações'}));fireEvent.click(await screen.findByRole('button',{name:'Carregar anteriores'}));
  expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível carregar');expect(screen.getByText('Recente 0')).toBeInTheDocument();expect(screen.getByRole('button',{name:'Carregar anteriores'})).toBeEnabled();
 });
 it('descarta página atrasada de outra organização',async()=>{
  const recent=Array.from({length:50},(_,i)=>({...row,id:String(i),title:`Recente ${i}`}));let resolve!: (value:any[])=>void;const page=new Promise<any[]>(r=>{resolve=r});
  m.get.mockImplementation((org:string)=>Promise.resolve(org==='antiga'?recent:[{...row,title:'Nova'}]));m.older.mockReturnValue(page);
  const view=render(<HeaderNotifications organizationId="antiga" userId="user"/>);fireEvent.click(screen.getByRole('button',{name:'Notificações'}));fireEvent.click(await screen.findByRole('button',{name:'Carregar anteriores'}));
  view.rerender(<HeaderNotifications organizationId="nova" userId="user"/>);await screen.findByText('Nova');await act(async()=>{resolve([{...row,id:'old',title:'Antiga'}]);await page});expect(screen.queryByText('Antiga')).not.toBeInTheDocument();
 });
});
