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
import { getUserRoleLabel } from '../../utils/userRoles';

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

  const handleGlobalSearch = (term: string) => {
    if (term.trim()) {
      setShowAdvancedSearch(true);
    }
  };

  const handleAdvancedSearchResult = (result: SearchResultItem) => {
    setShowAdvancedSearch(false);
    showInfo('Resultado', `Abrindo ${result.type}: ${result.title}`);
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

  useEffect(() => {
    const loadOrganizations = async () => {
      if (!user.id) {
        setOrganizations([]);
        return;
      }

      try {
        const rows = await api.platform.getMyOrganizations();
        setOrganizations(rows);
      } catch (error) {
        console.error('Error loading user organizations:', error);
        setOrganizations([]);
      }
    };

    void loadOrganizations();
  }, [user.id, organizationId]);

  useEffect(() => {
    const loadNotifications = async () => {
      if (!organizationId || !user.id) {
        setNotifications([]);
        return;
      }

      setLoadingNotifications(true);
      try {
        const rows = await api.platform.getNotifications(organizationId, 12);
        setNotifications(rows);
      } catch (error) {
        console.error('Error loading platform notifications:', error);
        setNotifications([]);
      } finally {
        setLoadingNotifications(false);
      }
    };

    void loadNotifications();
  }, [organizationId, user.id]);

  const handleOrganizationSwitch = (nextOrganizationId: string) => {
    if (!nextOrganizationId || nextOrganizationId === organizationId) {
      return;
    }

    setSwitchingOrganizationId(nextOrganizationId);
    void api.platform.setActiveOrganization(nextOrganizationId)
      .then(() => {
        updateStoredAuthUser((current) => (current ? { ...current, organizationId: nextOrganizationId } : current));
        showInfo('Organização ativa', 'O contexto do tenant foi atualizado.');
        setShowUserMenu(false);
      })
      .catch((error) => {
        console.error('Error switching active organization:', error);
        showError('Falha ao alternar', 'Não foi possível trocar a organização ativa.');
      })
      .finally(() => {
        setSwitchingOrganizationId(null);
      });
  };

  const handleMarkNotificationAsRead = (notificationId: string) => {
    if (!organizationId) {
      return;
    }

    setUpdatingNotificationId(notificationId);
    void api.platform.markNotificationAsRead(organizationId, notificationId)
      .then((updatedNotification) => {
        setNotifications((current) => current.map((item) => (
          item.id === updatedNotification.id ? updatedNotification : item
        )));
      })
      .catch((error) => {
        console.error('Error marking platform notification as read:', error);
        showError('Falha ao atualizar', 'Não foi possível marcar a notificação como lida.');
      })
      .finally(() => {
        setUpdatingNotificationId(null);
      });
  };

  const handleMarkAllNotificationsAsRead = () => {
    if (!organizationId || unreadNotificationCount === 0) {
      return;
    }

    setUpdatingNotificationId('all');
    void api.platform.markAllNotificationsAsRead(organizationId)
      .then(() => {
        setNotifications((current) => current.map((item) => ({
          ...item,
          isRead: true,
          readAt: item.readAt ?? new Date().toISOString(),
        })));
      })
      .catch((error) => {
        console.error('Error marking all platform notifications as read:', error);
        showError('Falha ao atualizar', 'Não foi possível concluir a leitura em lote.');
      })
      .finally(() => {
        setUpdatingNotificationId(null);
      });
  };

  const formatNotificationTime = (value: string) => new Date(value).toLocaleString('pt-BR');

  return (
    <header className="topbar bg-white dark:bg-gray-800 border-b-2 border-gray-200 dark:border-gray-700 px-4 lg:px-6 py-4 flex items-center justify-between backdrop-blur-xl shadow-lg dark:shadow-2xl animate-slideInFromTop">
      <div className="flex items-center space-x-4">
        <button
          onClick={onMenuToggle}
          aria-label="Abrir menu lateral"
          aria-controls="sidebar"
          className="lg:hidden p-3 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 transition-all duration-300 hover:scale-110 active:scale-95"
        >
          <Menu size={20} />
        </button>

        <button
          onClick={onToggleSidebarCollapse}
          aria-label={isSidebarCollapsed ? 'Expandir barra lateral' : 'Recolher barra lateral'}
          className="hidden lg:block p-3 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 transition-all duration-300 hover:scale-110 active:scale-95"
          title={isSidebarCollapsed ? 'Expandir sidebar' : 'Recolher sidebar'}
        >
          {isSidebarCollapsed ? <PanelLeftOpen size={20} /> : <PanelLeftClose size={20} />}
        </button>
        
        <div className="hidden sm:flex items-center space-x-3">
          <div className="w-12 h-12 bg-gradient-to-br from-primary via-accent to-secondary rounded-2xl flex items-center justify-center shadow-xl animate-glow">
            <span className="text-white font-bold text-lg">USE</span>
          </div>
          <div>
            <h1 className="text-xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              IMPLANTAÇÃO USE SISTEMAS
            </h1>
            <div className="flex items-center space-x-2 text-sm text-gray-500 dark:text-gray-400">
              <Building2 size={12} />
              <span>{currentCompany?.fantasyName || 'Sistema Multi-empresa'}</span>
              {currentOrganization && (
                <>
                  <span>•</span>
                  <span className="font-medium text-accent">{currentOrganization.organizationName}</span>
                </>
              )}
              {user.role === 'admin_saas' && (
                <>
                  <span>•</span>
                  <Globe size={12} />
                  <span className="text-accent font-medium">Visão Global</span>
                  <span>•</span>
                  <span className="text-green-500 font-medium animate-pulse">Enterprise Ready</span>
                  <span>•</span>
                  <span className="text-purple-500 font-medium">AI Powered</span>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 max-w-lg mx-4 lg:mx-8">
        <div className="hidden md:block">
          <button
            onClick={() => setShowGlobalSearch(true)}
            aria-label="Abrir busca global"
            className="w-full flex items-center space-x-3 px-4 py-3 bg-gray-100 dark:bg-gray-700 rounded-xl hover:bg-gray-200 dark:hover:bg-gray-600 transition-all"
          >
            <Search size={18} className="text-gray-400" />
            <span className="flex-1 text-left text-gray-500 dark:text-gray-400">Buscar em tudo...</span>
            <kbd className="px-2 py-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded text-xs">⌘K</kbd>
          </button>
        </div>
        <button
          onClick={() => setShowAdvancedSearch(true)}
          aria-label="Abrir busca"
          className="md:hidden p-3 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-700 rounded-xl transition-all duration-300 hover:scale-110"
        >
          <Search size={20} />
        </button>
      </div>

      <div className="flex items-center space-x-3">
        <button 
          onClick={() => {
            setShowNotifications((current) => !current);
            setShowUserMenu(false);
          }}
          className="relative p-3 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-700 rounded-xl transition-all duration-300 hover:scale-110"
          title="Notificações"
        >
          <Bell size={20} />
          {unreadNotificationCount > 0 && (
            <span className="absolute -right-1 -top-1 min-w-[1.25rem] rounded-full bg-red-500 px-1.5 py-0.5 text-center text-[11px] font-semibold text-white">
              {unreadNotificationCount}
            </span>
          )}
        </button>

        <button 
          onClick={toggleTheme}
          className="p-3 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-700 rounded-xl transition-all duration-300 hover:scale-110 hover:rotate-12"
          title={isDarkMode ? 'Modo Claro' : 'Modo Escuro'}
        >
          {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
        </button>
        
        <button 
          onClick={() => setShowShortcuts(true)}
          className="hidden sm:block p-3 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-700 rounded-xl transition-all duration-300 hover:scale-110"
          title="Atalhos do Teclado"
        >
          <Command size={20} />
        </button>
        
        <button 
          onClick={() => showInfo('Configurações', 'Abrindo configurações do sistema...')}
          className="hidden sm:block p-3 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-700 rounded-xl transition-all duration-300 hover:scale-110"
        >
          <Settings size={20} />
        </button>

        {/* User Menu */}
        <div className="relative">
{showNotifications && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setShowNotifications(false)}
              />
              <div className="absolute right-24 mt-3 w-96 max-w-[calc(100vw-2rem)] rounded-2xl border border-gray-200/50 bg-white/95 py-3 shadow-2xl backdrop-blur-xl dark:border-gray-700/50 dark:bg-gray-800/95 z-[99999] animate-scaleIn">
                <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3 dark:border-gray-700">
                  <div>
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">Notificações da organização</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {unreadNotificationCount} pendente(s) de leitura
                    </p>
                  </div>
                  <button
                    onClick={handleMarkAllNotificationsAsRead}
                    disabled={unreadNotificationCount === 0 || updatingNotificationId === 'all'}
                    className="inline-flex items-center space-x-2 rounded-xl px-3 py-2 text-xs font-medium text-accent transition hover:bg-accent/10 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <CheckCheck size={14} />
                    <span>Marcar todas</span>
                  </button>
                </div>

                <div className="max-h-96 overflow-y-auto">
                  {loadingNotifications ? (
                    <div className="px-4 py-8 text-center text-sm text-gray-500 dark:text-gray-400">
                      Carregando notificações...
                    </div>
                  ) : notifications.length === 0 ? (
                    <div className="px-4 py-8 text-center text-sm text-gray-500 dark:text-gray-400">
                      Nenhuma notificação persistente para esta organização.
                    </div>
                  ) : (
                    notifications.map((notification) => (
                      <button
                        key={notification.id}
                        onClick={() => !notification.isRead && handleMarkNotificationAsRead(notification.id)}
                        className={`w-full border-b border-gray-100 px-4 py-3 text-left transition hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-700 ${
                          notification.isRead ? 'opacity-75' : 'bg-blue-50/60 dark:bg-blue-900/10'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-sm font-semibold text-gray-900 dark:text-white">{notification.title}</p>
                            <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">{notification.message}</p>
                            <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                              {formatNotificationTime(notification.createdAt)}
                            </p>
                          </div>
                          {!notification.isRead && (
                            <span className="mt-1 rounded-full bg-blue-600 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-white">
                              Nova
                            </span>
                          )}
                        </div>
                        {updatingNotificationId === notification.id && (
                          <p className="mt-2 text-xs text-accent">Atualizando...</p>
                        )}
                      </button>
                    ))
                  )}
                </div>
              </div>
            </>
          )}

          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center space-x-3 pl-4 lg:pl-6 border-l border-gray-200/50 dark:border-gray-700/50 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-r-2xl pr-4 py-3 transition-all duration-300 hover:shadow-lg"
          >
            <img
              src={user.avatar || '/icon-192.png'}
              alt={user.name}
              className="w-9 h-9 lg:w-10 lg:h-10 rounded-full object-cover ring-2 ring-accent/30 dark:ring-accent/50 transition-all duration-300 hover:ring-accent"
            />
            <div className="hidden lg:block text-left">
              <p className="text-sm font-semibold text-primary dark:text-white">{user.name}</p>
              <p className="text-xs text-accent font-medium">{getUserRoleLabel(user.role)}</p>
            </div>
          </button>

{showUserMenu && (
            <>
              <div 
                className="fixed inset-0 z-40" 
                onClick={() => setShowUserMenu(false)}
              />
              <div className="absolute right-0 mt-3 w-80 max-w-[calc(100vw-2rem)] bg-white/95 dark:bg-gray-800/95 backdrop-blur-xl rounded-2xl shadow-2xl border border-gray-200/50 dark:border-gray-700/50 py-3 z-[99999] animate-scaleIn">
                <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-700">
                  <p className="font-semibold text-primary dark:text-white text-lg">{user.name}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-300 mb-2">{user.email}</p>
                  <span className="inline-block px-3 py-1 bg-gradient-to-r from-accent to-accent-dark text-white text-xs rounded-full shadow-lg">
                    {getUserRoleLabel(user.role)}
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
                      onChange={(event) => handleOrganizationSwitch(event.target.value)}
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

      {/* Advanced Search Modal */}
      <AdvancedSearch
        isOpen={showAdvancedSearch}
        onClose={() => setShowAdvancedSearch(false)}
        onResultClick={handleAdvancedSearchResult}
      />

      {/* Keyboard Shortcuts Modal */}
      <KeyboardShortcuts
        isOpen={showShortcuts}
        onClose={() => setShowShortcuts(false)}
      />

      {/* Global Search Modal */}
      {showGlobalSearch && (
        <GlobalSearch onClose={() => setShowGlobalSearch(false)} />
      )}
    </header>
  );
};

export const Header = React.memo(HeaderComponent);

