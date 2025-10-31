import React from 'react';
import { AlertTriangle, Shield, TrendingUp, Clock } from 'lucide-react';
import { Risk } from '../../types';

interface RisksSummaryProps {
  risks: Risk[];
}

const getRiskLevelColor = (level: Risk['level']) => {
  switch (level) {
    case 'critical':
      return 'bg-red-100 text-red-800 border-red-200';
    case 'high':
      return 'bg-orange-100 text-orange-800 border-orange-200';
    case 'medium':
      return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    default:
      return 'bg-green-100 text-green-800 border-green-200';
  }
};

const getRiskLevelLabel = (level: Risk['level']) => {
  switch (level) {
    case 'critical':
      return 'Crítico';
    case 'high':
      return 'Alto';
    case 'medium':
      return 'Médio';
    default:
      return 'Baixo';
  }
};

const getStatusIcon = (status: Risk['status']) => {
  switch (status) {
    case 'resolved':
      return <Shield size={16} className="text-green-500" />;
    case 'mitigating':
      return <TrendingUp size={16} className="text-blue-500" />;
    case 'analyzing':
      return <Clock size={16} className="text-yellow-500" />;
    default:
      return <AlertTriangle size={16} className="text-red-500" />;
  }
};

const getStatusLabel = (status: Risk['status']) => {
  switch (status) {
    case 'resolved':
      return 'Resolvido';
    case 'mitigating':
      return 'Mitigando';
    case 'analyzing':
      return 'Analisando';
    default:
      return 'Identificado';
  }
};

export const RisksSummary: React.FC<RisksSummaryProps> = ({ risks }) => {
  const riskStats = {
    total: risks.length,
    critical: risks.filter(r => r.level === 'critical').length,
    high: risks.filter(r => r.level === 'high').length,
    medium: risks.filter(r => r.level === 'medium').length,
    low: risks.filter(r => r.level === 'low').length,
  };

  return (
    <div className="bg-white p-6 rounded-xl border border-gray-200">
      <h3 className="text-lg font-semibold text-primary mb-4">Controle de Riscos</h3>
      
      {/* Risk Level Distribution */}
      <div className="grid grid-cols-2 gap-3 mb-6">
        <div className="text-center p-3 bg-red-50 rounded-lg border border-red-200">
          <div className="text-xl font-bold text-danger">{riskStats.critical}</div>
          <div className="text-xs text-red-700">Críticos</div>
        </div>
        <div className="text-center p-3 bg-orange-50 rounded-lg border border-orange-200">
          <div className="text-xl font-bold text-warning">{riskStats.high}</div>
          <div className="text-xs text-orange-700">Altos</div>
        </div>
        <div className="text-center p-3 bg-yellow-50 rounded-lg border border-yellow-200">
          <div className="text-xl font-bold text-yellow">{riskStats.medium}</div>
          <div className="text-xs text-yellow-700">Médios</div>
        </div>
        <div className="text-center p-3 bg-green-50 rounded-lg border border-green-200">
          <div className="text-xl font-bold text-success">{riskStats.low}</div>
          <div className="text-xs text-green-700">Baixos</div>
        </div>
      </div>

      {/* Recent Risks */}
      <div className="space-y-3">
        <h4 className="font-medium text-primary">Riscos Ativos</h4>
        {risks.map((risk) => (
          <div key={risk.id} className="border border-gray-200 rounded-lg p-3">
            <div className="flex items-start justify-between mb-2">
              <div className="flex items-center space-x-2">
                {getStatusIcon(risk.status)}
                <h5 className="font-medium text-primary text-sm">{risk.title}</h5>
              </div>
              <span className={`px-2 py-1 rounded-full text-xs font-medium border ${getRiskLevelColor(risk.level)}`}>
                {getRiskLevelLabel(risk.level)}
              </span>
            </div>
            
            <div className="grid grid-cols-2 gap-4 text-xs text-gray-600 mb-2">
              <div>Probabilidade: {risk.probability}%</div>
              <div>Impacto: {risk.impact}%</div>
            </div>
            
            <div className="flex items-center justify-between">
              <span className="text-xs text-gray-500">{getStatusLabel(risk.status)}</span>
              <span className="text-xs text-gray-500">
                {new Date(risk.createdAt).toLocaleDateString('pt-BR')}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};