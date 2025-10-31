import React, { useState } from 'react';
import { PageHeader } from '../layout/PageHeader';
import { TrainingForm } from './TrainingForm';
import { GraduationCap, Plus, BookOpen, Users, Clock, Play, Award, Target } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { useData } from '../../contexts/DataContext';
import { TrainingModule } from '../../types';
import { Modal } from '../common/Modal';

export const TrainingManagement: React.FC = () => {
  const { showInfo, showSuccess, showError } = useToast();
  const { trainingModules, addTrainingModule, updateTrainingModule, deleteTrainingModule } = useData();
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingModule, setEditingModule] = useState<TrainingModule | null>(null);
  const [modules] = useState([
    {
      id: 1,
      title: 'Introdução à Plataforma',
      description: 'Módulo básico para novos usuários da plataforma ERP',
      duration: '2 horas',
      participants: 45,
      completed: 38,
      status: 'Ativo',
      type: 'video',
      progress: 84
    },
    {
      id: 2,
      title: 'Gestão de Projetos Avançada',
      description: 'Técnicas avançadas de gerenciamento de projetos',
      duration: '4 horas',
      participants: 23,
      completed: 15,
      status: 'Em Desenvolvimento',
      type: 'interactive',
      progress: 65
    },
    {
      id: 3,
      title: 'Análise de Riscos',
      description: 'Como identificar e mitigar riscos em projetos',
      duration: '3 horas',
      participants: 31,
      completed: 28,
      status: 'Ativo',
      type: 'quiz',
      progress: 90
    }
  ]);

  const handleNewModule = () => {
    setShowAddModal(true);
  };

  const handleSaveModule = (moduleData: Partial<TrainingModule>) => {
    try {
      if (editingModule) {
        updateTrainingModule(editingModule.id, moduleData);
        showSuccess('Módulo atualizado', 'O módulo foi atualizado com sucesso!');
      } else {
        addTrainingModule(moduleData as Omit<TrainingModule, 'id' | 'createdAt' | 'updatedAt'>);
        showSuccess('Módulo criado', 'O novo módulo foi criado com sucesso!');
      }
      setShowAddModal(false);
      setEditingModule(null);
    } catch (error) {
      showError('Erro', 'Ocorreu um erro ao salvar o módulo. Tente novamente.');
    }
  };

  const handleEditModule = (moduleId: string) => {
    const module = trainingModules.find(m => m.id === moduleId);
    if (module) {
      setEditingModule(module);
      setShowAddModal(true);
    } else {
      showError('Erro', 'Módulo não encontrado');
    }
  };

  const handleStartModule = (moduleId: string) => {
    showInfo('Iniciando Treinamento', `Iniciando módulo ${moduleId}...`);
  };

  const totalParticipants = modules.reduce((sum, module) => sum + module.participants, 0);
  const totalCompleted = modules.reduce((sum, module) => sum + module.completed, 0);
  const averageProgress = modules.reduce((sum, module) => sum + module.progress, 0) / modules.length;

  return (
    <div className="space-y-8 animate-fadeIn">
      <PageHeader
        title="Gestão de Treinamentos"
        description="Gerencie módulos de treinamento e acompanhe o progresso dos usuários"
        breadcrumbs={[
          { label: 'Dashboard', onClick: () => {} },
          { label: 'Treinamentos' }
        ]}
        actions={
          <button 
            onClick={handleNewModule}
            className="bg-accent text-white px-6 py-3 rounded-2xl hover:bg-accent-dark transition-all duration-300 flex items-center space-x-2 transform hover:scale-105 shadow-xl"
          >
            <Plus size={20} />
            <span>Novo Módulo</span>
          </button>
        }
      />

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 p-6 rounded-2xl border border-blue-200/50 dark:border-blue-700/50 shadow-lg hover:shadow-xl transition-all duration-300">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">Total de Módulos</p>
              <p className="text-3xl font-bold text-blue-900 dark:text-blue-100">{modules.length}</p>
            </div>
            <div className="p-3 bg-blue-500 rounded-2xl shadow-lg animate-float">
              <BookOpen className="h-8 w-8 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 p-6 rounded-2xl border border-green-200/50 dark:border-green-700/50 shadow-lg hover:shadow-xl transition-all duration-300">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-green-600 dark:text-green-400 uppercase tracking-wider">Participantes Ativos</p>
              <p className="text-3xl font-bold text-green-900 dark:text-green-100">{totalParticipants}</p>
            </div>
            <div className="p-3 bg-green-500 rounded-2xl shadow-lg animate-float" style={{ animationDelay: '0.5s' }}>
              <Users className="h-8 w-8 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 p-6 rounded-2xl border border-purple-200/50 dark:border-purple-700/50 shadow-lg hover:shadow-xl transition-all duration-300">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-purple-600 dark:text-purple-400 uppercase tracking-wider">Concluídos</p>
              <p className="text-3xl font-bold text-purple-900 dark:text-purple-100">{totalCompleted}</p>
            </div>
            <div className="p-3 bg-purple-500 rounded-2xl shadow-lg animate-float" style={{ animationDelay: '1s' }}>
              <Award className="h-8 w-8 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-900/20 dark:to-orange-800/20 p-6 rounded-2xl border border-orange-200/50 dark:border-orange-700/50 shadow-lg hover:shadow-xl transition-all duration-300">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-orange-600 dark:text-orange-400 uppercase tracking-wider">Progresso Médio</p>
              <p className="text-3xl font-bold text-orange-900 dark:text-orange-100">{Math.round(averageProgress)}%</p>
            </div>
            <div className="p-3 bg-orange-500 rounded-2xl shadow-lg animate-float" style={{ animationDelay: '1.5s' }}>
              <Target className="h-8 w-8 text-white" />
            </div>
          </div>
        </div>
      </div>

      {/* Training Modules */}
      <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-2xl border border-gray-200/50 dark:border-gray-700/50 shadow-soft overflow-hidden">
        <div className="p-8 border-b border-gray-200/50 dark:border-gray-700/50 bg-gradient-to-r from-gray-50/80 to-white/80 dark:from-gray-700/50 dark:to-gray-800/50">
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-gradient-to-br from-accent to-accent-dark rounded-2xl shadow-lg">
              <GraduationCap className="h-6 w-6 text-white" />
            </div>
            <h3 className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              Módulos de Treinamento
            </h3>
          </div>
        </div>
        
        <div className="p-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
            {modules.map((module) => (
              <div key={module.id} className="group bg-white/90 dark:bg-gray-700/90 backdrop-blur-sm border-2 border-gray-200/50 dark:border-gray-600/50 rounded-2xl p-6 hover:shadow-2xl hover:border-accent/30 transition-all duration-300 hover:scale-105 relative overflow-hidden">
                {/* Background gradient overlay */}
                <div className="absolute inset-0 bg-gradient-to-br from-accent/5 via-transparent to-primary/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                
                <div className="relative z-10">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      <div className={`p-3 rounded-2xl shadow-lg ${
                        module.type === 'video' ? 'bg-gradient-to-br from-red-500 to-red-600' :
                        module.type === 'interactive' ? 'bg-gradient-to-br from-blue-500 to-blue-600' :
                        'bg-gradient-to-br from-green-500 to-green-600'
                      }`}>
                        {module.type === 'video' ? <Play size={20} className="text-white" /> :
                         module.type === 'interactive' ? <Target size={20} className="text-white" /> :
                         <Award size={20} className="text-white" />}
                      </div>
                      <div>
                        <h4 className="font-bold text-primary dark:text-white text-lg">{module.title}</h4>
                        <span className={`inline-block px-3 py-1 rounded-full text-xs font-bold mt-1 ${
                          module.status === 'Ativo' 
                            ? 'bg-green-100 text-green-800 border border-green-200' 
                            : 'bg-yellow-100 text-yellow-800 border border-yellow-200'
                        }`}>
                          {module.status}
                        </span>
                      </div>
                    </div>
                  </div>

                  <p className="text-gray-600 dark:text-gray-300 mb-6 leading-relaxed">{module.description}</p>

                  {/* Progress Bar */}
                  <div className="mb-6">
                    <div className="flex justify-between text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                      <span>Progresso Geral</span>
                      <span className="text-accent">{module.progress}%</span>
                    </div>
                    <div className="w-full bg-gray-200 dark:bg-gray-600 rounded-full h-3 shadow-inner">
                      <div
                        className="bg-gradient-to-r from-accent to-accent-dark h-3 rounded-full shadow-lg transition-all duration-500 relative overflow-hidden"
                        style={{ width: `${module.progress}%` }}
                      >
                        <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent"></div>
                      </div>
                    </div>
                  </div>

                  {/* Stats */}
                  <div className="grid grid-cols-3 gap-4 mb-6">
                    <div className="text-center p-3 bg-gray-50 dark:bg-gray-600 rounded-xl">
                      <Clock size={16} className="text-gray-500 mx-auto mb-1" />
                      <div className="text-sm font-bold text-primary dark:text-white">{module.duration}</div>
                      <div className="text-xs text-gray-500">Duração</div>
                    </div>
                    <div className="text-center p-3 bg-gray-50 dark:bg-gray-600 rounded-xl">
                      <Users size={16} className="text-gray-500 mx-auto mb-1" />
                      <div className="text-sm font-bold text-primary dark:text-white">{module.participants}</div>
                      <div className="text-xs text-gray-500">Participantes</div>
                    </div>
                    <div className="text-center p-3 bg-gray-50 dark:bg-gray-600 rounded-xl">
                      <Award size={16} className="text-gray-500 mx-auto mb-1" />
                      <div className="text-sm font-bold text-primary dark:text-white">{module.completed}</div>
                      <div className="text-xs text-gray-500">Concluídos</div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex space-x-3">
                    <button
                      onClick={() => handleStartModule(module.id.toString())}
                      className="flex-1 bg-gradient-to-r from-accent to-accent-dark text-white py-3 px-4 rounded-xl hover:from-accent-dark hover:to-accent transition-all duration-300 font-semibold text-sm shadow-lg hover:shadow-xl transform hover:scale-105"
                    >
                      Iniciar
                    </button>
                    <button
                      onClick={() => handleEditModule(module.id.toString())}
                      className="px-4 py-3 bg-gray-100 dark:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-xl hover:bg-gray-200 dark:hover:bg-gray-500 transition-all duration-300 font-semibold text-sm shadow-lg hover:shadow-xl"
                    >
                      Editar
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Training Form Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => {
          setShowAddModal(false);
          setEditingModule(null);
        }}
        title={editingModule ? 'Editar Módulo' : 'Novo Módulo de Treinamento'}
        size="xl"
      >
        <TrainingForm
          module={editingModule || undefined}
          onSave={handleSaveModule}
          onCancel={() => {
            setShowAddModal(false);
            setEditingModule(null);
          }}
        />
      </Modal>
    </div>
  );
};