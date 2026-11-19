import React from 'react';
import { Calendar, DollarSign, User } from 'lucide-react';
import { Project } from '../../types';
import { formatCurrency, toNumber } from '../../utils/formatters';

interface ProjectOverviewProps {
  projects: Project[];
  showFinancials?: boolean;
}

const getStatusColor = (status: Project['status']) => {
  switch (status) {
    case 'completed':
      return 'bg-green-100 text-green-800';
    case 'in_progress':
      return 'bg-blue-100 text-blue-800';
    case 'review':
      return 'bg-yellow-100 text-yellow-800';
    case 'delayed':
      return 'bg-red-100 text-red-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
};

const getStatusLabel = (status: Project['status']) => {
  switch (status) {
    case 'completed':
      return 'Concluído';
    case 'in_progress':
      return 'Em Andamento';
    case 'review':
      return 'Em Revisão';
    case 'delayed':
      return 'Atrasado';
    default:
      return 'Planejamento';
  }
};

export const ProjectOverview: React.FC<ProjectOverviewProps> = ({ projects, showFinancials = true }) => {
  return (
    <div className="bg-white p-6 rounded-xl border border-gray-200">
      <h3 className="text-lg font-semibold text-primary mb-4">Projetos Ativos</h3>
      
      <div className="space-y-4">
        {projects.map((project) => (
          <div key={project.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-sm transition-shadow">
            <div className="flex items-start justify-between mb-3">
              <div>
                <h4 className="font-medium text-primary mb-1">{project.name}</h4>
                <p className="text-sm text-gray-600">{project.description}</p>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(project.status)}`}>
                {getStatusLabel(project.status)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-3 text-sm">
              <div className="flex items-center space-x-2 text-gray-600">
                <Calendar size={14} />
                <span>{new Date(project.endDate).toLocaleDateString('pt-BR')}</span>
              </div>
              <div className="flex items-center space-x-2 text-gray-600">
                <User size={14} />
                <span>{project.manager.name}</span>
              </div>
            </div>

            <div className="mb-3">
              <div className="flex justify-between text-sm text-gray-600 mb-1">
                <span>Progresso</span>
                <span>{project.progress}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-accent h-2 rounded-full transition-all duration-300"
                  style={{ width: `${project.progress}%` }}
                />
              </div>
            </div>

            {showFinancials && (
              <div className="flex items-center justify-between text-sm">
                <div className="flex items-center space-x-1 text-gray-600">
                  <DollarSign size={14} />
                  <span>{formatCurrency(project.spent)} / {formatCurrency(project.budget)}</span>
                </div>
                <span className="text-gray-500">
                  {toNumber(project.budget) > 0 ? Math.round((toNumber(project.spent) / toNumber(project.budget)) * 100) : 0}% utilizado
                </span>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
