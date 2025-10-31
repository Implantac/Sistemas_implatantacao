import React, { useState } from 'react';
import { MessageSquare, Star, TrendingUp, Users, Filter, Search, Eye, CheckCircle, Clock, AlertCircle } from 'lucide-react';
import { FeedbackForm } from '../feedback/FeedbackForm';
import { feedbacks, users } from '../../data/mockData';
import { Feedback } from '../../types';
import { useToast } from '../../contexts/ToastContext';
import { useData } from '../../contexts/DataContext';
import { PageHeader } from '../layout/PageHeader';

export const KanbanBoard: React.FC = () => {
  const { showSuccess, showError, showInfo } = useToast();
  const { feedbacks: dataFeedbacks, addFeedback, updateFeedback, deleteFeedback } = useData();
  const [activeTab, setActiveTab] = useState<'all' | 'satisfaction' | 'bugs' | 'features'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingFeedback, setEditingFeedback] = useState<Feedback | null>(null);

  const filteredFeedbacks = dataFeedbacks.filter(feedback => {
    const matchesTab = activeTab === 'all' || 
                      (activeTab === 'satisfaction' && feedback.type === 'satisfaction') ||
                      (activeTab === 'bugs' && feedback.type === 'bug_report') ||
                      (activeTab === 'features' && feedback.type === 'feature_request');
    
    const matchesSearch = feedback.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         feedback.description.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || feedback.status === statusFilter;
    
    return matchesTab && matchesSearch && matchesStatus;
  });

  const getTypeIcon = (type: Feedback['type']) => {
    switch (type) {
      case 'satisfaction':
        return <Star className="text-yellow-500" size={16} />;
      case 'bug_report':
        return <AlertCircle className="text-red-500" size={16} />;
      case 'feature_request':
        return <TrendingUp className="text-blue-500" size={16} />;
      default:
        return <MessageSquare className="text-gray-500" size={16} />;
    }
  };

  const getTypeLabel = (type: Feedback['type']) => {
    switch (type) {
      case 'satisfaction':
        return 'Satisfação';
      case 'bug_report':
        return 'Bug Report';
      case 'feature_request':
        return 'Sugestão';
      default:
        return 'Geral';
    }
  };

  const getStatusIcon = (status: Feedback['status']) => {
    switch (status) {
      case 'open':
        return <Clock className="text-orange-500" size={16} />;
      case 'in_review':
        return <Eye className="text-blue-500" size={16} />;
      case 'resolved':
        return <CheckCircle className="text-green-500" size={16} />;
      case 'closed':
        return <CheckCircle className="text-gray-500" size={16} />;
      default:
        return <Clock className="text-gray-500" size={16} />;
    }
  };

  const getStatusLabel = (status: Feedback['status']) => {
    switch (status) {
      case 'open':
        return 'Aberto';
      case 'in_review':
        return 'Em Análise';
      case 'resolved':
        return 'Resolvido';
      case 'closed':
        return 'Fechado';
      default:
        return 'Desconhecido';
    }
  };

  const getStatusColor = (status: Feedback['status']) => {
    switch (status) {
      case 'open':
        return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'in_review':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'resolved':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'closed':
        return 'bg-gray-100 text-gray-800 border-gray-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getUserName = (userId: string) => {
    const user = users.find(u => u.id === userId);
    return user ? user.name : 'Usuário Desconhecido';
  };

  const renderStars = (rating: number) => {
    return Array.from({ length: 5 }, (_, i) => (
      <Star
        key={i}
        size={16}
        className={i < rating ? 'text-yellow-400 fill-current' : 'text-gray-300'}
      />
    ));
  };

  const getStats = () => {
    const total = dataFeedbacks.length;
    const satisfaction = dataFeedbacks.filter(f => f.type === 'satisfaction');
    const averageRating = satisfaction.reduce((sum, f) => sum + f.rating, 0) / satisfaction.length;
    const resolved = dataFeedbacks.filter(f => f.status === 'resolved').length;
    const pending = dataFeedbacks.filter(f => f.status === 'open' || f.status === 'in_review').length;

    return {
      total,
      averageRating: Math.round(averageRating * 10) / 10 || 0,
      resolved,
      pending
    };
  };

  const stats = getStats();

  const handleSaveFeedback = (feedbackData: Partial<Feedback>) => {
    try {
      if (editingFeedback) {
        updateFeedback(editingFeedback.id, feedbackData);
        showSuccess('Feedback atualizado', 'O feedback foi atualizado com sucesso!');
      } else {
        addFeedback(feedbackData as Omit<Feedback, 'id' | 'createdAt' | 'updatedAt'>);
        showSuccess('Feedback criado', 'O novo feedback foi criado com sucesso!');
      }
      setShowAddModal(false);
      setEditingFeedback(null);
    } catch (error) {
      showError('Erro', 'Ocorreu um erro ao salvar o feedback. Tente novamente.');
    }
  };

  const handleEditFeedback = (feedback: Feedback) => {
    setEditingFeedback(feedback);
    setShowAddModal(true);
  };

  const handleNewFeedback = () => {
    setEditingFeedback(null);
    setShowAddModal(true);
  };

  return (
    <div className="bg-white/90 dark:bg-gray-800/90 backdrop-blur-sm rounded-2xl border border-gray-200/50 dark:border-gray-700/50 shadow-soft p-8">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-3">
          <div className="p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-2xl shadow-lg">
            <MessageSquare className="h-6 w-6 text-white" />
          </div>
          <h3 className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            Kanban Board - Feedback
          </h3>
        </div>
        
        <button 
          onClick={handleNewFeedback}
          className="bg-accent text-white px-4 py-2 rounded-lg hover:bg-accent-dark transition-colors flex items-center space-x-2"
        >
          <MessageSquare size={20} />
          <span>Novo Feedback</span>
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
        <div className="bg-white/80 dark:bg-gray-700/80 p-6 rounded-xl border border-gray-200/50 dark:border-gray-600/50">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <MessageSquare className="h-6 w-6 text-blue-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-300">Total Feedbacks</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.total}</p>
            </div>
          </div>
        </div>

        <div className="bg-white/80 dark:bg-gray-700/80 p-6 rounded-xl border border-gray-200/50 dark:border-gray-600/50">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-yellow-100 rounded-lg">
              <Star className="h-6 w-6 text-yellow-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-300">Avaliação Média</p>
              <div className="flex items-center space-x-2">
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.averageRating}</p>
                <div className="flex">
                  {renderStars(Math.round(stats.averageRating))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white/80 dark:bg-gray-700/80 p-6 rounded-xl border border-gray-200/50 dark:border-gray-600/50">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-green-100 rounded-lg">
              <CheckCircle className="h-6 w-6 text-green-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-300">Resolvidos</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.resolved}</p>
            </div>
          </div>
        </div>

        <div className="bg-white/80 dark:bg-gray-700/80 p-6 rounded-xl border border-gray-200/50 dark:border-gray-600/50">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-orange-100 rounded-lg">
              <Clock className="h-6 w-6 text-orange-600" />
            </div>
            <div>
              <p className="text-sm font-medium text-gray-600 dark:text-gray-300">Pendentes</p>
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.pending}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white/80 dark:bg-gray-700/80 rounded-lg border border-gray-200/50 dark:border-gray-600/50">
        <div className="border-b border-gray-200 dark:border-gray-600">
          <nav className="flex space-x-8 px-6">
            {[
              { id: 'all', label: 'Todos', count: dataFeedbacks.length },
              { id: 'satisfaction', label: 'Satisfação', count: dataFeedbacks.filter(f => f.type === 'satisfaction').length },
              { id: 'bugs', label: 'Bugs', count: dataFeedbacks.filter(f => f.type === 'bug_report').length },
              { id: 'features', label: 'Sugestões', count: dataFeedbacks.filter(f => f.type === 'feature_request').length }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center space-x-2 py-4 px-1 border-b-2 font-medium text-sm ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <span>{tab.label}</span>
                <span className={`px-2 py-1 rounded-full text-xs ${
                  activeTab === tab.id ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-600'
                }`}>
                  {tab.count}
                </span>
              </button>
            ))}
          </nav>
        </div>

        {/* Filters */}
        <div className="p-4 border-b border-gray-200 dark:border-gray-600">
          <div className="flex flex-col sm:flex-row space-y-3 sm:space-y-0 sm:space-x-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16} />
              <input
                type="text"
                placeholder="Buscar feedbacks..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              />
            </div>
            
            <div className="flex items-center space-x-2">
              <Filter size={16} className="text-gray-500" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              >
                <option value="all">Todos os status</option>
                <option value="open">Aberto</option>
                <option value="in_review">Em Análise</option>
                <option value="resolved">Resolvido</option>
                <option value="closed">Fechado</option>
              </select>
            </div>
          </div>
        </div>

        {/* Feedback List */}
        <div className="p-6">
          {filteredFeedbacks.length === 0 ? (
            <div className="text-center py-12">
              <MessageSquare className="mx-auto h-12 w-12 text-gray-400 mb-4" />
              <h3 className="mt-2 text-sm font-medium text-gray-900 dark:text-white">Nenhum feedback encontrado</h3>
              <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                Não há feedbacks que correspondam aos filtros selecionados.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredFeedbacks.map((feedback) => (
                <div key={feedback.id} className="border border-gray-200 dark:border-gray-600 rounded-lg p-4 hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3 mb-2">
                        {getTypeIcon(feedback.type)}
                        <span className="text-sm font-medium text-gray-600 dark:text-gray-300">{getTypeLabel(feedback.type)}</span>
                        <div className={`px-2 py-1 rounded-full text-xs font-medium border ${getStatusColor(feedback.status)}`}>
                          <div className="flex items-center space-x-1">
                            {getStatusIcon(feedback.status)}
                            <span>{getStatusLabel(feedback.status)}</span>
                          </div>
                        </div>
                      </div>
                      
                      <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">{feedback.title}</h3>
                      <p className="text-gray-600 dark:text-gray-300 mb-3">{feedback.description}</p>
                      
                      {feedback.type === 'satisfaction' && feedback.rating && (
                        <div className="flex items-center space-x-2 mb-3">
                          <span className="text-sm text-gray-600 dark:text-gray-300">Avaliação:</span>
                          <div className="flex">
                            {renderStars(feedback.rating)}
                          </div>
                          <span className="text-sm font-medium text-gray-900 dark:text-white">({feedback.rating}/5)</span>
                        </div>
                      )}
                      
                      <div className="flex items-center space-x-4 text-sm text-gray-500 dark:text-gray-400">
                        <span>Por: {getUserName(feedback.userId)}</span>
                        <span>•</span>
                        <span>{new Date(feedback.createdAt).toLocaleDateString('pt-BR')}</span>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={() => handleEditFeedback(feedback)}
                        className="text-blue-600 hover:text-blue-800 text-sm font-medium"
                      >
                        Editar
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Modal */}
      {showAddModal && (
        <FeedbackForm
          feedback={editingFeedback || undefined}
          onSave={handleSaveFeedback}
          onCancel={() => {
            setShowAddModal(false);
            setEditingFeedback(null);
          }}
        />
      )}
    </div>
  );
};