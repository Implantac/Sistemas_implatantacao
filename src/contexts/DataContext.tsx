import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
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
  Notification
} from '../types';
import { api } from '../services/api';
import { supabase } from '../lib/supabase';

interface DataContextType {
  loading: boolean;
  error: string | null;

  // Companies
  companies: Company[];
  addCompany: (company: Omit<Company, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateCompany: (id: string, company: Partial<Company>) => Promise<void>;
  deleteCompany: (id: string) => Promise<void>;

  // Users
  users: User[];
  addUser: (user: Omit<User, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateUser: (id: string, user: Partial<User>) => Promise<void>;
  deleteUser: (id: string) => Promise<void>;

  // Projects
  projects: Project[];
  addProject: (project: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateProject: (id: string, project: Partial<Project>) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;

  // Tasks
  tasks: Task[];
  addTask: (task: Omit<Task, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateTask: (id: string, task: Partial<Task>) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;

  // Risks
  risks: Risk[];
  addRisk: (risk: Omit<Risk, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateRisk: (id: string, risk: Partial<Risk>) => Promise<void>;
  deleteRisk: (id: string) => Promise<void>;

  // Messages
  messages: Message[];
  addMessage: (message: Omit<Message, 'id' | 'timestamp'>) => Promise<void>;

  // Training Modules
  trainingModules: TrainingModule[];
  addTrainingModule: (module: Omit<TrainingModule, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateTrainingModule: (id: string, module: Partial<TrainingModule>) => Promise<void>;
  deleteTrainingModule: (id: string) => Promise<void>;

  // Feedbacks
  feedbacks: Feedback[];
  addFeedback: (feedback: Omit<Feedback, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateFeedback: (id: string, feedback: Partial<Feedback>) => Promise<void>;
  deleteFeedback: (id: string) => Promise<void>;

  // Audit Logs
  auditLogs: AuditLog[];

  // Notifications
  notifications: Notification[];
  addNotification: (notification: Omit<Notification, 'id' | 'createdAt'>) => void;
  markNotificationAsRead: (id: string) => Promise<void>;
  deleteNotification: (id: string) => void;

  // Refresh data
  refreshData: () => Promise<void>;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export const DataProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [companies, setCompanies] = useState<Company[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [risks, setRisks] = useState<Risk[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [trainingModules, setTrainingModules] = useState<TrainingModule[]>([]);
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);

  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);

      const [companiesData, usersData, projectsData, tasksData, risksData, messagesData, trainingData, feedbacksData, notificationsData] = await Promise.all([
        api.companies.getAll().catch(() => []),
        api.users.getAll().catch(() => []),
        api.projects.getAll().catch(() => []),
        api.tasks.getAll().catch(() => []),
        api.risks.getAll().catch(() => []),
        api.messages.getAll().catch(() => []),
        api.trainingModules.getAll().catch(() => []),
        api.feedbacks.getAll().catch(() => []),
        api.notifications.getAll().catch(() => [])
      ]);

      setCompanies(companiesData);
      setUsers(usersData);
      setProjects(projectsData);
      setTasks(tasksData);
      setRisks(risksData);
      setMessages(messagesData);
      setTrainingModules(trainingData);
      setFeedbacks(feedbacksData);
      setNotifications(notificationsData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
      console.error('Error loading data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();

    const companiesChannel = supabase
      .channel('companies_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'companies' }, () => {
        api.companies.getAll().then(data => setCompanies(data)).catch(() => {});
      })
      .subscribe();

    const projectsChannel = supabase
      .channel('projects_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'projects' }, () => {
        api.projects.getAll().then(data => setProjects(data)).catch(() => {});
      })
      .subscribe();

    const tasksChannel = supabase
      .channel('tasks_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'tasks' }, () => {
        api.tasks.getAll().then(data => setTasks(data)).catch(() => {});
      })
      .subscribe();

    return () => {
      supabase.removeChannel(companiesChannel);
      supabase.removeChannel(projectsChannel);
      supabase.removeChannel(tasksChannel);
    };
  }, []);

  const refreshData = async () => {
    await loadData();
  };

  // Companies CRUD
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

  // Users CRUD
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

  // Projects CRUD
  const addProject = async (projectData: Omit<Project, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      const newProject = await api.projects.create(projectData);
      setProjects(prev => [...prev, newProject]);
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

  // Tasks CRUD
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
      await refreshData();
    } catch (err) {
      console.error('Error adding training module:', err);
      throw err;
    }
  };

  const updateTrainingModule = async (id: string, moduleData: Partial<TrainingModule>) => {
    try {
      await refreshData();
    } catch (err) {
      console.error('Error updating training module:', err);
      throw err;
    }
  };

  const deleteTrainingModule = async (id: string) => {
    try {
      await refreshData();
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
      await refreshData();
    } catch (err) {
      console.error('Error updating feedback:', err);
      throw err;
    }
  };

  const deleteFeedback = async (id: string) => {
    try {
      await refreshData();
    } catch (err) {
      console.error('Error deleting feedback:', err);
      throw err;
    }
  };

  // Notifications
  const addNotification = (notificationData: Omit<Notification, 'id' | 'createdAt'>) => {
    const newNotification: Notification = {
      ...notificationData,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString()
    };
    setNotifications(prev => [newNotification, ...prev]);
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
    setNotifications(prev => prev.filter(notification => notification.id !== id));
  };

  const value: DataContextType = {
    loading,
    error,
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
    feedbacks,
    addFeedback,
    updateFeedback,
    deleteFeedback,
    auditLogs,
    notifications,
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