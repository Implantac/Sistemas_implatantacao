import React, { useEffect, useState } from 'react';
import { Search, Settings, User, Menu, Building2, Sun, Moon, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import { useTenantContext } from '../../hooks/useTenantContext';
import { canAccessSection } from '../../utils/permissions';
import { getUserRoleLabel } from '../../utils/userRoles';
import { canAccessTenantSection, type SectionId } from './menu.config';
import { GlobalSearch } from '../common/GlobalSearch';
import { HeaderNotifications } from './HeaderNotifications';

interface AppUser { id?: string; name: string; email: string; role: string; organizationId?: string; avatar?: string; }
interface HeaderProps {
  onMenuToggle: () => void;
  onLogout?: () => void;
  currentUser?: AppUser | null;
  onToggleSidebarCollapse: () => void;
  isSidebarCollapsed: boolean;
  onSectionChange?: (section: SectionId) => void;
  tenantPermissions?: string[];
}

const HeaderComponent: React.FC<HeaderProps> = ({ onMenuToggle, onLogout, currentUser, onToggleSidebarCollapse, isSidebarCollapsed, onSectionChange, tenantPermissions }) => {
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showGlobalSearch, setShowGlobalSearch] = useState(false);
  const { isDarkMode, toggleTheme } = useTheme();
  const { organizationId } = useTenantContext();
  const user = currentUser || { name: 'Usuário', email: '', role: 'trainee', id: undefined };
  const canNavigate = (section: SectionId) => Boolean(onSectionChange && tenantPermissions?.length && canAccessSection(user.role, section) && canAccessTenantSection(section, tenantPermissions));
  const navigate = (section: SectionId) => { setShowUserMenu(false); onSectionChange?.(section); };

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); setShowGlobalSearch(true); }
      if (event.key === 'Escape') { setShowUserMenu(false); setShowGlobalSearch(false); }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  return <header className="topbar relative z-[100000] flex items-center justify-between border-b-2 border-gray-200 bg-white px-4 py-4 shadow-lg dark:border-gray-700 dark:bg-gray-800 lg:px-6">
    <div className="flex shrink-0 items-center gap-4">
      <button type="button" onClick={onMenuToggle} aria-label="Menu" className="rounded-lg p-2 hover:bg-gray-100 dark:hover:bg-gray-700 lg:hidden"><Menu size={20}/></button>
      <button type="button" onClick={onToggleSidebarCollapse} aria-label={isSidebarCollapsed ? 'Expandir menu' : 'Recolher menu'} className="hidden rounded-lg p-2 hover:bg-gray-100 dark:hover:bg-gray-700 lg:block">{isSidebarCollapsed ? <PanelLeftOpen size={20}/> : <PanelLeftClose size={20}/>}</button>
      <div className="hidden items-center gap-2 sm:flex"><span className="rounded-xl bg-blue-700 p-3 font-bold text-white">USE</span><div><h1 className="text-lg font-bold">IMPLANTAÇÃO USE</h1><p className="text-xs text-gray-500">Sistema ERP</p></div></div>
    </div>
    <div className="max-w-md flex-1 px-4"><button type="button" onClick={() => setShowGlobalSearch(true)} className="flex w-full items-center gap-2 rounded-xl border border-gray-300 px-4 py-2 text-left text-gray-600 dark:text-gray-300"><Search size={18}/>Consultar dados carregados</button></div>
    <div className="flex items-center gap-2">
      <HeaderNotifications key={`${organizationId}:${user.id || ''}`} organizationId={organizationId} userId={user.id}/>
      <button type="button" aria-label={isDarkMode ? 'Ativar tema claro' : 'Ativar tema escuro'} className="rounded-lg p-2 hover:bg-gray-100 dark:hover:bg-gray-700" onClick={toggleTheme}>{isDarkMode ? <Sun size={20}/> : <Moon size={20}/>}</button>
      <div className="relative">
        <button type="button" aria-label="Menu do usuário" aria-expanded={showUserMenu} onClick={() => setShowUserMenu(open => !open)} className="flex items-center gap-2 rounded-lg p-2 hover:bg-gray-100 dark:hover:bg-gray-700"><span className="rounded-full bg-blue-700 p-2 text-white"><User size={16}/></span><span className="hidden max-w-32 truncate text-sm md:block">{user.name}</span></button>
        {showUserMenu && <div className="absolute right-0 z-[99999] mt-3 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-gray-200 bg-white py-3 shadow-2xl dark:border-gray-700 dark:bg-gray-800">
          <div className="border-b px-4 py-3 dark:border-gray-700"><p className="font-semibold">{user.name}</p><p className="text-sm text-gray-500">{user.email}</p><p className="mt-1 text-xs">{getUserRoleLabel(user.role)}</p></div>
          <div className="py-1">
            {canNavigate('settings') && <button type="button" onClick={() => navigate('settings')} className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm hover:bg-gray-100 dark:hover:bg-gray-700"><Settings size={16}/>Configurações</button>}
            {canNavigate('companies') && <button type="button" onClick={() => navigate('companies')} className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm hover:bg-gray-100 dark:hover:bg-gray-700"><Building2 size={16}/>Empresas</button>}
            <p className="px-4 py-2 text-xs text-gray-500">Troca de organização e edição de perfil estão temporariamente indisponíveis.</p>
          </div>
          {onLogout && <div className="border-t dark:border-gray-700"><button type="button" onClick={onLogout} className="w-full px-4 py-3 text-left text-sm text-red-700 hover:bg-red-50">Sair</button></div>}
        </div>}
      </div>
    </div>
    {showGlobalSearch && <GlobalSearch onClose={() => setShowGlobalSearch(false)}/>}
  </header>;
};
export const Header = React.memo(HeaderComponent);
