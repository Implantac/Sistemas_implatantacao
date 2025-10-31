import React from 'react';
import { Users, TrendingUp, Clock, Target } from 'lucide-react';

export const TeamProductivity: React.FC = () => {
  const teamData = [
    {
      id: '1',
      name: 'Maria Silva',
      role: 'Gerente de Projeto',
      tasksCompleted: 12,
      hoursWorked: 38,
      efficiency: 95,
      avatar: 'MS'
    },
    {
      id: '2',
      name: 'João Santos',
      role: 'Consultor',
      tasksCompleted: 8,
      hoursWorked: 35,
      efficiency: 87,
      avatar: 'JS'
    },
    {
      id: '3',
      name: 'Ana Costa',
      role: 'Consultora',
      tasksCompleted: 10,
      hoursWorked: 40,
      efficiency: 92,
      avatar: 'AC'
    }
  ];

  const totalTasks = teamData.reduce((sum, member) => sum + member.tasksCompleted, 0);
  const totalHours = teamData.reduce((sum, member) => sum + member.hoursWorked, 0);
  const avgEfficiency = teamData.reduce((sum, member) => sum + member.efficiency, 0) / teamData.length;

  return (
    <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-2xl border border-gray-200/50 dark:border-gray-700/50 shadow-soft p-8">
      <div className="flex items-center space-x-3 mb-6">
        <div className="p-3 bg-gradient-to-br from-purple-500 to-purple-600 rounded-2xl shadow-lg">
          <Users className="h-6 w-6 text-white" />
        </div>
        <h3 className="text-xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
          Produtividade da Equipe
        </h3>
      </div>

      {/* Team Overview Stats */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="text-center p-4 bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 rounded-xl border border-blue-200/50 dark:border-blue-700/50">
          <Target size={20} className="text-blue-600 mx-auto mb-2" />
          <div className="text-2xl font-bold text-blue-900 dark:text-blue-100">{totalTasks}</div>
          <div className="text-sm text-blue-700 dark:text-blue-300 font-medium">Tarefas</div>
        </div>
        <div className="text-center p-4 bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 rounded-xl border border-green-200/50 dark:border-green-700/50">
          <Clock size={20} className="text-green-600 mx-auto mb-2" />
          <div className="text-2xl font-bold text-green-900 dark:text-green-100">{totalHours}h</div>
          <div className="text-sm text-green-700 dark:text-green-300 font-medium">Horas</div>
        </div>
        <div className="text-center p-4 bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 rounded-xl border border-purple-200/50 dark:border-purple-700/50">
          <TrendingUp size={20} className="text-purple-600 mx-auto mb-2" />
          <div className="text-2xl font-bold text-purple-900 dark:text-purple-100">{Math.round(avgEfficiency)}%</div>
          <div className="text-sm text-purple-700 dark:text-purple-300 font-medium">Eficiência</div>
        </div>
      </div>

      {/* Team Members */}
      <div className="space-y-4">
        {teamData.map((member) => (
          <div key={member.id} className="bg-white/80 dark:bg-gray-700/80 backdrop-blur-sm p-4 rounded-xl border border-gray-200/50 dark:border-gray-600/50 hover:shadow-lg transition-all duration-300">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gradient-to-br from-accent to-accent-dark rounded-full flex items-center justify-center shadow-lg">
                  <span className="text-white font-bold text-sm">{member.avatar}</span>
                </div>
                <div>
                  <h4 className="font-semibold text-primary dark:text-white">{member.name}</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-300">{member.role}</p>
                </div>
              </div>
              <div className="text-right">
                <div className="text-lg font-bold text-primary dark:text-white">{member.efficiency}%</div>
                <div className="text-xs text-gray-500 dark:text-gray-400">Eficiência</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-gray-600 dark:text-gray-300">Tarefas:</span>
                <span className="font-semibold text-primary dark:text-white">{member.tasksCompleted}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-600 dark:text-gray-300">Horas:</span>
                <span className="font-semibold text-primary dark:text-white">{member.hoursWorked}h</span>
              </div>
            </div>

            {/* Efficiency Bar */}
            <div className="mt-3">
              <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-2">
                <div
                  className="bg-gradient-to-r from-accent to-accent-dark h-2 rounded-full transition-all duration-500 shadow-lg"
                  style={{ width: `${member.efficiency}%` }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};