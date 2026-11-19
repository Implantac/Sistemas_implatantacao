import React, { useState } from 'react';
import { Building2, Users, Globe, Shield, Zap, Target, Award, TrendingUp, Database, Lock, Cloud, Cpu } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';

interface EnterpriseFeature {
  id: string;
  title: string;
  description: string;
  icon: React.ComponentType<{ size?: string | number; className?: string }>;
  status: 'active' | 'beta' | 'coming_soon';
  usage: number;
  category: 'automation' | 'analytics' | 'security' | 'integration' | 'infrastructure';
  tier: 'standard' | 'premium' | 'enterprise';
  benefits: string[];
  technicalSpecs: string[];
}

export const EnterpriseFeatures: React.FC = () => {
  const { showInfo, showSuccess } = useToast();
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedTier, setSelectedTier] = useState('all');

  const features: EnterpriseFeature[] = [
    {
      id: 'multi_tenant',
      title: 'Multi-Tenant Architecture',
      description: 'Isolamento completo de dados entre empresas com segurança enterprise-grade',
      icon: Building2,
      status: 'active',
      usage: 98,
      category: 'security',
      tier: 'enterprise',
      benefits: ['Isolamento total de dados', 'Escalabilidade infinita', 'Compliance automático'],
      technicalSpecs: ['Row-level security', 'Tenant isolation', 'Shared infrastructure']
    },
    {
      id: 'advanced_rbac',
      title: 'RBAC Granular',
      description: 'Sistema de controle de acesso baseado em funções com granularidade de campo',
      icon: Shield,
      status: 'active',
      usage: 95,
      category: 'security',
      tier: 'premium',
      benefits: ['Controle fino de permissões', 'Auditoria completa', 'Compliance LGPD'],
      technicalSpecs: ['Field-level permissions', 'Role inheritance', 'Dynamic policies']
    },
    {
      id: 'ai_automation',
      title: 'Automação com IA',
      description: 'Workflows inteligentes que se adaptam automaticamente aos padrões de uso',
      icon: Zap,
      status: 'beta',
      usage: 67,
      category: 'automation',
      tier: 'enterprise',
      benefits: ['Redução 60% tempo manual', 'Predição de problemas', 'Auto-otimização'],
      technicalSpecs: ['Machine Learning', 'Pattern recognition', 'Predictive analytics']
    },
    {
      id: 'predictive_analytics',
      title: 'Analytics Preditivo',
      description: 'Previsões baseadas em machine learning para otimização de recursos',
      icon: TrendingUp,
      status: 'active',
      usage: 89,
      category: 'analytics',
      tier: 'premium',
      benefits: ['Previsão de riscos', 'Otimização de recursos', 'ROI aumentado'],
      technicalSpecs: ['Time series analysis', 'Anomaly detection', 'Forecasting models']
    },
    {
      id: 'global_deployment',
      title: 'Deployment Global',
      description: 'Infraestrutura distribuída globalmente com CDN e edge computing',
      icon: Globe,
      status: 'active',
      usage: 92,
      category: 'infrastructure',
      tier: 'enterprise',
      benefits: ['Latência < 100ms global', 'Alta disponibilidade', 'Disaster recovery'],
      technicalSpecs: ['Multi-region deployment', 'Edge computing', 'Global load balancing']
    },
    {
      id: 'enterprise_sso',
      title: 'Enterprise SSO',
      description: 'Single Sign-On com integração SAML, OAuth2 e Active Directory',
      icon: Users,
      status: 'active',
      usage: 87,
      category: 'security',
      tier: 'premium',
      benefits: ['Login único', 'Integração AD', 'Segurança centralizada'],
      technicalSpecs: ['SAML 2.0', 'OAuth 2.0/OIDC', 'LDAP integration']
    },
    {
      id: 'compliance_suite',
      title: 'Compliance Suite',
      description: 'Ferramentas completas para LGPD, GDPR, SOX e outras regulamentações',
      icon: Award,
      status: 'active',
      usage: 94,
      category: 'security',
      tier: 'enterprise',
      benefits: ['Compliance automático', 'Auditoria contínua', 'Relatórios regulatórios'],
      technicalSpecs: ['Data lineage', 'Audit trails', 'Regulatory reporting']
    },
    {
      id: 'advanced_reporting',
      title: 'Relatórios Executivos',
      description: 'Dashboards executivos com insights de negócio e KPIs estratégicos',
      icon: Target,
      status: 'active',
      usage: 91,
      category: 'analytics',
      tier: 'premium',
      benefits: ['Insights em tempo real', 'Dashboards personalizados', 'Alertas inteligentes'],
      technicalSpecs: ['Real-time dashboards', 'Custom KPIs', 'Automated insights']
    },
    {
      id: 'quantum_security',
      title: 'Quantum-Safe Security',
      description: 'Criptografia resistente a computação quântica para máxima segurança',
      icon: Lock,
      status: 'coming_soon',
      usage: 0,
      category: 'security',
      tier: 'enterprise',
      benefits: ['Segurança futura', 'Criptografia avançada', 'Proteção quântica'],
      technicalSpecs: ['Post-quantum cryptography', 'Lattice-based encryption', 'Quantum key distribution']
    },
    {
      id: 'edge_computing',
      title: 'Edge Computing',
      description: 'Processamento distribuído na borda para latência ultra-baixa',
      icon: Cpu,
      status: 'beta',
      usage: 45,
      category: 'infrastructure',
      tier: 'enterprise',
      benefits: ['Latência < 10ms', 'Processamento local', 'Offline capability'],
      technicalSpecs: ['Edge nodes', 'Local processing', 'Sync mechanisms']
    },
    {
      id: 'blockchain_audit',
      title: 'Blockchain Audit Trail',
      description: 'Trilha de auditoria imutável usando tecnologia blockchain',
      icon: Database,
      status: 'coming_soon',
      usage: 0,
      category: 'security',
      tier: 'enterprise',
      benefits: ['Auditoria imutável', 'Transparência total', 'Compliance avançado'],
      technicalSpecs: ['Immutable ledger', 'Smart contracts', 'Distributed consensus']
    },
    {
      id: 'hybrid_cloud',
      title: 'Hybrid Cloud',
      description: 'Arquitetura híbrida para máxima flexibilidade e controle',
      icon: Cloud,
      status: 'active',
      usage: 76,
      category: 'infrastructure',
      tier: 'enterprise',
      benefits: ['Flexibilidade total', 'Controle de dados', 'Otimização de custos'],
      technicalSpecs: ['Multi-cloud support', 'On-premise integration', 'Seamless migration']
    }
  ];

  const getStatusColor = (status: EnterpriseFeature['status']) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800 border-green-200 dark:bg-green-900/20 dark:text-green-300 dark:border-green-700';
      case 'beta':
        return 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-700';
      case 'coming_soon':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-300 dark:border-yellow-700';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-900/20 dark:text-gray-300 dark:border-gray-700';
    }
  };

  const getStatusLabel = (status: EnterpriseFeature['status']) => {
    switch (status) {
      case 'active':
        return '✅ Ativo';
      case 'beta':
        return '🧪 Beta';
      case 'coming_soon':
        return '🚀 Em Breve';
      default:
        return '❓ Indefinido';
    }
  };

  const getTierColor = (tier: EnterpriseFeature['tier']) => {
    switch (tier) {
      case 'enterprise':
        return 'bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-900/20 dark:text-purple-300 dark:border-purple-700';
      case 'premium':
        return 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-700';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-900/20 dark:text-gray-300 dark:border-gray-700';
    }
  };

  const getCategoryColor = (category: EnterpriseFeature['category']) => {
    switch (category) {
      case 'automation':
        return 'from-orange-500 to-red-600';
      case 'analytics':
        return 'from-blue-500 to-indigo-600';
      case 'security':
        return 'from-red-500 to-pink-600';
      case 'integration':
        return 'from-green-500 to-teal-600';
      case 'infrastructure':
        return 'from-purple-500 to-violet-600';
      default:
        return 'from-gray-500 to-gray-600';
    }
  };

  const filteredFeatures = features.filter(feature => {
    const categoryMatch = selectedCategory === 'all' || feature.category === selectedCategory;
    const tierMatch = selectedTier === 'all' || feature.tier === selectedTier;
    return categoryMatch && tierMatch;
  });

  const handleFeatureAction = (feature: EnterpriseFeature) => {
    if (feature.status === 'active') {
      showSuccess('Feature Ativa', `${feature.title} está funcionando perfeitamente com ${feature.usage}% de utilização`);
    } else if (feature.status === 'beta') {
      showInfo('Feature Beta', `${feature.title} está em fase de testes - ${feature.usage}% de adoção`);
    } else {
      showInfo('Em Desenvolvimento', `${feature.title} será lançado em breve`);
    }
  };

  const activeFeatures = features.filter(f => f.status === 'active').length;
  const averageUsage = features.filter(f => f.status === 'active').reduce((sum, f) => sum + f.usage, 0) / features.filter(f => f.status === 'active').length;

  return (
    <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-3xl border border-gray-200/50 dark:border-gray-700/50 shadow-2xl p-8">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center space-x-4">
          <div className="p-4 bg-gradient-to-br from-purple-500 via-indigo-500 to-blue-500 rounded-2xl shadow-xl">
            <Building2 size={32} className="text-white" />
          </div>
          <div>
            <h2 className="text-3xl font-bold bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 bg-clip-text text-transparent">
              Enterprise Features
            </h2>
            <p className="text-gray-600 dark:text-gray-300 text-lg font-medium">
              Recursos avançados para organizações de grande porte
            </p>
          </div>
        </div>
        
        <div className="flex items-center space-x-4">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-6 py-3 bg-white dark:bg-gray-700 border-2 border-gray-200 dark:border-gray-600 rounded-2xl focus:ring-4 focus:ring-accent/20 focus:border-accent transition-all duration-300 shadow-lg"
          >
            <option value="all">Todas as Categorias</option>
            <option value="automation">🤖 Automação</option>
            <option value="analytics">📊 Analytics</option>
            <option value="security">🔒 Segurança</option>
            <option value="integration">🔗 Integração</option>
            <option value="infrastructure">🏗️ Infraestrutura</option>
          </select>
          
          <select
            value={selectedTier}
            onChange={(e) => setSelectedTier(e.target.value)}
            className="px-6 py-3 bg-white dark:bg-gray-700 border-2 border-gray-200 dark:border-gray-600 rounded-2xl focus:ring-4 focus:ring-accent/20 focus:border-accent transition-all duration-300 shadow-lg"
          >
            <option value="all">Todos os Tiers</option>
            <option value="standard">📦 Standard</option>
            <option value="premium">⭐ Premium</option>
            <option value="enterprise">👑 Enterprise</option>
          </select>
        </div>
      </div>

      {/* Feature Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-gradient-to-br from-green-50 to-emerald-100 dark:from-green-900/20 dark:to-emerald-800/20 p-6 rounded-2xl border border-green-200/50 dark:border-green-700/50 shadow-lg">
          <div className="text-3xl font-bold text-green-900 dark:text-green-100 mb-2">{activeFeatures}</div>
          <div className="text-green-700 dark:text-green-300 font-semibold">Features Ativas</div>
        </div>
        
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 p-6 rounded-2xl border border-blue-200/50 dark:border-blue-700/50 shadow-lg">
          <div className="text-3xl font-bold text-blue-900 dark:text-blue-100 mb-2">{Math.round(averageUsage)}%</div>
          <div className="text-blue-700 dark:text-blue-300 font-semibold">Utilização Média</div>
        </div>
        
        <div className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 p-6 rounded-2xl border border-purple-200/50 dark:border-purple-700/50 shadow-lg">
          <div className="text-3xl font-bold text-purple-900 dark:text-purple-100 mb-2">99.9%</div>
          <div className="text-purple-700 dark:text-purple-300 font-semibold">Uptime SLA</div>
        </div>
        
        <div className="bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-900/20 dark:to-orange-800/20 p-6 rounded-2xl border border-orange-200/50 dark:border-orange-700/50 shadow-lg">
          <div className="text-3xl font-bold text-orange-900 dark:text-orange-100 mb-2">24/7</div>
          <div className="text-orange-700 dark:text-orange-300 font-semibold">Suporte Premium</div>
        </div>
      </div>

      {/* Features Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredFeatures.map((feature) => {
          const Icon = feature.icon;
          return (
            <div 
              key={feature.id} 
              className="group bg-white/90 dark:bg-gray-700/90 backdrop-blur-sm p-6 rounded-2xl border border-gray-200/50 dark:border-gray-600/50 shadow-lg hover:shadow-2xl transition-all duration-300 hover:scale-105 cursor-pointer relative overflow-hidden"
              onClick={() => handleFeatureAction(feature)}
            >
              <div className={`absolute inset-0 bg-gradient-to-br ${getCategoryColor(feature.category)} opacity-0 group-hover:opacity-10 transition-opacity duration-300`}></div>
              
              <div className="relative z-10">
                <div className="flex items-center justify-between mb-4">
                  <div className={`p-3 bg-gradient-to-br ${getCategoryColor(feature.category)} rounded-xl shadow-lg`}>
                    <Icon size={24} className="text-white" />
                  </div>
                  <div className="flex flex-col space-y-1">
                    <span className={`inline-flex px-3 py-1 rounded-full text-xs font-bold border ${getStatusColor(feature.status)} shadow-lg`}>
                      {getStatusLabel(feature.status)}
                    </span>
                    <span className={`inline-flex px-3 py-1 rounded-full text-xs font-bold border ${getTierColor(feature.tier)}`}>
                      {feature.tier === 'enterprise' ? '👑 Enterprise' : feature.tier === 'premium' ? '⭐ Premium' : '📦 Standard'}
                    </span>
                  </div>
                </div>
                
                <h3 className="text-lg font-bold text-primary dark:text-white mb-3">{feature.title}</h3>
                <p className="text-gray-600 dark:text-gray-300 text-sm mb-4 leading-relaxed">{feature.description}</p>
                
                {feature.status === 'active' && (
                  <div className="space-y-3 mb-4">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-gray-600 dark:text-gray-300 font-semibold">Utilização:</span>
                      <span className="font-bold text-primary dark:text-white">{feature.usage}%</span>
                    </div>
                    
                    <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-2">
                      <div
                        className={`bg-gradient-to-r ${getCategoryColor(feature.category)} h-2 rounded-full transition-all duration-500 shadow-lg`}
                        style={{ width: `${feature.usage}%` }}
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-3">
                  <div>
                    <h4 className="text-sm font-semibold text-primary dark:text-white mb-2">💼 Benefícios:</h4>
                    <ul className="space-y-1">
                      {feature.benefits.map((benefit, index) => (
                        <li key={index} className="text-xs text-gray-600 dark:text-gray-300 flex items-center space-x-2">
                          <div className="w-1 h-1 bg-accent rounded-full"></div>
                          <span>{benefit}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h4 className="text-sm font-semibold text-primary dark:text-white mb-2">⚙️ Especificações:</h4>
                    <ul className="space-y-1">
                      {feature.technicalSpecs.map((spec, index) => (
                        <li key={index} className="text-xs text-gray-500 dark:text-gray-400 flex items-center space-x-2">
                          <div className="w-1 h-1 bg-gray-400 rounded-full"></div>
                          <span>{spec}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
