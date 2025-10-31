import React from 'react';
import { AlertTriangle, Shield, TrendingUp, Clock, User, Edit, Trash2 } from 'lucide-react';
import { Risk } from '../../types';

interface RiskCardProps {
  risk: Risk;
  onEdit?: () => void;
  onDelete?: () => void;
}

const getRiskLevelColor = (level: Risk['level']) => {
  switch (level) {
    case 'critical':
      return 'bg-red-500';
    case 'high':
      return 'bg-orange-500';
    case 'medium':
      return 'bg-yellow-500';
    default:
      return 'bg-green-500';
  }
};

const getRiskLevelBorder = (level: Risk['level']) => {
  switch (level) {
    case 'critical':
      return 'border-red-200';
    case 'high':
      return 'border-orange-200';
    case 'medium':
      return 'border-yellow-200';
    default:
      return 'border-green-200';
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
      return <Shield size={18} className="text-green-500" />;
    case 'mitigating':
      return <TrendingUp size={18} className="text-blue-500" />;
    case 'analyzing':
      return <Clock size={18} className="text-yellow-500" />;
    default:
      return <AlertTriangle size={18} className="text-red-500" />;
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

const getStatusColor = (status: Risk['status']) => {
  switch (status) {
    case 'resolved':
      return 'bg-green-100 text-green-800 border-green-200';
    case 'mitigating':
      return 'bg-blue-100 text-blue-800 border-blue-200';
    case 'analyzing':
      return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    default:
      return 'bg-red-100 text-red-800 border-red-200';
  }
};

export const RiskCard: React.FC<RiskCardProps> = ({ risk, onEdit, onDelete }) => {
  const riskScore = (risk.probability * risk.impact) / 100;

  return (
    <div className={`bg-white dark:bg-gray-800 border-2 rounded-lg p-6 hover:shadow-lg transition-all duration-200 ${getRiskLevelBorder(risk.level)}`}>
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center space-x-3">
          {getStatusIcon(risk.status)}
          <div>
            <h3 className="font-semibold text-gray-900 dark:text-white">{risk.title}</h3>
            <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(risk.status)}`}>
              {getStatusLabel(risk.status)}
            </span>
          </div>
        </div>
        <div className="flex items-center space-x-3">
          <div className={`w-3 h-3 rounded-full ${getRiskLevelColor(risk.level)}`} />
          <span className="text-sm font-medium text-gray-600">{getRiskLevelLabel(risk.level)}</span>
          {(onEdit || onDelete) && (
            <div className="flex items-center space-x-1">
              {onEdit && (
                <button
                  onClick={onEdit}
                  className="p-1 text-gray-500 hover:text-blue-600 dark:text-gray-400 dark:hover:text-blue-400 rounded"
                  title="Editar"
                >
                  <Edit size={14} />
                </button>
              )}
              {onDelete && (
                <button
                  onClick={onDelete}
                  className="p-1 text-gray-500 hover:text-red-600 dark:text-gray-400 dark:hover:text-red-400 rounded"
                  title="Excluir"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Description */}
      <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">{risk.description}</p>

      {/* Risk Metrics */}
      <div className="grid grid-cols-3 gap-4 mb-4">
        <div className="text-center p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
          <div className="text-lg font-bold text-gray-900 dark:text-white">{risk.probability}%</div>
          <div className="text-xs text-gray-600 dark:text-gray-400">Probabilidade</div>
        </div>
        <div className="text-center p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
          <div className="text-lg font-bold text-gray-900 dark:text-white">{risk.impact}%</div>
          <div className="text-xs text-gray-600 dark:text-gray-400">Impacto</div>
        </div>
        <div className="text-center p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
          <div className="text-lg font-bold text-gray-900 dark:text-white">{riskScore.toFixed(1)}</div>
          <div className="text-xs text-gray-600 dark:text-gray-400">Score</div>
        </div>
      </div>

      {/* Mitigation */}
      <div className="mb-4">
        <h4 className="text-sm font-medium text-gray-900 dark:text-white mb-2">Plano de Mitigação</h4>
        <p className="text-sm text-gray-600 dark:text-gray-300 bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg border border-blue-200 dark:border-blue-700">
          {risk.mitigation}
        </p>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between text-sm text-gray-500 dark:text-gray-400">
        <div className="flex items-center space-x-2">
          <User size={14} />
          <span>{risk.owner.name}</span>
        </div>
        <span>{new Date(risk.createdAt).toLocaleDateString('pt-BR')}</span>
      </div>
    </div>
  );
};