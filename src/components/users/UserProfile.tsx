import React, { useState, useEffect } from 'react';
import {
  User as UserIcon,
  Mail,
  Phone,
  Building2,
  Calendar,
  Shield,
  Edit3,
  Save,
  X,
  Camera,
  MapPin,
  Briefcase,
  Award,
  Clock,
  Lock,
  Key,
  Bell,
  Globe,
  Activity,
  BarChart3,
  Settings,
  Eye,
  EyeOff,
  CheckCircle,
  AlertTriangle,
  TrendingUp,
  Target,
  Users,
  FolderOpen,
  CheckSquare
} from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import { PageHeader } from '../layout/PageHeader';
import { Button } from '../common/Button';
import { User } from '../../types';

export const UserProfile: React.FC = () => {
  const AUTH_USER_STORAGE_KEY = 'authUser';
  const { users, companies, updateUser } = useData();
  const { showSuccess, showError } = useToast();

  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [formData, setFormData] = useState<Partial<User>>({});

  useEffect(() => {
    let currentEmail: string | null = null;
    try {
      const stored = localStorage.getItem(AUTH_USER_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as { email?: string };
        currentEmail = parsed.email || null;
      }
    } catch {
      currentEmail = null;
    }

    const matchedUser = currentEmail
      ? users.find(u => u.email === currentEmail)
      : users[0];

    if (matchedUser) {
      setCurrentUser(matchedUser);
      setFormData(matchedUser);
    }
  }, [users]);

  const handleSave = async () => {
    if (!currentUser) return;

    setLoading(true);
    try {
      await updateUser(currentUser.id, formData);
      setCurrentUser({ ...currentUser, ...formData });
      setIsEditing(false);
      showSuccess('Perfil atualizado com sucesso!');
    } catch (error) {
      console.error('Error updating profile:', error);
      showError('Erro ao atualizar perfil');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setFormData(currentUser || {});
    setIsEditing(false);
  };

  const getRoleDisplayName = (role: string) => {
    const roles = {
      admin_saas: 'Admin SaaS',
      project_manager: 'Gerente de Projeto',
      consultant: 'Consultor',
      client_director: 'Diretor Cliente',
      trainee: 'Treinando'
    };
    return roles[role as keyof typeof roles] || role;
  };

  const getCompanyName = (companyId: string) => {
    const company = companies.find(c => c.id === companyId);
    return company ? company.name : 'Empresa não encontrada';
  };

  if (!currentUser) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Meu Perfil"
          description="Gerencie suas informações pessoais"
        />
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-accent"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Meu Perfil"
        description="Gerencie suas informações pessoais"
        actions={
          !isEditing ? (
            <Button
              onClick={() => setIsEditing(true)}
              className="flex items-center space-x-2"
            >
              <Edit3 size={18} />
              <span>Editar Perfil</span>
            </Button>
          ) : (
            <div className="flex space-x-3">
              <Button
                onClick={handleSave}
                loading={loading}
                className="flex items-center space-x-2"
              >
                <Save size={18} />
                <span>Salvar</span>
              </Button>
              <Button
                variant="secondary"
                onClick={handleCancel}
                disabled={loading}
                className="flex items-center space-x-2"
              >
                <X size={18} />
                <span>Cancelar</span>
              </Button>
            </div>
          )
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Card */}
        <div className="lg:col-span-1">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <div className="text-center">
              <div className="relative inline-block">
                <div className="w-24 h-24 bg-gradient-to-br from-accent to-accent-dark rounded-full flex items-center justify-center text-white text-2xl font-bold mx-auto mb-4">
                  {currentUser.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                </div>
                {isEditing && (
                  <button className="absolute bottom-0 right-0 bg-accent text-white p-2 rounded-full hover:bg-accent-dark transition-colors">
                    <Camera size={16} />
                  </button>
                )}
              </div>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
                {currentUser.name}
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                {currentUser.email}
              </p>
              <div className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-accent/10 text-accent">
                <Shield size={14} className="mr-2" />
                {getRoleDisplayName(currentUser.role)}
              </div>
            </div>

            {/* Quick Stats */}
            <div className="mt-6 space-y-3">
              <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div className="flex items-center space-x-2">
                  <Building2 size={16} className="text-gray-500" />
                  <span className="text-sm text-gray-600 dark:text-gray-400">Empresa</span>
                </div>
                <span className="text-sm font-medium text-gray-900 dark:text-white">
                  {getCompanyName(currentUser.companyId)}
                </span>
              </div>

              <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div className="flex items-center space-x-2">
                  <Clock size={16} className="text-gray-500" />
                  <span className="text-sm text-gray-600 dark:text-gray-400">Membro desde</span>
                </div>
                <span className="text-sm font-medium text-gray-900 dark:text-white">
                  {new Date(currentUser.createdAt).toLocaleDateString('pt-BR')}
                </span>
              </div>

              <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div className="flex items-center space-x-2">
                  <Award size={16} className="text-gray-500" />
                  <span className="text-sm text-gray-600 dark:text-gray-400">Status</span>
                </div>
                <span className={`text-sm font-medium ${currentUser.isActive ? 'text-green-600' : 'text-red-600'}`}>
                  {currentUser.isActive ? 'Ativo' : 'Inativo'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Profile Details */}
        <div className="lg:col-span-2">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 p-6">
            <h4 className="text-lg font-semibold text-gray-900 dark:text-white mb-6">
              Informações Pessoais
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Nome Completo
                </label>
                {isEditing ? (
                  <input
                    type="text"
                    value={formData.name || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  />
                ) : (
                  <div className="flex items-center space-x-2 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <UserIcon size={16} className="text-gray-500" />
                    <span className="text-gray-900 dark:text-white">{currentUser.name}</span>
                  </div>
                )}
              </div>

              {/* Email */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Email
                </label>
                <div className="flex items-center space-x-2 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                  <Mail size={16} className="text-gray-500" />
                  <span className="text-gray-900 dark:text-white">{currentUser.email}</span>
                </div>
              </div>

              {/* Phone */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Telefone
                </label>
                {isEditing ? (
                  <input
                    type="tel"
                    value={formData.phone || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                    placeholder="(11) 99999-9999"
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  />
                ) : (
                  <div className="flex items-center space-x-2 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <Phone size={16} className="text-gray-500" />
                    <span className="text-gray-900 dark:text-white">
                      {currentUser.phone || 'Não informado'}
                    </span>
                  </div>
                )}
              </div>

              {/* Department */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Departamento
                </label>
                {isEditing ? (
                  <input
                    type="text"
                    value={formData.department || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, department: e.target.value }))}
                    placeholder="Ex: TI, RH, Financeiro..."
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  />
                ) : (
                  <div className="flex items-center space-x-2 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <Briefcase size={16} className="text-gray-500" />
                    <span className="text-gray-900 dark:text-white">
                      {currentUser.department || 'Não informado'}
                    </span>
                  </div>
                )}
              </div>

              {/* Birth Date */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Data de Nascimento
                </label>
                {isEditing ? (
                  <input
                    type="date"
                    value={formData.birthDate || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, birthDate: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                  />
                ) : (
                  <div className="flex items-center space-x-2 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                    <Calendar size={16} className="text-gray-500" />
                    <span className="text-gray-900 dark:text-white">
                      {currentUser.birthDate
                        ? new Date(currentUser.birthDate).toLocaleDateString('pt-BR')
                        : 'Não informado'
                      }
                    </span>
                  </div>
                )}
              </div>

              {/* Last Login */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Último Login
                </label>
                <div className="flex items-center space-x-2 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                  <Clock size={16} className="text-gray-500" />
                  <span className="text-gray-900 dark:text-white">
                    {currentUser.lastLogin
                      ? new Date(currentUser.lastLogin).toLocaleString('pt-BR')
                      : 'Nunca'
                    }
                  </span>
                </div>
              </div>
            </div>

            {/* Permissions */}
            <div className="mt-8">
              <h5 className="text-md font-semibold text-gray-900 dark:text-white mb-4">
                Permissões
              </h5>
              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
                <div className="flex flex-wrap gap-2">
                  {currentUser.permissions.map((permission) => (
                    <span
                      key={permission}
                      className="px-3 py-1 bg-accent/10 text-accent text-sm rounded-full"
                    >
                      {permission}
                    </span>
                  ))}
                  {currentUser.permissions.length === 0 && (
                    <span className="text-gray-500 dark:text-gray-400 text-sm">
                      Nenhuma permissão específica
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
