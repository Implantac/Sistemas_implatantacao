import React, { useState } from 'react';
import {
  Radar,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Activity,
  DollarSign,
  Calendar,
  CheckCircle,
  Clock,
  ShieldAlert,
  BarChart3,
  ChevronDown,
  ChevronUp,
  Target,
} from 'lucide-react';
import { useExecutiveRadar } from '../../hooks/useExecutiveRadar';
import type { ProjectRadarSnapshot, EarlyWarning } from '../../types/radar';

const riskLevelConfig = {
  critical: { color: 'text-red-600', bg: 'bg-red-50', border: 'border-red-200', bar: 'bg-red-500', label: 'Crítico' },
  high: { color: 'text-orange-600', bg: 'bg-orange-50', border: 'border-orange-200', bar: 'bg-orange-500', label: 'Alto' },
  medium: { color: 'text-yellow-600', bg: 'bg-yellow-50', border: 'border-yellow-200', bar: 'bg-yellow-500', label: 'Médio' },
  low: { color: 'text-green-600', bg: 'bg-green-50', border: 'border-green-200', bar: 'bg-green-500', label: 'Baixo' },
};

const warningTypeConfig: Record<string, { icon: React.ReactNode; label: string }> = {
  delay: { icon: <Clock size={16} />, label: 'Atraso' },
  budget_overrun: { icon: <DollarSign size={16} />, label: 'Orçamento' },
  blocked: { icon: <ShieldAlert size={16} />, label: 'Bloqueio' },
  risk_spike: { icon: <AlertTriangle size={16} />, label: 'Risco' },
  slippage: { icon: <TrendingDown size={16} />, label: 'Deslizamento' },
};

function RiskGauge({ score, level }: { score: number; level: string }) {
  const config = riskLevelConfig[level as keyof typeof riskLevelConfig] || riskLevelConfig.low;
  const circumference = 2 * Math.PI * 40;
  const offset = circumference - (score / 100) * circumference;

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-24 h-24">
        <svg className="transform -rotate-90 w-24 h-24">
          <circle cx="48" cy="48" r="40" stroke="#e5e7eb" strokeWidth="8" fill="none" />
          <circle
            cx="48"
            cy="48"
            r="40"
            stroke="currentColor"
            strokeWidth="8"
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className={config.color}
            strokeLinecap="round"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`text-xl font-bold ${config.color}`}>{score}</span>
          <span className="text-xs text-gray-500">/100</span>
        </div>
      </div>
      <span className={`mt-2 text-xs font-semibold px-2 py-1 rounded-full ${config.bg} ${config.color} border ${config.border}`}>
        {config.label}
      </span>
    </div>
  );
}

function ProjectCard({ project, isExpanded, onToggle }: { project: ProjectRadarSnapshot; isExpanded: boolean; onToggle: () => void }) {
  const config = riskLevelConfig[project.riskLevel] || riskLevelConfig.low;

  return (
    <div className={`bg-white dark:bg-gray-800 rounded-xl border ${config.border} shadow-sm hover:shadow-md transition-all duration-300`}>
      <div className="p-4 cursor-pointer" onClick={onToggle}>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <RiskGauge score={project.riskScore} level={project.riskLevel} />
            <div>
              <h4 className="font-bold text-primary dark:text-white">{project.projectName}</h4>
              <p className="text-sm text-gray-500 dark:text-gray-400">{project.companyName}</p>
              <div className="flex items-center space-x-3 mt-1 text-xs">
                <span className="flex items-center space-x-1 text-gray-600 dark:text-gray-300">
                  <Activity size={12} />
                  <span>{project.progress}%</span>
                </span>
                <span className="flex items-center space-x-1 text-gray-600 dark:text-gray-300">
                  <CheckCircle size={12} />
                  <span>{project.completedTasks}/{project.totalTasks}</span>
                </span>
                {project.overdueTasks > 0 && (
                  <span className="flex items-center space-x-1 text-red-600">
                    <Clock size={12} />
                    <span>{project.overdueTasks} atrasadas</span>
                  </span>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <span className={`text-sm font-semibold ${config.color}`}>{config.label}</span>
            {isExpanded ? <ChevronUp size={18} className="text-gray-400" /> : <ChevronDown size={18} className="text-gray-400" />}
          </div>
        </div>
      </div>

      {isExpanded && (
        <div className="px-4 pb-4 border-t border-gray-100 dark:border-gray-700 pt-3">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3">
              <p className="text-xs text-gray-500 dark:text-gray-400">Orçamento</p>
              <p className="text-sm font-bold text-primary dark:text-white">{project.budgetUtilization}%</p>
              <p className="text-xs text-gray-400">R$ {project.spent.toLocaleString('pt-BR')} / R$ {project.budget.toLocaleString('pt-BR')}</p>
            </div>
            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3">
              <p className="text-xs text-gray-500 dark:text-gray-400">SLA</p>
              <p className={`text-sm font-bold ${project.slaCompliance >= 80 ? 'text-green-600' : project.slaCompliance >= 50 ? 'text-yellow-600' : 'text-red-600'}`}>
                {project.slaCompliance}%
              </p>
              <p className="text-xs text-gray-400">Previsão: {project.completionForecast || '—'}</p>
            </div>
            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3">
              <p className="text-xs text-gray-500 dark:text-gray-400">Velocidade</p>
              <p className="text-sm font-bold text-primary dark:text-white">{project.tasksPerDay} t/dia</p>
              <p className="text-xs text-gray-400">~{project.estimatedDaysRemaining} dias restantes</p>
            </div>
            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-3">
              <p className="text-xs text-gray-500 dark:text-gray-400">Riscos</p>
              <p className="text-sm font-bold text-primary dark:text-white">{project.openRisks} abertos</p>
              <p className="text-xs text-gray-400">{project.criticalRisks} críticos, {project.highRisks} altos</p>
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 mb-2">Fatores de Risco</p>
            <div className="space-y-2">
              {project.riskFactors.map((factor, idx) => (
                <div key={idx}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-gray-600 dark:text-gray-300">{factor.name}</span>
                    <span className="font-semibold text-primary dark:text-white">{Math.round(factor.score)}/100</span>
                  </div>
                  <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-2">
                    <div
                      className={`h-2 rounded-full transition-all duration-500 ${factor.score >= 75 ? 'bg-red-500' : factor.score >= 50 ? 'bg-orange-500' : factor.score >= 25 ? 'bg-yellow-500' : 'bg-green-500'}`}
                      style={{ width: `${factor.score}%` }}
                    />
                  </div>
                  <p className="text-xs text-gray-400 mt-0.5">{factor.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function WarningCard({ warning }: { warning: EarlyWarning }) {
  const typeInfo = warningTypeConfig[warning.type] || warningTypeConfig.risk_spike;
  const config = riskLevelConfig[warning.severity] || riskLevelConfig.low;

  return (
    <div className={`flex items-start space-x-3 p-3 rounded-lg ${config.bg} border ${config.border}`}>
      <div className={`mt-0.5 ${config.color}`}>{typeInfo.icon}</div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold text-primary dark:text-white truncate">{warning.projectName}</p>
          <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${config.bg} ${config.color} border ${config.border}`}>
            {typeInfo.label}
          </span>
        </div>
        <p className="text-xs text-gray-600 dark:text-gray-300 mt-1">{warning.message}</p>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 italic">💡 {warning.recommendation}</p>
      </div>
    </div>
  );
}

export const ExecutiveRadar: React.FC = () => {
  const { data: radar, isLoading, error } = useExecutiveRadar();
  const [expandedProject, setExpandedProject] = useState<string | null>(null);
  const [filterLevel, setFilterLevel] = useState<string>('all');

  if (isLoading) {
    return (
      <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-3xl border border-gray-200/50 dark:border-gray-700/50 shadow-2xl p-8">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-accent"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-3xl border border-red-200/50 dark:border-red-700/50 shadow-2xl p-8">
        <div className="flex items-center space-x-3 text-red-600">
          <AlertTriangle size={24} />
          <p className="font-semibold">Erro ao carregar radar executivo</p>
        </div>
        <p className="text-sm text-gray-500 mt-2">{error.message}</p>
      </div>
    );
  }

  if (!radar || radar.projects.length === 0) {
    return (
      <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-3xl border border-gray-200/50 dark:border-gray-700/50 shadow-2xl p-8">
        <div className="flex items-center space-x-3 text-gray-500">
          <Radar size={24} />
          <p className="font-semibold">Nenhum projeto encontrado para análise</p>
        </div>
      </div>
    );
  }

  const summary = radar.summary;
  const filteredProjects = filterLevel === 'all'
    ? radar.projects
    : radar.projects.filter((p) => p.riskLevel === filterLevel);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-3xl border border-gray-200/50 dark:border-gray-700/50 shadow-2xl p-8">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-4">
            <div className="w-14 h-14 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-xl">
              <Radar size={28} className="text-white" />
            </div>
            <div>
              <h2 className="text-2xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                Radar Executivo
              </h2>
              <p className="text-gray-600 dark:text-gray-300 text-sm">
                Análise de risco e previsão de conclusão • Atualizado {new Date(radar.generatedAt).toLocaleString('pt-BR')}
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <span className="text-sm text-gray-500 dark:text-gray-400">Filtrar risco:</span>
            <select
              value={filterLevel}
              onChange={(e) => setFilterLevel(e.target.value)}
              className="px-3 py-2 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-xl text-sm focus:ring-2 focus:ring-accent"
            >
              <option value="all">Todos</option>
              <option value="critical">Crítico</option>
              <option value="high">Alto</option>
              <option value="medium">Médio</option>
              <option value="low">Baixo</option>
            </select>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
          <div className="bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-blue-900/20 dark:to-indigo-800/20 p-4 rounded-xl border border-blue-200/50 dark:border-blue-700/50">
            <p className="text-xs text-blue-600 dark:text-blue-400 font-semibold uppercase">Projetos</p>
            <p className="text-2xl font-bold text-blue-900 dark:text-blue-100">{summary.totalProjects}</p>
            <p className="text-xs text-blue-700 dark:text-blue-300">{summary.activeProjects} ativos</p>
          </div>
          <div className="bg-gradient-to-br from-green-50 to-emerald-100 dark:from-green-900/20 dark:to-emerald-800/20 p-4 rounded-xl border border-green-200/50 dark:border-green-700/50">
            <p className="text-xs text-green-600 dark:text-green-400 font-semibold uppercase">Progresso Médio</p>
            <p className="text-2xl font-bold text-green-900 dark:text-green-100">{summary.averageProgress}%</p>
            <p className="text-xs text-green-700 dark:text-green-300">{summary.completedProjects} concluídos</p>
          </div>
          <div className={`bg-gradient-to-br p-4 rounded-xl border ${summary.averageRiskScore >= 50 ? 'from-red-50 to-orange-100 dark:from-red-900/20 dark:to-orange-800/20 border-red-200/50 dark:border-red-700/50' : 'from-green-50 to-emerald-100 dark:from-green-900/20 dark:to-emerald-800/20 border-green-200/50 dark:border-green-700/50'}`}>
            <p className={`text-xs font-semibold uppercase ${summary.averageRiskScore >= 50 ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'}`}>Risco Médio</p>
            <p className={`text-2xl font-bold ${summary.averageRiskScore >= 50 ? 'text-red-900 dark:text-red-100' : 'text-green-900 dark:text-green-100'}`}>{summary.averageRiskScore}</p>
            <p className={`text-xs ${summary.averageRiskScore >= 50 ? 'text-red-700 dark:text-red-300' : 'text-green-700 dark:text-green-300'}`}>{summary.atRiskProjects} em risco</p>
          </div>
          <div className="bg-gradient-to-br from-purple-50 to-violet-100 dark:from-purple-900/20 dark:to-violet-800/20 p-4 rounded-xl border border-purple-200/50 dark:border-purple-700/50">
            <p className="text-xs text-purple-600 dark:text-purple-400 font-semibold uppercase">SLA Médio</p>
            <p className="text-2xl font-bold text-purple-900 dark:text-purple-100">{summary.averageSlaCompliance}%</p>
            <p className="text-xs text-purple-700 dark:text-purple-300">{summary.delayedProjects} atrasados</p>
          </div>
          <div className="bg-gradient-to-br from-yellow-50 to-amber-100 dark:from-yellow-900/20 dark:to-amber-800/20 p-4 rounded-xl border border-yellow-200/50 dark:border-yellow-700/50">
            <p className="text-xs text-yellow-600 dark:text-yellow-400 font-semibold uppercase">Receita em Risco</p>
            <p className="text-2xl font-bold text-yellow-900 dark:text-yellow-100">R$ {(summary.revenueAtRisk / 1000).toFixed(0)}k</p>
            <p className="text-xs text-yellow-700 dark:text-yellow-300">{summary.averageBudgetUtilization}% orçamento médio</p>
          </div>
          <div className="bg-gradient-to-br from-gray-50 to-slate-100 dark:from-gray-900/20 dark:to-slate-800/20 p-4 rounded-xl border border-gray-200/50 dark:border-gray-700/50">
            <p className="text-xs text-gray-600 dark:text-gray-400 font-semibold uppercase">Tarefas</p>
            <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{summary.totalTasks}</p>
            <p className="text-xs text-gray-700 dark:text-gray-300">{summary.overdueTasks} atrasadas</p>
          </div>
        </div>
      </div>

      {/* Early Warnings */}
      {summary.earlyWarnings.length > 0 && (
        <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-3xl border border-gray-200/50 dark:border-gray-700/50 shadow-2xl p-8">
          <div className="flex items-center space-x-3 mb-6">
            <div className="p-2 bg-gradient-to-br from-red-500 to-orange-500 rounded-xl shadow-lg">
              <AlertTriangle size={20} className="text-white" />
            </div>
            <h3 className="text-xl font-bold text-primary dark:text-white">Alertas Precoces</h3>
            <span className="px-3 py-1 bg-red-100 text-red-700 dark:bg-red-900/20 dark:text-red-300 rounded-full text-sm font-bold">
              {summary.earlyWarnings.length}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {summary.earlyWarnings.map((warning, idx) => (
              <WarningCard key={idx} warning={warning} />
            ))}
          </div>
        </div>
      )}

      {/* Project Snapshots */}
      <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-3xl border border-gray-200/50 dark:border-gray-700/50 shadow-2xl p-8">
        <div className="flex items-center space-x-3 mb-6">
          <div className="p-2 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl shadow-lg">
            <BarChart3 size={20} className="text-white" />
          </div>
          <h3 className="text-xl font-bold text-primary dark:text-white">Projetos ({filteredProjects.length})</h3>
          <span className="text-sm text-gray-500 dark:text-gray-400">ordenados por risco</span>
        </div>
        <div className="space-y-4">
          {filteredProjects.map((project) => (
            <ProjectCard
              key={project.projectId}
              project={project}
              isExpanded={expandedProject === project.projectId}
              onToggle={() => setExpandedProject(expandedProject === project.projectId ? null : project.projectId)}
            />
          ))}
        </div>
      </div>

      {/* Risk Distribution */}
      <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-3xl border border-gray-200/50 dark:border-gray-700/50 shadow-2xl p-8">
        <div className="flex items-center space-x-3 mb-6">
          <div className="p-2 bg-gradient-to-br from-purple-500 to-pink-600 rounded-xl shadow-lg">
            <Target size={20} className="text-white" />
          </div>
          <h3 className="text-xl font-bold text-primary dark:text-white">Distribuição de Risco</h3>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {(Object.keys(riskLevelConfig) as Array<keyof typeof riskLevelConfig>).map((level) => {
            const count = summary.riskDistribution[level] || 0;
            const config = riskLevelConfig[level];
            return (
              <div key={level} className={`${config.bg} border ${config.border} rounded-xl p-4 text-center`}>
                <p className={`text-3xl font-bold ${config.color}`}>{count}</p>
                <p className={`text-sm font-semibold ${config.color}`}>{config.label}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

