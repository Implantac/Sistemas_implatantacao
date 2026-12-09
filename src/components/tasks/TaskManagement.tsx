import React, { useState } from 'react';
import { Plus, Filter, Search, CheckSquare } from 'lucide-react';
import { TaskCard } from './TaskCard';
import { TaskFilters } from './TaskFilters';
import { TaskForm } from './TaskForm';
import { Task } from '../../types';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import { PageHeader } from '../layout/PageHeader';
import { EmptyState } from '../common/EmptyState';
import { Modal } from '../common/Modal';

export const TaskManagement: React.FC = () => {
  const { tasks, addTask, updateTask, deleteTask } = useData();
  const { showSuccess, showError, showInfo } = useToast();
  const [filteredTasks, setFilteredTasks] = useState<Task[]>(tasks);
  const [searchTerm, setSearchTerm] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [saving, setSaving] = useState(false);

  React.useEffect(() => {
    setFilteredTasks(tasks);
  }, [tasks]);

  const handleSearch = (term: string) => {
    setSearchTerm(term);
    const filtered = tasks.filter(task =>
      task.title.toLowerCase().includes(term.toLowerCase()) ||
      task.description.toLowerCase().includes(term.toLowerCase()) ||
      task.assignee.name.toLowerCase().includes(term.toLowerCase())
    );
    setFilteredTasks(filtered);
  };

  const handleFilter = (filters: any) => {
    let filtered = tasks;

    if (filters.status && filters.status !== 'all') {
      filtered = filtered.filter(task => task.status === filters.status);
    }

    if (filters.priority && filters.priority !== 'all') {
      filtered = filtered.filter(task => task.priority === filters.priority);
    }

    if (filters.assignee && filters.assignee !== 'all') {
      filtered = filtered.filter(task => task.assignee.id === filters.assignee);
    }

    if (searchTerm) {
      filtered = filtered.filter(task =>
        task.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        task.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        task.assignee.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    setFilteredTasks(filtered);
  };

  const handleSaveTask = async (taskData: Partial<Task>) => {
    if (saving) return;
    setSaving(true);
    try {
      if (editingTask) {
        await updateTask(editingTask.id, taskData);
        showSuccess('Tarefa atualizada', 'A tarefa foi atualizada com sucesso!');
      } else {
        await addTask(taskData as Omit<Task, 'id' | 'createdAt' | 'updatedAt'>);
        showSuccess('Tarefa criada', 'A nova tarefa foi criada com sucesso!');
      }
      setShowAddModal(false);
      setEditingTask(null);
    } catch (error) {
      console.error('Error saving task:', error);
      showError('Erro ao salvar tarefa', error instanceof Error ? error.message : 'Não foi possível salvar a tarefa.');
    } finally { setSaving(false); }
  };

  const handleEditTask = (task: Task) => {
    setEditingTask(task);
    setShowAddModal(true);
  };

  const handleDeleteTask = async (taskId: string) => {
    try {
      await deleteTask(taskId);
      showSuccess('Tarefa excluída', 'A tarefa foi excluída com sucesso!');
    } catch (error) {
      console.error('Error deleting task:', error);
      showError('Erro ao excluir tarefa', error instanceof Error ? error.message : 'Não foi possível excluir a tarefa.');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Gestão de Tarefas"
        description="Gerencie todas as tarefas dos projetos"
        breadcrumbs={[
          { label: 'Dashboard', onClick: () => {} },
          { label: 'Tarefas' }
        ]}
        actions={
          <button 
            onClick={() => setShowAddModal(true)}
            className="bg-accent text-white px-4 py-2 rounded-lg hover:bg-accent-dark transition-colors flex items-center space-x-2"
          >
            <Plus size={20} />
            <span>Nova Tarefa</span>
          </button>
        }
      />

      {/* Search and Filters */}
      <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
        <div className="flex flex-col sm:flex-row space-y-3 sm:space-y-0 sm:space-x-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
            <input
              type="text"
              placeholder="Buscar tarefas..."
              value={searchTerm}
              onChange={(e) => handleSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
            />
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg flex items-center space-x-2 transition-colors ${
              showFilters ? 'bg-accent-light border-accent text-accent-dark' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
            }`}
          >
            <Filter size={16} />
            <span>Filtros</span>
          </button>
        </div>

        {showFilters && (
          <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700">
            <TaskFilters onFilter={handleFilter} />
          </div>
        )}
      </div>

      {/* Task Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700 text-center">
          <div className="text-2xl font-bold text-primary dark:text-white">{tasks.length}</div>
          <div className="text-sm text-gray-600 dark:text-gray-300">Total</div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700 text-center">
          <div className="text-2xl font-bold text-info">{tasks.filter(t => t.status === 'in_progress').length}</div>
          <div className="text-sm text-gray-600 dark:text-gray-300">Em Andamento</div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700 text-center">
          <div className="text-2xl font-bold text-success">{tasks.filter(t => t.status === 'completed').length}</div>
          <div className="text-sm text-gray-600 dark:text-gray-300">Concluídas</div>
        </div>
        <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700 text-center">
          <div className="text-2xl font-bold text-warning">{tasks.filter(t => t.priority === 'high' || t.priority === 'critical').length}</div>
          <div className="text-sm text-gray-600 dark:text-gray-300">Alta Prioridade</div>
        </div>
      </div>

      {/* Tasks Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
        {filteredTasks.map((task) => (
          <TaskCard 
            key={task.id} 
            task={task} 
            onEdit={() => handleEditTask(task)}
            onDelete={() => handleDeleteTask(task.id)}
          />
        ))}
      </div>

      {filteredTasks.length === 0 && (
        <EmptyState
          icon={CheckSquare}
          title="Nenhuma tarefa encontrada"
          description="Tente ajustar os filtros ou adicione uma nova tarefa"
          action={{
            label: 'Nova Tarefa',
            onClick: () => setShowAddModal(true)
          }}
        />
      )}

      {/* Task Form Modal */}
      <Modal
        isOpen={showAddModal}
        onClose={() => {
          setShowAddModal(false);
          setEditingTask(null);
        }}
        title={editingTask ? 'Editar Tarefa' : 'Nova Tarefa'}
        size="xl"
      >
        <TaskForm
          task={editingTask || undefined}
          saving={saving}
          onSave={handleSaveTask}
          onCancel={() => {
            setShowAddModal(false);
            setEditingTask(null);
          }}
        />
      </Modal>
    </div>
  );
};