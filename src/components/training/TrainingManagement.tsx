import React, { useRef, useState } from 'react';
import { PageHeader } from '../layout/PageHeader';
import { TrainingForm } from './TrainingForm';
import { GraduationCap, Plus, BookOpen, Users, Clock, Play, Award, Target, Trash2 } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { useData } from '../../contexts/DataContext';
import { useAuth } from '../../contexts/AuthContext';
import { Task, TrainingModule } from '../../types';
import { Modal } from '../common/Modal';
import { CorporateUniversityPanel } from './CorporateUniversityPanel';

export const TrainingManagement: React.FC = () => {
  const { showInfo, showSuccess, showError, showWarning } = useToast();
  const { user: currentUser } = useAuth();
  const { trainingModules, addTrainingModule, updateTrainingModule, deleteTrainingModule, addVisit, companies, users, addTask } = useData();
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingModule, setEditingModule] = useState<TrainingModule | null>(null);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);

  const handleNewModule = () => {
    setShowAddModal(true);
  };

  const handleSaveModule = async (moduleData: Partial<TrainingModule>) => {
    if (savingRef.current) return;
    const isCreate = !editingModule;
    const company = companies.find(c => c.id === moduleData.companyId);
    const creator = users.find(u => u.id === currentUser?.id);
    const responsible = users.find(u => u.id === moduleData.responsibleUserId);
    if (isCreate && moduleData.createTask && !moduleData.projectId) {
      showError('Projeto necessário', 'Para criar uma tarefa automaticamente, selecione um projeto.'); return;
    }
    if (isCreate && moduleData.createVisit && !moduleData.startDate) {
      showError('Data necessária', 'Informe a data de início para agendar a visita.'); return;
    }
    if (isCreate && moduleData.createVisit && company && !company.address?.street?.trim()) {
      showError('Endereço necessário', 'Cadastre o endereço da empresa antes de agendar a visita.'); return;
    }
    if (isCreate && (moduleData.createTask || moduleData.createVisit) && (!creator || !company)) {
      showError('Dados indisponíveis', 'Não foi possível identificar a empresa ou o usuário conectado para as ações adicionais.'); return;
    }
    savingRef.current = true;
    setSaving(true);
    try {
      if (editingModule) {
        await updateTrainingModule(editingModule.id, moduleData);
        showSuccess('Módulo atualizado', 'O módulo foi atualizado com sucesso.');
      } else {
        await addTrainingModule(moduleData as Omit<TrainingModule, 'id' | 'createdAt' | 'updatedAt'>);
        // The module is committed before the optional actions. Never offer a retry of
        // the complete form after a partial failure: that would duplicate the module.
        const unconfirmed: string[] = [];
        const confirmed: string[] = [];
        if (moduleData.createTask && creator) {
          const taskData: Omit<Task, 'id' | 'createdAt' | 'updatedAt'> = {
            title: `Treinamento: ${moduleData.title}`, description: moduleData.description || '',
            status: 'pending', priority: 'medium', assignee: responsible || creator, reporter: creator,
            dueDate: moduleData.startDate || new Date().toISOString().slice(0, 10), projectId: moduleData.projectId!,
            phaseId: undefined, progress: 0, tags: ['treinamento', moduleData.module?.toLowerCase() || 'geral'],
            estimatedHours: Math.ceil((moduleData.duration || 60) / 60), actualHours: 0, comments: [], attachments: []
          };
          try { await addTask(taskData); confirmed.push('tarefa'); }
          catch { unconfirmed.push('tarefa'); }
        }
        if (moduleData.createVisit && creator && company && moduleData.companyId) {
          try {
            await addVisit({ title: `Treinamento: ${moduleData.title}`, description: moduleData.description,
              companyId: moduleData.companyId, projectId: moduleData.projectId, clientName: company.fantasyName || company.name,
              address: company.address?.street || '', scheduledDate: moduleData.startDate + (moduleData.startTime ? `T${moduleData.startTime}:00` : 'T09:00:00'),
              duration: moduleData.duration || 60, status: 'scheduled', priority: 'medium', assignedTo: responsible,
              createdBy: creator, checklist: [], attachments: [], reminderSent: false });
            confirmed.push('visita');
          } catch { unconfirmed.push('visita'); }
        }
        if (unconfirmed.length) {
          showWarning('Módulo criado; ações pendentes', `${confirmed.length ? `Confirmado: ${confirmed.join(', ')}. ` : ''}Não foi possível confirmar: ${unconfirmed.join(', ')}. Confira as respectivas listas antes de tentar novamente.`);
        } else {
          showSuccess('Módulo criado', confirmed.length ? `Criado. Também confirmado: ${confirmed.join(', ')}.` : 'O novo módulo foi criado com sucesso.');
        }
      }
      setShowAddModal(false);
      setEditingModule(null);
    } catch (error) {
      showError('Não foi possível confirmar o salvamento', `${error instanceof Error ? error.message : 'Falha na comunicação.'} Confira a lista antes de tentar novamente para evitar duplicidade.`);
    } finally {
      savingRef.current = false;
      setSaving(false);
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
    showInfo('Recurso indisponível', 'A execução e o acompanhamento do módulo ainda não estão disponíveis.');
  };

  const handleDeleteModule = async (moduleId: string) => {
    const shouldDelete = window.confirm('Deseja realmente excluir este módulo?');
    if (!shouldDelete) return;

    try {
      await deleteTrainingModule(moduleId);
      showSuccess('Módulo excluído', 'O módulo foi excluído com sucesso!');
    } catch (error) {
      showError('Erro', error instanceof Error ? error.message : 'Não foi possível excluir o módulo.');
    }
  };

  const totalRequired = trainingModules.filter((module) => module.isRequired).length;
  const totalOptional = trainingModules.filter((module) => !module.isRequired).length;
  const averageDuration = trainingModules.length > 0
    ? Math.round(trainingModules.reduce((sum, module) => sum + module.duration, 0) / trainingModules.length)
    : 0;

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

      <CorporateUniversityPanel users={users} />

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 p-6 rounded-2xl border border-blue-200/50 dark:border-blue-700/50 shadow-lg hover:shadow-xl transition-all duration-300">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider">Total de Módulos</p>
              <p className="text-3xl font-bold text-blue-900 dark:text-blue-100">{trainingModules.length}</p>
            </div>
            <div className="p-3 bg-blue-500 rounded-2xl shadow-lg animate-float">
              <BookOpen className="h-8 w-8 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 p-6 rounded-2xl border border-green-200/50 dark:border-green-700/50 shadow-lg hover:shadow-xl transition-all duration-300">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-green-600 dark:text-green-400 uppercase tracking-wider">Obrigatórios</p>
              <p className="text-3xl font-bold text-green-900 dark:text-green-100">{totalRequired}</p>
            </div>
            <div className="p-3 bg-green-500 rounded-2xl shadow-lg animate-float" style={{ animationDelay: '0.5s' }}>
              <Users className="h-8 w-8 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-800/20 p-6 rounded-2xl border border-purple-200/50 dark:border-purple-700/50 shadow-lg hover:shadow-xl transition-all duration-300">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-purple-600 dark:text-purple-400 uppercase tracking-wider">Opcionais</p>
              <p className="text-3xl font-bold text-purple-900 dark:text-purple-100">{totalOptional}</p>
            </div>
            <div className="p-3 bg-purple-500 rounded-2xl shadow-lg animate-float" style={{ animationDelay: '1s' }}>
              <Award className="h-8 w-8 text-white" />
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-900/20 dark:to-orange-800/20 p-6 rounded-2xl border border-orange-200/50 dark:border-orange-700/50 shadow-lg hover:shadow-xl transition-all duration-300">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-orange-600 dark:text-orange-400 uppercase tracking-wider">Duração Média</p>
              <p className="text-3xl font-bold text-orange-900 dark:text-orange-100">{averageDuration} min</p>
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
            {trainingModules.map((module) => (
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
                          module.isRequired
                            ? 'bg-green-100 text-green-800 border border-green-200' 
                            : 'bg-yellow-100 text-yellow-800 border border-yellow-200'
                        }`}>
                          {module.isRequired ? 'Obrigatório' : 'Opcional'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <p className="text-gray-600 dark:text-gray-300 mb-6 leading-relaxed">{module.description}</p>

                  {/* Stats */}
                  <div className="grid grid-cols-3 gap-4 mb-6">
                    <div className="text-center p-3 bg-gray-50 dark:bg-gray-600 rounded-xl">
                      <Clock size={16} className="text-gray-500 mx-auto mb-1" />
                      <div className="text-sm font-bold text-primary dark:text-white">{module.duration} min</div>
                      <div className="text-xs text-gray-500">Duração</div>
                    </div>
                    <div className="text-center p-3 bg-gray-50 dark:bg-gray-600 rounded-xl">
                      <Users size={16} className="text-gray-500 mx-auto mb-1" />
                      <div className="text-sm font-bold text-primary dark:text-white">{module.type}</div>
                      <div className="text-xs text-gray-500">Tipo</div>
                    </div>
                    <div className="text-center p-3 bg-gray-50 dark:bg-gray-600 rounded-xl">
                      <Award size={16} className="text-gray-500 mx-auto mb-1" />
                      <div className="text-sm font-bold text-primary dark:text-white">#{module.order}</div>
                      <div className="text-xs text-gray-500">Ordem</div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex space-x-3">
                    <button
                      onClick={() => handleStartModule(module.id)}
                      className="flex-1 bg-gradient-to-r from-accent to-accent-dark text-white py-3 px-4 rounded-xl hover:from-accent-dark hover:to-accent transition-all duration-300 font-semibold text-sm shadow-lg hover:shadow-xl transform hover:scale-105"
                    >
                      Iniciar
                    </button>
                    <button
                      onClick={() => handleEditModule(module.id)}
                      className="px-4 py-3 bg-gray-100 dark:bg-gray-600 text-gray-700 dark:text-gray-300 rounded-xl hover:bg-gray-200 dark:hover:bg-gray-500 transition-all duration-300 font-semibold text-sm shadow-lg hover:shadow-xl"
                    >
                      Editar
                    </button>
                    <button
                      onClick={() => handleDeleteModule(module.id)}
                      className="px-4 py-3 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 rounded-xl hover:bg-red-200 dark:hover:bg-red-900/50 transition-all duration-300 font-semibold text-sm shadow-lg hover:shadow-xl"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {trainingModules.length === 0 && (
            <div className="text-center py-12 text-gray-600 dark:text-gray-300">
              Nenhum módulo de treinamento cadastrado.
            </div>
          )}
        </div>
      </div>

      {/* Training Form Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => {
          if (savingRef.current) return;
          setShowAddModal(false);
          setEditingModule(null);
        }}
        title={editingModule ? 'Editar Módulo' : 'Novo Módulo de Treinamento'}
        size="xl"
      >
        <TrainingForm
          module={editingModule || undefined}
          saving={saving}
          onSave={handleSaveModule}
          onCancel={() => {
            if (savingRef.current) return;
            setShowAddModal(false);
            setEditingModule(null);
          }}
        />
      </Modal>
    </div>
  );
};
