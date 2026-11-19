import React, { useState, useEffect, memo } from 'react';
import { Search, Settings, User, Menu, Building2, Users, Globe, Sun, Moon, Command, PanelLeftClose, PanelLeftOpen, Bell, CheckCheck } from 'lucide-react';
import { useTheme } from '../../contexts/ThemeContext';
import { useToast } from '../../contexts/ToastContext';
import { useData } from '../../contexts/DataContext';
import type { Notification, UserOrganization } from '../../types';
import { api } from '../../services/api';
import { updateStoredAuthUser, useTenantContext } from '../../hooks/useTenantContext';
import { AdvancedSearch } from '../common/AdvancedSearch';
import { KeyboardShortcuts } from '../common/KeyboardShortcuts';
import { GlobalSearch } from '../common/GlobalSearch';

interface AppUser {
  id?: string;
  name: string;
  email: string;
  role: string;
  organizationId?: string;
  avatar?: string;
}

interface SearchResultItem {
  type: string;
  title: string;
}

interface HeaderProps {
  onMenuToggle: () => void;
  onLogout?: () => void;
  currentUser?: AppUser | null;
  onToggleSidebarCollapse: () => void;
  isSidebarCollapsed: boolean;
}

const HeaderComponent: React.FC<HeaderProps> = ({ 
  onMenuToggle, 
  onLogout, 
  currentUser: propCurrentUser, 
  onToggleSidebarCollapse, 
  isSidebarCollapsed 
}) => {
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAdvancedSearch, setShowAdvancedSearch] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [showGlobalSearch, setShowGlobalSearch] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const { isDarkMode, toggleTheme } = useTheme();
  const { showError, showInfo } = useToast();
  const { companies } = useData();
  const { organizationId } = useTenantContext();
  const [organizations, setOrganizations] = useState<UserOrganization[]>([]);
  const [switchingOrganizationId, setSwitchingOrganizationId] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const [updatingNotificationId, setUpdatingNotificationId] = useState<string | null>(null);

  const user: AppUser = propCurrentUser || {
    name: 'Usuário',
    email: 'usuario@use.com.br',
    role: 'trainee',
    avatar: ''
  };
  const currentCompany = companies.find(c => c.id === '1') || companies[0];
  const currentOrganization = organizations.find((item) => item.organizationId === organizationId);
  const unreadNotificationCount = notifications.filter((item) => !item.isRead).length;

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'admin_saas':
        return 'Administrador SaaS';
      case 'project_manager':
        return 'Gerente de Projeto';
      case 'consultant':
        return 'Consultor';
      case 'trainee':
        return 'Treinando';
      case 'client_director':
        return 'Diretor Cliente';
      default:
        return 'Usuário';
    }
  };

  const handleGlobalSearch = (term: string) => {
    if (term.trim()) {
      setShowAdvancedSearch(true);
    }
  };

  const handleAdvancedSearchResult = (result: SearchResultItem) => {
    setShowAdvancedSearch(false);
  };

  useEffect(() => {
    const handleKeyboardShortcut = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowGlobalSearch(true);
        return;
      }

      if (e.key === 'Escape') {
        setShowUserMenu(false);
        setShowNotifications(false);
        setShowAdvancedSearch(false);
        setShowShortcuts(false);
        setShowGlobalSearch(false);
      }
    };

    document.addEventListener('keydown', handleKeyboardShortcut);
    return () => document.removeEventListener('keydown', handleKeyboardShortcut);
  }, []);

  const formatNotificationTime = (value: string) => new Date(value).toLocaleString('pt-BR');

  return (
    <header className="topbar bg-white dark:bg-gray-800 border-b-2 border-gray-200 dark:border-gray-700 px-4 lg:px-6 py-4 flex items-center justify-between backdrop-blur-xl shadow-lg dark:shadow-2xl z-[100000] relative">
      {/* LEFT: Logo & Menu */}
      <div className="flex items-center space-x-4 flex-shrink-0">
        <button
          onClick={onMenuToggle}
          aria-label="Menu"
          className="lg:hidden p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
        >
          <Menu size={20} />
        </button>

        <button
          onClick={onToggleSidebarCollapse}
          className="hidden lg:block p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
        >
          {isSidebarCollapsed ? <PanelLeftOpen size={20} /> : <PanelLeftClose size={20} />}
        </button>

        <div className="hidden sm:flex items-center space-x-2">
          <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg">
            <span className="text-white font-bold text-sm">USE</span>
          </div>
          <div>
            <h1 className="text-lg font-bold text-gray-900 dark:text-white">
              IMPLANTAÇÃO USE
            </h1>
            <p className="text-xs text-gray-500 dark:text-gray-400">Sistema ERP</p>
          </div>
        </div>
      </div>

      {/* CENTER: Search */}
      <div className="flex-1 max-w-md px-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Pesquisar documentos, tarefas..."
            className="w-full pl-10 pr-4 py-2 border border-gray-200 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-800 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            onChange={(e) => setSearchTerm(e.target.value)}
            value={searchTerm}
          />
        </div>
      </div>

      {/* RIGHT: Actions */}
      <div className="flex items-center space-x-2">
        {/* Notifications */}
        <div className="relative">
          <button className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 relative">
            <Bell size={20} />
            <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">3</span>
          </button>
        </div>

        {/* Theme Toggle */}
        <button className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700" onClick={toggleTheme}>
          {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
        </button>

        {/* User Profile */}
        <div className="relative">
          <button 
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center space-x-3 p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
          >
            <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
              <User size={16} className="text-white" />
            </div>
            <span className="hidden md:block text-sm font-medium text-gray-900 dark:text-white truncate max-w-32">
              {user.name}
            </span>
          </button>

          {/* User Dropdown */}
          {showUserMenu && (
            <>
              <div 
                className="fixed inset-0 z-[100] bg-black/20" 
                onClick={() => setShowUserMenu(false)}
              />
              <div className="absolute right-0 mt-3 w-80 max-w-[calc(100vw-2rem)] bg-white/95 dark:bg-gray-800/95 backdrop-blur-xl rounded-2xl shadow-2xl border border-gray-200/50 dark:border-gray-700/50 py-3 z-[99999] animate-scaleIn">
                <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-700">
                  <p className="font-semibold text-primary dark:text-white text-lg">{user.name}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-300 mb-2">{user.email}</p>
                  <span className="inline-block px-3 py-1 bg-gradient-to-r from-accent to-accent-dark text-white text-xs rounded-full shadow-lg">
                    {getRoleLabel(user.role)}
                  </span>
                </div>

                {organizations.length > 0 && (
                  <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-700">
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                      Organização ativa
                    </p>
                    <select
                      value={organizationId}
                      disabled={Boolean(switchingOrganizationId)}
                      onChange={async (event) => {
                        const newOrgId = event.target.value;
                        setSwitchingOrganizationId(newOrgId);
                        try {
                          await api.platform.setActiveOrganization(newOrgId);
                          window.location.reload();
                        } catch (error) {
                          showError('Erro ao trocar organização', 'Tente novamente.');
                        } finally {
                          setSwitchingOrganizationId(null);
                        }
                      }}
                      className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 dark:border-gray-600 dark:bg-gray-900 dark:text-white"
                    >
                      {organizations.map((item) => (
                        <option key={item.organizationId} value={item.organizationId}>
                          {item.organizationName} • {item.role}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                
                <div className="py-1">
                  <button className="w-full px-4 py-3 text-left text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center space-x-3 transition-all duration-200 hover:translate-x-1">
                    <User size={16} />
                    <span>Meu Perfil</span>
                  </button>
                  <button className="w-full px-4 py-3 text-left text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center space-x-3 transition-all duration-200 hover:translate-x-1">
                    <Settings size={16} />
                    <span>Configurações</span>
                  </button>
                  <button className="w-full px-4 py-3 text-left text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center space-x-3 transition-all duration-200 hover:translate-x-1">
                    <Globe size={16} />
                    <span>Command Center</span>
                  </button>
                  {user.role === 'admin_saas' && (
                    <button className="w-full px-4 py-3 text-left text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 flex items-center space-x-3 transition-all duration-200 hover:translate-x-1">
                      <Users size={16} />
                      <span>Gerenciar Empresas</span>
                    </button>
                  )}
                </div>
                
                <div className="border-t border-gray-100 dark:border-gray-700 py-1">
                  <button 
                    onClick={onLogout}
                    className="w-full px-4 py-3 text-left text-sm text-danger hover:bg-red-50 dark:hover:bg-red-900/20 transition-all duration-200 hover:translate-x-1 font-medium"
                  >
                    Sair
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Modals */}
      <AdvancedSearch
        isOpen={showAdvancedSearch}
        onClose={() => setShowAdvancedSearch(false)}
        onResultClick={handleAdvancedSearchResult}
      />
      <KeyboardShortcuts
        isOpen={showShortcuts}
        onClose={() => setShowShortcuts(false)}
      />
      {showGlobalSearch && (
        <GlobalSearch onClose={() => setShowGlobalSearch(false)} />
      )}
    </header>
  );
};

export const Header = React.memo(HeaderComponent);

