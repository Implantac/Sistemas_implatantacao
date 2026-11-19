import React from 'react';
import { PageHeader } from '../layout/PageHeader';
import { BarChart3, TrendingUp, Users, DollarSign, Activity, Target, Zap, Globe, ShieldAlert } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { formatCurrency, toNumber } from '../../utils/formatters';
import { canViewProjectFinancials } from '../../utils/permissions';
import type { User } from '../../types';

interface AnalyticsProps {
  userRole?: User['role'];
}

export const Analytics: React.FC<AnalyticsProps> = ({ userRole = 'trainee' }) => {
  const { users, projects, tasks, companies } = useData();
  const canAccessAnalytics = canViewProjectFinancials(userRole);
  const activeProjects = projects.filter((project) => project.status === 'in_progress').length;
  const completedTasks = tasks.filter((task) => task.status === 'completed').length;
  const taskCompletionRate = tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0;
  const totalRevenue = companies.reduce((sum, company) => sum + toNumber(company.contractData?.value), 0);
  const activeUsers = users.filter((user) => user.isActive).length;
  const userGrowth = Math.min(100, Math.round((activeUsers / Math.max(users.length, 1)) * 100));
  const projectGrowth = projects.length > 0
    ? Math.round((activeProjects / projects.length) * 100)
    : 0;

  const analyticsData = {
    totalUsers: users.length,
    activeProjects,
    growthRate: taskCompletionRate,
    totalRevenue,
    userGrowth,
    projectGrowth,
    revenueGrowth: projects.length > 0 ? Math.round((totalRevenue / projects.length) / 1000) : 0
  };

  if (!canAccessAnalytics) {
    return (
      <div className="space-y-8 animate-fadeIn">
        <PageHeader
          title="Análise e Métricas"
          description="Acesso restrito para seu perfil de usuário"
          breadcrumbs={[
            { label: 'Dashboard', onClick: () => {} },
            { label: 'Analytics' }
          ]}
        />

        <div className="bg-white p-8 rounded-xl border border-gray-200 text-center">
          <ShieldAlert className="mx-auto h-12 w-12 text-amber-500 mb-4" />
          <h3 className="text-lg font-semibold text-primary mb-2">Acesso restrito</h3>
          <p className="text-gray-600">
            Apenas administradores e gerentes de projeto podem visualizar analytics.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fadeIn">
      <PageHeader
        title="Análise e Métricas"
        description="Visualize dados e métricas importantes da plataforma"
        breadcrumbs={[
          { label: 'Dashboard', onClick: () => {} },
          { label: 'Analytics' }
        ]}
      />
      
      {/* Main Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 p-6 rounded-2xl border border-blue-200/50 dark:border-blue-700/50 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">Total de Usuários</p>
              <p className="text-3xl font-bold text-blue-900 dark:text-blue-100">{analyticsData.totalUsers.toLocaleString()}</p>
            </div>
            <div className="p-3 bg-blue-500 rounded-2xl shadow-lg">
              <Users className="h-8 w-8 text-white" />
            </div>
          </div>
          <div className="mt-4 flex items-center">
            <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
            <span className="text-sm text-green-600 font-medium">+{analyticsData.userGrowth}% desde o mês passado</span>
          </div>
        </div>

        <div className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 p-6 rounded-2xl border border-green-200/50 dark:border-green-700/50 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-green-600 dark:text-green-400 uppercase tracking-wider">Projetos Ativos</p>
              <p className="text-3xl font-bold text-green-900 dark:text-green-100">{analyticsData.activeProjects}</p>
            </div>
            <div className="p-3 bg-green-500 rounded-2xl shadow-lg">
              <BarChart3 className="h-8 w-8 text-white" />
            </div>
          </div>
          <div className="mt-4 flex items-center">
            <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
            <span className="text-sm text-green-600 font-medium">+{analyticsData.projectGrowth}% desde o mês passado</span>
          </div>
        </div>

        <div className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 p-6 rounded-2xl border border-purple-200/50 dark:border-purple-700/50 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-purple-600 dark:text-purple-400 uppercase tracking-wider">Taxa de Crescimento</p>
              <p className="text-3xl font-bold text-purple-900 dark:text-purple-100">{analyticsData.growthRate}%</p>
            </div>
            <div className="p-3 bg-purple-500 rounded-2xl shadow-lg">
              <TrendingUp className="h-8 w-8 text-white" />
            </div>
          </div>
          <div className="mt-4 flex items-center">
            <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
            <span className="text-sm text-green-600 font-medium">+2% desde o mês passado</span>
          </div>
        </div>

        <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 dark:from-yellow-900/20 dark:to-yellow-800/20 p-6 rounded-2xl border border-yellow-200/50 dark:border-yellow-700/50 shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-yellow-600 dark:text-yellow-400 uppercase tracking-wider">Receita Total</p>
              <p className="text-3xl font-bold text-yellow-900 dark:text-yellow-100">{formatCurrency(analyticsData.totalRevenue)}</p>
            </div>
            <div className="p-3 bg-yellow-500 rounded-2xl shadow-lg">
              <DollarSign className="h-8 w-8 text-white" />
            </div>
          </div>
          <div className="mt-4 flex items-center">
            <TrendingUp className="h-4 w-4 text-green-500 mr-1" />
            <span className="text-sm text-green-600 font-medium">+{analyticsData.revenueGrowth}% desde o mês passado</span>
          </div>
        </div>
      </div>

      {/* Analytics Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm p-8 rounded-2xl border border-gray-200/50 dark:border-gray-700/50 shadow-soft">
          <div className="flex items-center space-x-3 mb-6">
            <div className="p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl shadow-lg">
              <Activity className="h-6 w-6 text-white" />
            </div>
            <h3 className="text-xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              Visão Geral de Analytics
            </h3>
          </div>
          
          <div className="space-y-4 text-gray-600 dark:text-gray-300">
            <p className="text-lg leading-relaxed">
              Esta seção apresenta métricas importantes da plataforma, incluindo:
            </p>
            <ul className="space-y-3">
              <li className="flex items-center space-x-3">
                <div className="w-2 h-2 bg-accent rounded-full"></div>
                <span>Análise de usuários e engajamento</span>
              </li>
              <li className="flex items-center space-x-3">
                <div className="w-2 h-2 bg-accent rounded-full"></div>
                <span>Performance de projetos</span>
              </li>
              <li className="flex items-center space-x-3">
                <div className="w-2 h-2 bg-accent rounded-full"></div>
                <span>Métricas financeiras</span>
              </li>
              <li className="flex items-center space-x-3">
                <div className="w-2 h-2 bg-accent rounded-full"></div>
                <span>Tendências de crescimento</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm p-8 rounded-2xl border border-gray-200/50 dark:border-gray-700/50 shadow-soft">
          <div className="flex items-center space-x-3 mb-6">
            <div className="p-3 bg-gradient-to-br from-green-500 to-green-600 rounded-2xl shadow-lg">
              <Target className="h-6 w-6 text-white" />
            </div>
            <h3 className="text-xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              Metas e Objetivos
            </h3>
          </div>
          
          <div className="space-y-6">
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Meta de Usuários</span>
                <span className="text-sm font-bold text-primary dark:text-white">82%</span>
              </div>
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3">
                <div className="bg-gradient-to-r from-blue-500 to-blue-600 h-3 rounded-full shadow-lg" style={{ width: '82%' }}></div>
              </div>
            </div>
            
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Meta de Receita</span>
                <span className="text-sm font-bold text-primary dark:text-white">67%</span>
              </div>
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3">
                <div className="bg-gradient-to-r from-green-500 to-green-600 h-3 rounded-full shadow-lg" style={{ width: '67%' }}></div>
              </div>
            </div>
            
            <div>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Meta de Projetos</span>
                <span className="text-sm font-bold text-primary dark:text-white">94%</span>
              </div>
              <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3">
                <div className="bg-gradient-to-r from-purple-500 to-purple-600 h-3 rounded-full shadow-lg" style={{ width: '94%' }}></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Performance Insights */}
      <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm p-8 rounded-2xl border border-gray-200/50 dark:border-gray-700/50 shadow-soft">
        <div className="flex items-center space-x-3 mb-6">
          <div className="p-3 bg-gradient-to-br from-orange-500 to-orange-600 rounded-2xl shadow-lg">
            <Zap className="h-6 w-6 text-white" />
          </div>
          <h3 className="text-xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            Insights de Performance
          </h3>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center p-6 bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 rounded-xl border border-blue-200/50 dark:border-blue-700/50">
            <Globe className="h-8 w-8 text-blue-600 mx-auto mb-3" />
            <div className="text-2xl font-bold text-blue-900 dark:text-blue-100 mb-1">98.5%</div>
            <div className="text-sm text-blue-700 dark:text-blue-300 font-medium">Uptime do Sistema</div>
          </div>
          
          <div className="text-center p-6 bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 rounded-xl border border-green-200/50 dark:border-green-700/50">
            <Activity className="h-8 w-8 text-green-600 mx-auto mb-3" />
            <div className="text-2xl font-bold text-green-900 dark:text-green-100 mb-1">2.3s</div>
            <div className="text-sm text-green-700 dark:text-green-300 font-medium">Tempo de Resposta</div>
          </div>
          
          <div className="text-center p-6 bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 rounded-xl border border-purple-200/50 dark:border-purple-700/50">
            <Target className="h-8 w-8 text-purple-600 mx-auto mb-3" />
            <div className="text-2xl font-bold text-purple-900 dark:text-purple-100 mb-1">94.2%</div>
            <div className="text-sm text-purple-700 dark:text-purple-300 font-medium">Taxa de Sucesso</div>
          </div>
        </div>
      </div>
    </div>
  );
};
