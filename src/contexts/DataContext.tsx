import React, { createContext, useContext, useState, useEffect, useRef, useCallback, ReactNode } from 'react';
import {
  Company,
  User,
  Project,
  Task,
  Risk,
  Message,
  TrainingModule,
  Feedback,
  AuditLog,
  Notification,
  Visit,
  VisitAttachment
} from '../types';
import { api } from '../services/api';

interface DataContextType {
  loading: boolean;
  error: string | null;
  unavailableData: string[];

  // Empresas
  companies: Company[];
  addCompany: (company: Omit<Company, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateCompany: (id: string, company: Partial<Company>) => Promise<void>;
  deleteCompany: (id: string) => Promise<void>;

  // Usuários
  users: User[];
  addUser: (user: Omit<User, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateUser: (id: string, user: Partial<User>) => Promise<void>;
  deleteUser: (id: string) => Promise<void>;

  // Projetos
  projects: Project[];
  addProject: (project: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Project>;
  updateProject: (id: string, project: Partial<Project>) => Promise<Project>;
  deleteProject: (id: string) => Promise<void>;

  // Tarefas
  tasks: Task[];
  addTask: (task: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateTask: (id: string, task: Partial<Task>) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;

  // Riscos
  risks: Risk[];
  addRisk: (risk: Omit<Risk, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateRisk: (id: string, risk: Partial<Risk>) => Promise<void>;
  deleteRisk: (id: string) => Promise<void>;

  // Mensagens
  messages: Message[];
  addMessage: (message: Omit<Message, 'id' | 'timestamp'>) => Promise<void>;

  // Módulos de treinamento
  trainingModules: TrainingModule[];
  addTrainingModule: (module: Omit<TrainingModule, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateTrainingModule: (id: string, module: Partial<TrainingModule>) => Promise<void>;
  deleteTrainingModule: (id: string) => Promise<void>;

  // Feedbacks
  feedbacks: Feedback[];
  addFeedback: (feedback: Omit<Feedback, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateFeedback: (id: string, feedback: Partial<Feedback>) => Promise<void>;
  deleteFeedback: (id: string) => Promise<void>;

  // Logs de auditoria
  auditLogs: AuditLog[];
  auditLogsStatus: 'idle' | 'loading' | 'ready' | 'error';
  refreshAuditLogs: () => Promise<void>;

  // Visitas
  visits: Visit[];
  visitsLoadError: boolean;
  addVisit: (visit: Omit<Visit, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateVisit: (id: string, visit: Partial<Visit>) => Promise<void>;
  deleteVisit: (id: string) => Promise<void>;
  uploadVisitAttachments: (visitId: string, files: File[]) => Promise<void>;
  deleteVisitAttachment: (visitId: string, attachmentId: string) => Promise<void>;

  // Notificações
  notifications: Notification[];
  notificationsLoadError: boolean;
  addNotification: (notification: Omit<Notification, 'id' | 'createdAt'>) => void;
  markNotificationAsRead: (id: string) => Promise<void>;
  deleteNotification: (id: string) => void;

  // Recarregar dados
  refreshData: () => Promise<void>;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export const DataProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [unavailableData, setUnavailableData] = useState<string[]>([]);
  const loadRequest = useRef(0);
  useEffect(() => () => { loadRequest.current++; }, []);

  // Garante que carregamos apenas após o AuthProvider restaurar o JWT.
  // Isso evita chamadas protegidas com token ausente/ inválido (que podem virar 400).
  const [authGate, setAuthGate] = useState(false);

  const [companies, setCompanies] = useState<Company[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [risks, setRisks] = useState<Risk[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [trainingModules, setTrainingModules] = useState<TrainingModule[]>([]);
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [auditLogsStatus, setAuditLogsStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const auditRequest = useRef(0);
  const refreshAuditLogs = useCallback(async () => {
    const request = ++auditRequest.current;
    setAuditLogsStatus('loading');
    try {
      const result = await api.auditLogs.getAll();
      if (request === auditRequest.current) { setAuditLogs(result); setAuditLogsStatus('ready'); }
    } catch {
      if (request === auditRequest.current) { setAuditLogs([]); setAuditLogsStatus('error'); }
    }
  }, []);
  useEffect(() => () => { auditRequest.current++; }, []);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [visitsLoadError, setVisitsLoadError] = useState(false);
  const [notificationsLoadError, setNotificationsLoadError] = useState(false);

  const loadData = async () => {
    const request = ++loadRequest.current;
    setLoading(true);
    setError(null);
    // Validate collections and preserve the distinction between unavailable and empty.
    const collection = async <T,>(name: string, get: () => Promise<T[]>) => {
      try {
        const data = await get();
        if (!Array.isArray(data)) throw new Error('Resposta inválida');
        return { name, data, failed: false };
      } catch {
        return { name, data: [] as T[], failed: true };
      }
    };
    try {
      const [companiesData, usersData, projectsData, tasksData, risksData, messagesData, trainingData, feedbacksData, visitsData, notificationsData] = await Promise.all([
        collection('Empresas', () => api.companies.getAll()),
        collection('Usuários', () => api.users.getAll()),
        collection('Projetos', () => api.projects.getAll()),
        collection('Tarefas', () => api.tasks.getAll()),
        collection('Riscos', () => api.risks.getAll()),
        collection('Mensagens', () => api.messages.getAll()),
        collection('Treinamentos', () => api.trainingModules.getAll()),
        collection('Feedbacks', () => api.feedbacks.getAll()),
        collection('Visitas', () => api.visits.getAll()),
        collection('Notificações', () => api.notifications.getAll())
      ]);
      if (request !== loadRequest.current) return;
      const results = [companiesData, usersData, projectsData, tasksData, risksData, messagesData, trainingData, feedbacksData, visitsData, notificationsData];
      setUnavailableData(results.filter(result => result.failed).map(result => result.name));
      setCompanies(companiesData.data);
      setUsers(usersData.data);
      setProjects(projectsData.data);
      setTasks(tasksData.data);
      setRisks(risksData.data);
      setMessages(messagesData.data);
      setTrainingModules(trainingData.data);
      setFeedbacks(feedbacksData.data);
      setVisits(visitsData.data);
      setVisitsLoadError(visitsData.failed);
      setNotifications(notificationsData.data);
      setNotificationsLoadError(notificationsData.failed);
    } catch {
      if (request === loadRequest.current) setError('Não foi possível carregar os dados.');
    } finally {
      if (request === loadRequest.current) setLoading(false);
    }
  };

  useEffect(() => {
    // Se não houver um token válido, não dispare as requisições.
    // O AuthProvider já valida o JWT antes de setar user.
    const token = localStorage.getItem('authToken') || localStorage.getItem('auth_token');
    // Apenas presença do token pode ser suficiente no browser,
    // mas em testes (jest/jsdom) pode não existir; ainda assim não dispare requisições.
    setAuthGate(Boolean(token && token.length > 20));
  }, []);

  useEffect(() => {
    if (!authGate) return;

    loadData();

    // Atualizações em tempo real foram removidas; usa conexão direta com PostgreSQL
    // Se tempo real voltar a ser necessário, implemente WebSocket no backend
  }, [authGate]);

  const refreshData = async () => {
    await loadData();
  };

  // CRUD de empresas
  const addCompany = async (companyData: Omit<Company, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      const newCompany = await api.companies.create(companyData);
      setCompanies(prev => [...prev, newCompany]);
    } catch (err) {
      console.error('Error adding company:', err);
      throw err;
    }
  };

  const updateCompany = async (id: string, companyData: Partial<Company>) => {
    try {
      const updatedCompany = await api.companies.update(id, companyData);
      setCompanies(prev => prev.map(company =>
        company.id === id ? updatedCompany : company
      ));
    } catch (err) {
      console.error('Error updating company:', err);
      throw err;
    }
  };

  const deleteCompany = async (id: string) => {
    try {
      await api.companies.delete(id);
      setCompanies(prev => prev.filter(company => company.id !== id));
    } catch (err) {
      console.error('Error deleting company:', err);
      throw err;
    }
  };

  // CRUD de usuários
  const addUser = async (userData: Omit<User, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      const newUser = await api.users.create(userData);
      setUsers(prev => [...prev, newUser]);
    } catch (err) {
      console.error('Error adding user:', err);
      throw err;
    }
  };

  const updateUser = async (id: string, userData: Partial<User>) => {
    try {
      const updatedUser = await api.users.update(id, userData);
      setUsers(prev => prev.map(user =>
        user.id === id ? updatedUser : user
      ));
    } catch (err) {
      console.error('Error updating user:', err);
      throw err;
    }
  };

  const deleteUser = async (id: string) => {
    try {
      await api.users.delete(id);
      setUsers(prev => prev.filter(user => user.id !== id));
    } catch (err) {
      console.error('Error deleting user:', err);
      throw err;
    }
  };

  // CRUD de projetos
  const addProject = async (projectData: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      const newProject = await api.projects.create(projectData);
      setProjects(prev => [...prev, newProject]);
      return newProject;
    } catch (err) {
      console.error('Error adding project:', err);
      throw err;
    }
  };

  const updateProject = async (id: string, projectData: Partial<Project>) => {
    try {
      const updatedProject = await api.projects.update(id, projectData);
      setProjects(prev => prev.map(project =>
        project.id === id ? updatedProject : project
      ));
      return updatedProject;
    } catch (err) {
      console.error('Error updating project:', err);
      throw err;
    }
  };

  const deleteProject = async (id: string) => {
    try {
      await api.projects.delete(id);
      setProjects(prev => prev.filter(project => project.id !== id));
    } catch (err) {
      console.error('Error deleting project:', err);
      throw err;
    }
  };

  // CRUD de tarefas
  const addTask = async (taskData: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      const newTask = await api.tasks.create(taskData);
      setTasks(prev => [...prev, newTask]);
    } catch (err) {
      console.error('Error adding task:', err);
      throw err;
    }
  };

  const updateTask = async (id: string, taskData: Partial<Task>) => {
    try {
      const updatedTask = await api.tasks.update(id, taskData);
      setTasks(prev => prev.map(task =>
        task.id === id ? updatedTask : task
      ));
    } catch (err) {
      console.error('Error updating task:', err);
      throw err;
    }
  };

  const deleteTask = async (id: string) => {
    try {
      await api.tasks.delete(id);
      setTasks(prev => prev.filter(task => task.id !== id));
    } catch (err) {
      console.error('Error deleting task:', err);
      throw err;
    }
  };

  // Risks CRUD
  const addRisk = async (riskData: Omit<Risk, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      const riskWithScore = {
        ...riskData,
        riskScore: (riskData.probability * riskData.impact) / 100
      };
      const newRisk = await api.risks.create(riskWithScore);
      setRisks(prev => [...prev, newRisk]);
    } catch (err) {
      console.error('Error adding risk:', err);
      throw err;
    }
  };

  const updateRisk = async (id: string, riskData: Partial<Risk>) => {
    try {
      const updatedRisk = await api.risks.update(id, riskData);
      setRisks(prev => prev.map(risk =>
        risk.id === id ? updatedRisk : risk
      ));
    } catch (err) {
      console.error('Error updating risk:', err);
      throw err;
    }
  };

  const deleteRisk = async (id: string) => {
    try {
      await api.risks.delete(id);
      setRisks(prev => prev.filter(risk => risk.id !== id));
    } catch (err) {
      console.error('Error deleting risk:', err);
      throw err;
    }
  };

  // Messages
  const addMessage = async (messageData: Omit<Message, 'id' | 'timestamp'>) => {
    try {
      const newMessage = await api.messages.create(messageData);
      setMessages(prev => [...prev, newMessage]);
    } catch (err) {
      console.error('Error adding message:', err);
      throw err;
    }
  };

  // Training Modules CRUD
  const addTrainingModule = async (moduleData: Omit<TrainingModule, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      const newModule = await api.trainingModules.create(moduleData);
      setTrainingModules(prev => [...prev, newModule]);
    } catch (err) {
      console.error('Error adding training module:', err);
      throw err;
    }
  };

  const updateTrainingModule = async (id: string, moduleData: Partial<TrainingModule>) => {
    try {
      const updatedModule = await api.trainingModules.update(id, moduleData);
      setTrainingModules(prev => prev.map(module =>
        module.id === id ? updatedModule : module
      ));
    } catch (err) {
      console.error('Error updating training module:', err);
      throw err;
    }
  };

  const deleteTrainingModule = async (id: string) => {
    try {
      await api.trainingModules.delete(id);
      setTrainingModules(prev => prev.filter(module => module.id !== id));
    } catch (err) {
      console.error('Error deleting training module:', err);
      throw err;
    }
  };

  // Feedbacks CRUD
  const addFeedback = async (feedbackData: Omit<Feedback, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      const newFeedback = await api.feedbacks.create(feedbackData);
      setFeedbacks(prev => [...prev, newFeedback]);
    } catch (err) {
      console.error('Error adding feedback:', err);
      throw err;
    }
  };

  const updateFeedback = async (id: string, feedbackData: Partial<Feedback>) => {
    try {
      const updatedFeedback = await api.feedbacks.update(id, feedbackData);
      setFeedbacks(prev => prev.map(feedback =>
        feedback.id === id ? updatedFeedback : feedback
      ));
    } catch (err) {
      console.error('Error updating feedback:', err);
      throw err;
    }
  };

  const deleteFeedback = async (id: string) => {
    try {
      await api.feedbacks.delete(id);
      setFeedbacks(prev => prev.filter(feedback => feedback.id !== id));
    } catch (err) {
      console.error('Error deleting feedback:', err);
      throw err;
    }
  };

  // Visits CRUD
  const addVisit = async (visitData: Omit<Visit, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      const newVisit = await api.visits.create(visitData);
      setVisits(prev => [...prev, newVisit]);
    } catch (err) {
      console.error('Error adding visit:', err);
      throw err;
    }
  };

  const updateVisit = async (id: string, visitData: Partial<Visit>) => {
    try {
      const updatedVisit = await api.visits.update(id, visitData);
      setVisits(prev => prev.map(visit =>
        visit.id === id ? updatedVisit : visit
      ));
    } catch (err) {
      console.error('Error updating visit:', err);
      throw err;
    }
  };

  const deleteVisit = async (id: string) => {
    try {
      await api.visits.delete(id);
      setVisits(prev => prev.filter(visit => visit.id !== id));
    } catch (err) {
      console.error('Error deleting visit:', err);
      throw err;
    }
  };

  const uploadVisitAttachments = async (visitId: string, files: File[]) => {
    try {
      const newAttachments = await api.visits.uploadAttachments(visitId, files);
      setVisits(prev => prev.map(visit =>
        visit.id === visitId
          ? { ...visit, attachments: [...visit.attachments, ...newAttachments] }
          : visit
      ));
    } catch (err) {
      console.error('Error uploading attachments:', err);
      throw err;
    }
  };

  const deleteVisitAttachment = async (visitId: string, attachmentId: string) => {
    try {
      await api.visits.deleteAttachment(visitId, attachmentId);
      setVisits(prev => prev.map(visit =>
        visit.id === visitId
          ? { ...visit, attachments: visit.attachments.filter(a => a.id !== attachmentId) }
          : visit
      ));
    } catch (err) {
      console.error('Error deleting attachment:', err);
      throw err;
    }
  };

  // Notifications
  const addNotification = (notificationData: Omit<Notification, 'id' | 'createdAt'>) => {
    void api.notifications.create(notificationData)
      .then((createdNotification) => {
        setNotifications(prev => [createdNotification, ...prev]);
      })
      .catch((err) => {
        console.error('Error creating notification:', err);
        // Do not display a local notification as if it had been persisted.
      });
  };

  const markNotificationAsRead = async (id: string) => {
    try {
      await api.notifications.markAsRead(id);
      setNotifications(prev => prev.map(notification =>
        notification.id === id
          ? { ...notification, isRead: true }
          : notification
      ));
    } catch (err) {
      console.error('Error marking notification as read:', err);
      throw err;
    }
  };

  const deleteNotification = (id: string) => {
    void api.notifications.delete(id)
      .catch((err) => {
        console.error('Error deleting notification:', err);
      });
    setNotifications(prev => prev.filter(notification => notification.id !== id));
  };

  const value: DataContextType = {
    loading,
    error,
    unavailableData,
    companies,
    addCompany,
    updateCompany,
    deleteCompany,
    users,
    addUser,
    updateUser,
    deleteUser,
    projects,
    addProject,
    updateProject,
    deleteProject,
    tasks,
    addTask,
    updateTask,
    deleteTask,
    risks,
    addRisk,
    updateRisk,
    deleteRisk,
    messages,
    addMessage,
    trainingModules,
    addTrainingModule,
    updateTrainingModule,
    deleteTrainingModule,
    visits,
    visitsLoadError,
    addVisit,
    updateVisit,
    deleteVisit,
    uploadVisitAttachments,
    deleteVisitAttachment,
    feedbacks,
    addFeedback,
    updateFeedback,
    deleteFeedback,
    auditLogs,
    auditLogsStatus,
    refreshAuditLogs,
    notifications,
    notificationsLoadError,
    addNotification,
    markNotificationAsRead,
    deleteNotification,
    refreshData
  };

  return (
    <DataContext.Provider value={value}>
      {children}
    </DataContext.Provider>
  );
};

export const useData = () => {
  const context = useContext(DataContext);
  if (context === undefined) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
};
