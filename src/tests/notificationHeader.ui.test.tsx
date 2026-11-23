import React from 'react';
import {beforeEach,describe,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import {Header} from '../components/layout/Header';
const m=vi.hoisted(()=>({get:vi.fn(),orgs:vi.fn(),org:'org'}));
vi.mock('../contexts/ThemeContext',()=>({useTheme:()=>({isDarkMode:false,toggleTheme:vi.fn()})}));
vi.mock('../contexts/ToastContext',()=>({useToast:()=>({showError:vi.fn(),showInfo:vi.fn()})}));
vi.mock('../contexts/DataContext',()=>({useData:()=>({companies:[]})}));
vi.mock('../hooks/useTenantContext',()=>({useTenantContext:()=>({organizationId:m.org}),updateStoredAuthUser:vi.fn()}));
vi.mock('../services/api',()=>({api:{platform:{getNotifications:m.get,getMyOrganizations:m.orgs}}}));
vi.mock('../components/common/AdvancedSearch',()=>({AdvancedSearch:()=>null}));
vi.mock('../components/common/KeyboardShortcuts',()=>({KeyboardShortcuts:()=>null}));
vi.mock('../components/common/GlobalSearch',()=>({GlobalSearch:()=>null}));
const props={currentUser:{id:'user',name:'Ana',email:'a@example.test',role:'consultant'},onMenuToggle:vi.fn(),onToggleSidebarCollapse:vi.fn(),isSidebarCollapsed:false};
describe('notificações no cabeçalho',()=>{
 beforeEach(()=>{cleanup();vi.clearAllMocks();m.org='org';m.orgs.mockResolvedValue([]);});
 it('distingue erro de carregamento de caixa vazia',async()=>{
  m.get.mockRejectedValue(new Error('rede'));render(<Header {...props}/>);fireEvent.click(screen.getByTitle('Notificações'));
  expect(await screen.findByText('Não foi possível carregar suas notificações.')).toBeInTheDocument();
  expect(screen.queryByText(/Nenhuma notificação persistente/)).not.toBeInTheDocument();
 });
 it('descarta resposta atrasada da organização anterior',async()=>{
  let resolveOld:(value:any)=>void=()=>{};m.get.mockImplementation((org:string)=>org==='org'?new Promise(resolve=>{resolveOld=resolve;}):Promise.resolve([{id:'new',title:'Da nova organização',message:'ok',isRead:false,createdAt:'2026-01-01'}]));
  const view=render(<Header {...props}/>);fireEvent.click(screen.getByTitle('Notificações'));
  m.org='org2';view.rerender(<Header {...props} isSidebarCollapsed={true}/>);expect(await screen.findByText('Da nova organização')).toBeInTheDocument();
  resolveOld([{id:'old',title:'Resposta antiga',message:'antiga',isRead:false,createdAt:'2026-01-01'}]);
  await waitFor(()=>expect(screen.queryByText('Resposta antiga')).not.toBeInTheDocument());
 });
});
