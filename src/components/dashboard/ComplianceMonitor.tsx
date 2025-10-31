import React, { useState } from 'react';
import { Shield, CheckCircle, AlertTriangle, FileText, Calendar, Users, Lock, Eye } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';

interface ComplianceItem {
  id: string;
  title: string;
  description: string;
  status: 'compliant' | 'non_compliant' | 'pending' | 'review';
  category: 'security' | 'privacy' | 'audit' | 'regulatory';
  lastCheck: string;
  nextCheck: string;
  responsible: string;
  documents: string[];
  riskLevel: 'low' | 'medium' | 'high';
}

export const ComplianceMonitor: React.FC = () => {
  const { showInfo, showSuccess } = useToast();
  const [selectedCategory, setSelectedCategory] = useState('all');
  
  const [complianceItems] = useState<ComplianceItem[]>([
    {
      id: '1',
      title: 'LGPD - Lei Geral de Proteção de Dados',
      description: 'Conformidade com a Lei Geral de Proteção de Dados Pessoais',
      status: 'compliant',
      category: 'privacy',
      lastCheck: '2024-03-01',
      nextCheck: '2024-06-01',
      responsible: 'Maria Silva',
      documents: ['Política de Privacidade', 'Termo de Consentimento', 'Relatório DPO'],
      riskLevel: 'low'
    },
    {
      id: '2',
      title: 'ISO 27001 - Segurança da Informação',
      description: 'Certificação de Sistema de Gestão de Segurança da Informação',
      status: 'review',
      category: 'security',
      lastCheck: '2024-02-15',
      nextCheck: '2024-03-15',
      responsible: 'João Santos',
      documents: ['Política de Segurança', 'Análise de Riscos', 'Plano de Continuidade'],
      riskLevel: 'medium'
    },
    {
      id: '3',
      title: 'SOX - Sarbanes-Oxley',
      description: 'Controles internos para relatórios financeiros',
      status: 'pending',
      category: 'audit',
      lastCheck: '2024-01-30',
      nextCheck: '2024-03-30',
      responsible: 'Ana Costa',
      documents: ['Controles Internos', 'Matriz de Riscos', 'Testes de Efetividade'],
      riskLevel: 'high'
    },
    {
      id: '4',
      title: 'GDPR - Regulamento Geral de Proteção de Dados',
      description: 'Conformidade com regulamentação europeia de dados',
      status: 'compliant',
      category: 'regulatory',
      lastCheck: '2024-02-28',
      nextCheck: '2024-05-28',
      responsible: 'Maria Silva',
      documents: ['Privacy Policy', 'Data Processing Agreement', 'Impact Assessment'],
      riskLevel: 'low'
    }
  ]);

  const getStatusIcon = (status: ComplianceItem['status']) => {
    switch (status) {
      case 'compliant':
        return <CheckCircle size={20} className="text-green-500" />;
      case 'non_compliant':
        return <AlertTriangle size={20} className="text-red-500" />;
      case 'pending':
        return <Calendar size={20} className="text-yellow-500" />;
      case 'review':
        return <Eye size={20} className="text-blue-500" />;
      default:
        return <Shield size={20} className="text-gray-500" />;
    }
  };

  const getStatusColor = (status: ComplianceItem['status']) => {
    switch (status) {
      case 'compliant':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'non_compliant':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'review':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusLabel = (status: ComplianceItem['status']) => {
    switch (status) {
      case 'compliant':
        return 'Conforme';
      case 'non_compliant':
        return 'Não Conforme';
      case 'pending':
        return 'Pendente';
      case 'review':
        return 'Em Revisão';
      default:
        return 'Desconhecido';
    }
  };

  const getRiskColor = (risk: ComplianceItem['riskLevel']) => {
    switch (risk) {
      case 'high':
        return 'bg-red-500';
      case 'medium':
        return 'bg-yellow-500';
      default:
        return 'bg-green-500';
    }
  };

  const getCategoryIcon = (category: ComplianceItem['category']) => {
    switch (category) {
      case 'security':
        return <Lock size={16} className="text-blue-600" />;
      case 'privacy':
        return <Shield size={16} className="text-purple-600" />;
      case 'audit':
        return <FileText size={16} className="text-orange-600" />;
      case 'regulatory':
        return <Users size={16} className="text-green-600" />;
      default:
        return <Shield size={16} className="text-gray-600" />;
    }
  };

  const filteredItems = selectedCategory === 'all' 
    ? complianceItems 
    : complianceItems.filter(item => item.category === selectedCategory);

  const complianceStats = {
    total: complianceItems.length,
    compliant: complianceItems.filter(i => i.status === 'compliant').length,
    pending: complianceItems.filter(i => i.status === 'pending').length,
    nonCompliant: complianceItems.filter(i => i.status === 'non_compliant').length,
    overallScore: Math.round((complianceItems.filter(i => i.status === 'compliant').length / complianceItems.length) * 100)
  };

  const handleRunAudit = (item: ComplianceItem) => {
    showInfo('Auditoria', `Executando auditoria para: ${item.title}`);
  };

  return (
    <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-2xl border border-gray-200/50 dark:border-gray-700/50 shadow-soft p-8">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <div className="p-3 bg-gradient-to-br from-green-500 to-emerald-600 rounded-2xl shadow-lg">
            <Shield className="h-6 w-6 text-white" />
          </div>
          <h3 className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            Monitor de Compliance
          </h3>
        </div>
        
        <div className="flex items-center space-x-4">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-4 py-2 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-accent focus:border-transparent"
          >
            <option value="all">Todas as Categorias</option>
            <option value="security">Segurança</option>
            <option value="privacy">Privacidade</option>
            <option value="audit">Auditoria</option>
            <option value="regulatory">Regulatório</option>
          </select>
          
          <div className={`px-4 py-2 rounded-xl font-bold text-white shadow-lg ${
            complianceStats.overallScore >= 90 ? 'bg-green-500' :
            complianceStats.overallScore >= 70 ? 'bg-yellow-500' : 'bg-red-500'
          }`}>
            Score: {complianceStats.overallScore}%
          </div>
        </div>
      </div>

      {/* Compliance Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
        <div className="bg-green-50 dark:bg-green-900/20 p-6 rounded-xl border border-green-200 dark:border-green-700">
          <div className="flex items-center space-x-3">
            <CheckCircle size={24} className="text-green-600" />
            <div>
              <div className="text-2xl font-bold text-green-900 dark:text-green-100">{complianceStats.compliant}</div>
              <div className="text-sm text-green-700 dark:text-green-300">Conformes</div>
            </div>
          </div>
        </div>

        <div className="bg-yellow-50 dark:bg-yellow-900/20 p-6 rounded-xl border border-yellow-200 dark:border-yellow-700">
          <div className="flex items-center space-x-3">
            <Calendar size={24} className="text-yellow-600" />
            <div>
              <div className="text-2xl font-bold text-yellow-900 dark:text-yellow-100">{complianceStats.pending}</div>
              <div className="text-sm text-yellow-700 dark:text-yellow-300">Pendentes</div>
            </div>
          </div>
        </div>

        <div className="bg-red-50 dark:bg-red-900/20 p-6 rounded-xl border border-red-200 dark:border-red-700">
          <div className="flex items-center space-x-3">
            <AlertTriangle size={24} className="text-red-600" />
            <div>
              <div className="text-2xl font-bold text-red-900 dark:text-red-100">{complianceStats.nonCompliant}</div>
              <div className="text-sm text-red-700 dark:text-red-300">Não Conformes</div>
            </div>
          </div>
        </div>

        <div className="bg-blue-50 dark:bg-blue-900/20 p-6 rounded-xl border border-blue-200 dark:border-blue-700">
          <div className="flex items-center space-x-3">
            <FileText size={24} className="text-blue-600" />
            <div>
              <div className="text-2xl font-bold text-blue-900 dark:text-blue-100">{complianceStats.total}</div>
              <div className="text-sm text-blue-700 dark:text-blue-300">Total de Itens</div>
            </div>
          </div>
        </div>
      </div>

      {/* Compliance Items */}
      <div className="space-y-4">
        {filteredItems.map((item) => (
          <div key={item.id} className="bg-white/80 dark:bg-gray-700/80 backdrop-blur-sm p-6 rounded-xl border border-gray-200/50 dark:border-gray-600/50 hover:shadow-lg transition-all duration-300">
            <div className="flex items-start justify-between">
              <div className="flex items-start space-x-4 flex-1">
                <div className="flex flex-col items-center space-y-2">
                  {getStatusIcon(item.status)}
                  <div className={`w-3 h-3 rounded-full ${getRiskColor(item.riskLevel)}`} title={`Risco ${item.riskLevel}`} />
                </div>
                
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-2">
                    {getCategoryIcon(item.category)}
                    <h4 className="text-lg font-semibold text-primary dark:text-white">{item.title}</h4>
                    <span className={`inline-flex px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(item.status)}`}>
                      {getStatusLabel(item.status)}
                    </span>
                  </div>
                  
                  <p className="text-gray-600 dark:text-gray-300 mb-4">{item.description}</p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                    <div>
                      <span className="text-gray-600 dark:text-gray-300">Última Verificação:</span>
                      <div className="font-medium text-primary dark:text-white">
                        {new Date(item.lastCheck).toLocaleDateString('pt-BR')}
                      </div>
                    </div>
                    <div>
                      <span className="text-gray-600 dark:text-gray-300">Próxima Verificação:</span>
                      <div className="font-medium text-primary dark:text-white">
                        {new Date(item.nextCheck).toLocaleDateString('pt-BR')}
                      </div>
                    </div>
                    <div>
                      <span className="text-gray-600 dark:text-gray-300">Responsável:</span>
                      <div className="font-medium text-primary dark:text-white">{item.responsible}</div>
                    </div>
                  </div>

                  <div className="mt-4">
                    <span className="text-sm text-gray-600 dark:text-gray-300">Documentos:</span>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {item.documents.map((doc, index) => (
                        <span key={index} className="bg-gray-100 dark:bg-gray-600 text-gray-700 dark:text-gray-300 px-2 py-1 rounded-full text-xs">
                          {doc}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-col space-y-2">
                <button
                  onClick={() => handleRunAudit(item)}
                  className="bg-blue-500 text-white px-4 py-2 rounded-lg hover:bg-blue-600 transition-colors text-sm"
                >
                  Auditar
                </button>
                <button
                  onClick={() => showInfo('Documentos', `Visualizando documentos de ${item.title}`)}
                  className="bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600 transition-colors text-sm"
                >
                  Documentos
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Compliance Score Breakdown */}
      <div className="mt-8 bg-gradient-to-r from-green-50 to-blue-50 dark:from-green-900/20 dark:to-blue-900/20 p-6 rounded-xl border border-green-200 dark:border-green-700">
        <h4 className="text-lg font-semibold text-primary dark:text-white mb-4">Análise de Conformidade</h4>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <div className="text-sm text-gray-600 dark:text-gray-300 mb-2">Score Geral de Compliance</div>
            <div className="flex items-center space-x-3">
              <div className="flex-1 bg-gray-200 dark:bg-gray-600 rounded-full h-4">
                <div 
                  className={`h-4 rounded-full transition-all duration-500 ${
                    complianceStats.overallScore >= 90 ? 'bg-green-500' :
                    complianceStats.overallScore >= 70 ? 'bg-yellow-500' : 'bg-red-500'
                  }`}
                  style={{ width: `${complianceStats.overallScore}%` }}
                />
              </div>
              <span className="text-2xl font-bold text-primary dark:text-white">{complianceStats.overallScore}%</span>
            </div>
          </div>
          
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-600 dark:text-gray-300">Itens Conformes:</span>
              <span className="font-bold text-green-600">{complianceStats.compliant}/{complianceStats.total}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-600 dark:text-gray-300">Pendentes:</span>
              <span className="font-bold text-yellow-600">{complianceStats.pending}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-600 dark:text-gray-300">Não Conformes:</span>
              <span className="font-bold text-red-600">{complianceStats.nonCompliant}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};