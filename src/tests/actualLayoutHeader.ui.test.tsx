import React from 'react';
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import {afterEach,describe,expect,it,vi} from 'vitest';
import {Header} from '../components/layout/Header-fixed';
const m=vi.hoisted(()=>({get:vi.fn()}));
vi.mock('../contexts/ThemeContext',()=>({useTheme:()=>({isDarkMode:false,toggleTheme:vi.fn()})}));
vi.mock('../contexts/ToastContext',()=>({useToast:()=>({showError:vi.fn(),showInfo:vi.fn()})}));
vi.mock('../contexts/DataContext',()=>({useData:()=>({companies:[]})}));
vi.mock('../hooks/useTenantContext',()=>({useTenantContext:()=>({organizationId:'org'}),updateStoredAuthUser:vi.fn()}));
vi.mock('../services/api',()=>({api:{platform:{getNotifications:m.get}}}));
vi.mock('../components/common/AdvancedSearch',()=>({AdvancedSearch:()=>null}));
vi.mock('../components/common/KeyboardShortcuts',()=>({KeyboardShortcuts:()=>null}));
vi.mock('../components/common/GlobalSearch',()=>({GlobalSearch:()=> <div>Consulta aberta</div>}));
describe('cabeçalho ativo da aplicação',()=>{
 afterEach(()=>{cleanup();vi.clearAllMocks()});
 it('abre a consulta a partir do cabeçalho ativo',()=>{
  render(<Header currentUser={{id:'u',name:'Ana',email:'a@example.test',role:'consultant'}} onMenuToggle={vi.fn()} onToggleSidebarCollapse={vi.fn()} isSidebarCollapsed={false}/>);
  fireEvent.click(screen.getByRole('button',{name:/Consultar dados carregados/}));expect(screen.getByText('Consulta aberta')).toBeInTheDocument();
 });
 it('usa consulta real em vez do contador estático',async()=>{
  m.get.mockResolvedValue([{id:'1',title:'Notificação persistente',message:'Conteúdo',isRead:true}]);
  render(<Header currentUser={{id:'u',name:'Ana',email:'a@example.test',role:'consultant'}} onMenuToggle={vi.fn()} onToggleSidebarCollapse={vi.fn()} isSidebarCollapsed={false}/>);
  expect(screen.queryByText('3')).not.toBeInTheDocument();fireEvent.click(screen.getByRole('button',{name:'Notificações'}));
  expect(await screen.findByText('Notificação persistente')).toBeInTheDocument();expect(m.get).toHaveBeenCalledWith('org');
 });
});

describe('menu funcional do cabeçalho',()=>{
 afterEach(()=>{cleanup();vi.clearAllMocks()});
 it('navega às seções permitidas sem oferecer ações falsas',()=>{
  const navigate=vi.fn();render(<Header currentUser={{id:'u',name:'Ana',email:'a@example.test',role:'admin_saas'}} onMenuToggle={vi.fn()} onToggleSidebarCollapse={vi.fn()} isSidebarCollapsed={false} onSectionChange={navigate} tenantPermissions={['all']}/>);
  fireEvent.click(screen.getByRole('button',{name:'Menu do usuário'}));expect(screen.queryByRole('button',{name:'Meu Perfil'})).not.toBeInTheDocument();expect(screen.queryByRole('button',{name:'Command Center'})).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button',{name:'Configurações'}));expect(navigate).toHaveBeenCalledWith('settings');expect(screen.queryByRole('button',{name:'Configurações'})).not.toBeInTheDocument();
 });
 it('não oferece navegação com permissões do tenant ainda não verificadas',()=>{
  const navigate=vi.fn();render(<Header currentUser={{id:'u',name:'Ana',email:'a@example.test',role:'admin_saas'}} onMenuToggle={vi.fn()} onToggleSidebarCollapse={vi.fn()} isSidebarCollapsed={false} onSectionChange={navigate}/>);
  fireEvent.click(screen.getByRole('button',{name:'Menu do usuário'}));expect(screen.queryByRole('button',{name:'Empresas'})).not.toBeInTheDocument();expect(screen.queryByRole('button',{name:'Configurações'})).not.toBeInTheDocument();
 });
});
