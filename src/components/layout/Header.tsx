import React, { useState, useEffect } from 'react';
import { Search, Settings, User, Menu, Building2, Users, Globe, Sun, Moon, Command } from 'lucide-react';
import { currentUser, companies, notifications } from '../../data/mockData';
import { useTheme } from '../../contexts/ThemeContext';
import { SearchInput } from '../common/SearchInput';
import { useToast } from '../../contexts/ToastContext';
import { NotificationSystem } from '../common/NotificationSystem';
import { AdvancedSearch } from '../common/AdvancedSearch';
import { KeyboardShortcuts } from '../common/KeyboardShortcuts';
import { GlobalSearch } from '../common/GlobalSearch';

interface HeaderProps {
  onMenuToggle: () => void;
  isSidebarOpen: boolean;
  onLogout?: () => void;
  currentUser?: any;
}

export const Header: React.FC<HeaderProps> = ({ onMenuToggle, isSidebarOpen, onLogout, currentUser: propCurrentUser }) => {
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [showAdvancedSearch, setShowAdvancedSearch] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [showGlobalSearch, setShowGlobalSearch] = useState(false);
  const { isDarkMode, toggleTheme } = useTheme();
  const { showInfo } = useToast();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setShowGlobalSearch(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);
  
  const user = propCurrentUser || currentUser;
  const currentCompany = companies.find(c => c.id === '1'); // Simulating current context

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

  const handleAdvancedSearchResult = (result: any) => {
    setShowAdvancedSearch(false);
    showInfo('Resultado', `Abrindo ${result.type}: ${result.title}`);
  };

  const handleKeyboardShortcut = (e: KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
      e.preventDefault();
      setShowAdvancedSearch(true);
    }
  };

  useEffect(() => {
    document.addEventListener('keydown', handleKeyboardShortcut);
    return () => document.removeEventListener('keydown', handleKeyboardShortcut);
  }, []);

  return (
    <header className="bg-white dark:bg-gray-800 border-b-2 border-gray-200 dark:border-gray-700 px-4 lg:px-6 py-4 flex items-center justify-between sticky top-0 z-50 backdrop-blur-xl shadow-lg dark:shadow-2xl animate-slideInFromTop">
      <div className="flex items-center space-x-4">
        <button
          onClick={onMenuToggle}
          className="lg:hidden p-3 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 transition-all duration-300 hover:scale-110 active:scale-95"
        >
          <Menu size={20} />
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
              {currentUser.role === 'admin_saas' && (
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
            className="w-full flex items-center space-x-3 px-4 py-3 bg-gray-100 dark:bg-gray-700 rounded-xl hover:bg-gray-200 dark:hover:bg-gray-600 transition-all"
          >
            <Search size={18} className="text-gray-400" />
            <span className="flex-1 text-left text-gray-500 dark:text-gray-400">Buscar em tudo...</span>
            <kbd className="px-2 py-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded text-xs">⌘K</kbd>
          </button>
          <div className="relative hidden-old">
            <SearchInput
              value={searchTerm}
              onChange={setSearchTerm}
              onSearch={handleGlobalSearch}
              placeholder="🔍 Buscar projetos, tarefas, usuários... (Ctrl+K)"
              className="w-full shadow-lg"
            />
            <button
              onClick={() => setShowAdvancedSearch(true)}
              className="absolute right-3 top-1/2 transform -translate-y-1/2 p-1 text-gray-400 hover:text-accent transition-colors"
              title="Busca Avançada (Ctrl+K)"
            >
              <Command size={16} />
            </button>
          </div>
        </div>
        <button
          onClick={() => setShowAdvancedSearch(true)}
          className="md:hidden p-3 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-700 rounded-xl transition-all duration-300 hover:scale-110"
        >
          <Search size={20} />
        </button>
      </div>

      <div className="flex items-center space-x-3">
        <NotificationSystem />
        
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
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center space-x-3 pl-4 lg:pl-6 border-l border-gray-200/50 dark:border-gray-700/50 hover:bg-gray-50 dark:hover:bg-gray-700 rounded-r-2xl pr-4 py-3 transition-all duration-300 hover:shadow-lg"
          >
            <img
              src={user.avatar}
              alt={user.name}
              className="w-9 h-9 lg:w-10 lg:h-10 rounded-full object-cover ring-2 ring-accent/30 dark:ring-accent/50 transition-all duration-300 hover:ring-accent"
            />
            <div className="hidden lg:block text-left">
              <p className="text-sm font-semibold text-primary dark:text-white">{user.name}</p>
              <p className="text-xs text-accent font-medium">{getRoleLabel(user.role)}</p>
            </div>
          </button>

          {showUserMenu && (
            <>
              <div 
                className="fixed inset-0 z-40" 
                onClick={() => setShowUserMenu(false)}
              />
              <div className="absolute right-0 mt-3 w-80 max-w-[calc(100vw-2rem)] bg-white/95 dark:bg-gray-800/95 backdrop-blur-xl rounded-2xl shadow-2xl border border-gray-200/50 dark:border-gray-700/50 py-3 z-50 animate-scaleIn">
              <div className="px-4 py-3 border-b border-gray-100 dark:border-gray-700">
                <p className="font-semibold text-primary dark:text-white text-lg">{user.name}</p>
                <p className="text-sm text-gray-600 dark:text-gray-300 mb-2">{user.email}</p>
                <span className="inline-block px-3 py-1 bg-gradient-to-r from-accent to-accent-dark text-white text-xs rounded-full shadow-lg">
                  {getRoleLabel(user.role)}
                </span>
              </div>
              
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

      {/* Mobile Search Overlay */}
      {showSearch && (
        <div className="md:hidden absolute top-full left-0 right-0 bg-white/95 dark:bg-gray-800/95 backdrop-blur-xl border-b border-gray-200/50 dark:border-gray-700/50 p-4 shadow-2xl animate-slideInFromTop">
          <SearchInput
            value={searchTerm}
            onChange={setSearchTerm}
            placeholder="Buscar projetos, tarefas, usuários..."
            className="w-full"
          />
        </div>
      )}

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