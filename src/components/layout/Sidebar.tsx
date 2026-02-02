import React from 'react';
import { 
  BarChart3, 
  CheckSquare, 
  MessageCircle, 
  AlertTriangle, 
  DollarSign, 
  FileText, 
  Users, 
  Settings,
  X,
  GraduationCap,
  Shield,
  Building2,
  Activity,
  MessageSquare,
  TrendingUp,
  ChevronRight
} from 'lucide-react';
import { Folder } from 'lucide-react';
import { currentUser } from '../../data/mockData';
import { useToast } from '../../contexts/ToastContext';

interface SidebarProps {
  activeSection: string;
  onSectionChange: (section: string) => void;
  isOpen: boolean;
  onClose: () => void;
}

interface MenuItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  badge?: number;
  description?: string;
}
const getMenuItems = (userRole: string) => {
  const baseItems: MenuItem[] = [
    { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
    { id: 'projects', label: 'Projetos', icon: Folder },
    { id: 'tasks', label: 'Tarefas', icon: CheckSquare },
    { id: 'communication', label: 'Comunicação', icon: MessageCircle },
    { id: 'risks', label: 'Riscos', icon: AlertTriangle },
  ];

  const roleSpecificItems = {
    admin_saas: [
      { id: 'companies', label: 'Empresas', icon: Building2 },
      { id: 'users', label: 'Usuários', icon: Users },
      { id: 'costs', label: 'Custos', icon: DollarSign },
      { id: 'reports', label: 'Relatórios', icon: FileText },
      { id: 'training', label: 'Treinamentos', icon: GraduationCap },
      { id: 'audit', label: 'Auditoria', icon: Shield },
      { id: 'feedback', label: 'Feedback', icon: MessageSquare },
      { id: 'analytics', label: 'Analytics', icon: TrendingUp },
      { id: 'settings', label: 'Configurações', icon: Settings },
    ],
    project_manager: [
      { id: 'costs', label: 'Custos', icon: DollarSign },
      { id: 'reports', label: 'Relatórios', icon: FileText },
      { id: 'training', label: 'Treinamentos', icon: GraduationCap },
      { id: 'feedback', label: 'Feedback', icon: MessageSquare },
    ],
    consultant: [
      { id: 'training', label: 'Treinamentos', icon: GraduationCap },
      { id: 'reports', label: 'Relatórios', icon: FileText },
    ],
    client_director: [
      { id: 'costs', label: 'Custos', icon: DollarSign },
      { id: 'reports', label: 'Relatórios', icon: FileText },
      { id: 'feedback', label: 'Feedback', icon: MessageSquare },
    ],
    trainee: [
      { id: 'training', label: 'Treinamentos', icon: GraduationCap },
      { id: 'feedback', label: 'Feedback', icon: MessageSquare },
    ]
  };

  return [
    ...baseItems,
    ...(roleSpecificItems[userRole as keyof typeof roleSpecificItems] || [])
  ];
};

export const Sidebar: React.FC<SidebarProps> = ({ 
  activeSection, 
  onSectionChange, 
  isOpen, 
  onClose 
}) => {
  const { showInfo } = useToast();
  const menuItems = getMenuItems(currentUser.role);

  const handleMenuClick = (itemId: string, itemLabel: string) => {
    onSectionChange(itemId);
    showInfo('Navegação', `Acessando ${itemLabel}...`);
    
    // Auto-close sidebar on mobile after navigation
    if (window.innerWidth < 1024) {
      setTimeout(() => onClose(), 300);
    }
  };

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
          onClick={onClose}
        />
      )}
      
      {/* Sidebar */}
      <aside className={`
        fixed top-0 left-0 h-full bg-white/95 dark:bg-gray-800/95 backdrop-blur-xl border-r border-gray-200/50 dark:border-gray-700/50 transition-all duration-500 z-50
        lg:relative lg:translate-x-0 w-64 sm:w-72 shadow-2xl lg:shadow-xl
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <div className="p-3 sm:p-6 border-b border-gray-200/50 dark:border-gray-700/50 lg:hidden bg-gradient-to-r from-primary to-accent">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center shadow-lg">
                <span className="text-white font-bold text-lg">USE</span>
              </div>
              <h2 className="text-lg font-bold text-white">USE Sistemas</h2>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-white/20 rounded-lg transition-all duration-300 text-white hover:scale-110"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <nav className="p-3 sm:p-6 space-y-2 overflow-y-auto h-full">
          {/* User Role Badge */}
          <div className="mb-8 p-5 bg-gradient-to-r from-accent/10 via-accent/5 to-transparent rounded-2xl border border-accent/20 shadow-lg animate-slideInFromLeft relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-accent/5 to-transparent opacity-50"></div>
            <div className="relative z-10">
            <div className="flex items-center space-x-2">
              <Activity size={18} className="text-accent animate-pulse" />
              <span className="text-base font-bold text-primary dark:text-white">
                {currentUser.role === 'admin_saas' ? 'Admin SaaS' : 
                 currentUser.role === 'project_manager' ? 'Gerente' :
                 currentUser.role === 'consultant' ? 'Consultor' :
                 currentUser.role === 'client_director' ? 'Diretor' : 'Treinando'}
              </span>
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-2 font-medium">
              {currentUser.role === 'admin_saas' ? 'Acesso total ao sistema' : 'Acesso limitado por perfil'}
            </p>
            </div>
          </div>

          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            
            return (
              <button
                key={item.id}
                onClick={() => handleMenuClick(item.id, item.label)}
                className={`
                  w-full flex items-center justify-between px-5 py-4 rounded-2xl text-left transition-all duration-300 group relative overflow-hidden
                  ${isActive 
                    ? 'bg-gradient-to-r from-accent to-accent-dark text-white shadow-xl transform scale-[1.02] animate-glow' 
                    : 'text-gray-700 dark:text-gray-300 hover:bg-gradient-to-r hover:from-gray-50 hover:to-gray-100 dark:hover:from-gray-700 dark:hover:to-gray-600 hover:text-gray-900 dark:hover:text-white hover:transform hover:scale-[1.02] hover:shadow-lg'
                  }
                `}
              >
                {/* Background effect for active item */}
                {isActive && (
                  <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-transparent opacity-50" />
                )}
                
                <div className="flex items-center space-x-3">
                  <Icon size={22} className={isActive ? 'text-white' : 'text-gray-500 group-hover:text-accent transition-colors duration-300'} />
                  <span className="font-semibold text-base">{item.label}</span>
                </div>
                <ChevronRight 
                  size={18}
                  className={`transition-transform duration-200 ${
                    isActive ? 'text-white rotate-90' : 'text-gray-400 group-hover:text-accent group-hover:translate-x-1'
                  }`} 
                />
              </button>
            );
          })}

          {/* Quick Stats */}
          <div className="mt-10 pt-6 border-t border-gray-200/50 dark:border-gray-700/50">
            <h3 className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-4">
              Status Rápido
            </h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between text-sm p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-all duration-300 hover:scale-105 cursor-pointer">
                <span className="text-gray-600 dark:text-gray-300">Projetos Ativos</span>
                <span className="font-bold text-white bg-gradient-to-r from-blue-500 to-blue-600 px-3 py-1 rounded-full text-xs shadow-lg">2</span>
              </div>
              <div className="flex items-center justify-between text-sm p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-all duration-300 hover:scale-105 cursor-pointer">
                <span className="text-gray-600 dark:text-gray-300">Tarefas Pendentes</span>
                <span className="font-bold text-white bg-gradient-to-r from-yellow-500 to-yellow-600 px-3 py-1 rounded-full text-xs shadow-lg">5</span>
              </div>
              <div className="flex items-center justify-between text-sm p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-all duration-300 hover:scale-105 cursor-pointer">
                <span className="text-gray-600 dark:text-gray-300">Riscos Ativos</span>
                <span className="font-bold text-white bg-gradient-to-r from-red-500 to-red-600 px-3 py-1 rounded-full text-xs shadow-lg animate-pulse">2</span>
              </div>
            </div>
          </div>
        </nav>
      </aside>
    </>
  );
};