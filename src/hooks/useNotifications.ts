import { useState, useEffect } from 'react';
import { useData } from '../contexts/DataContext';
import { useToast } from '../contexts/ToastContext';
import { Notification } from '../types';

export const useNotifications = () => {
  const { notifications, addNotification, markNotificationAsRead } = useData();
  const { showInfo } = useToast();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    setUnreadCount(notifications.filter(n => !n.isRead).length);
  }, [notifications]);

  const createNotification = (
    type: Notification['type'],
    title: string,
    message: string,
    userId: string = '1',
    companyId: string = '1',
    actionUrl?: string
  ) => {
    addNotification({
      userId,
      companyId,
      type,
      title,
      message,
      isRead: false,
      actionUrl
    });
  };

  const markAsRead = (id: string) => {
    markNotificationAsRead(id);
  };

  const markAllAsRead = () => {
    notifications.forEach(notification => {
      if (!notification.isRead) {
        markNotificationAsRead(notification.id);
      }
    });
  };

  // Auto-generate notifications based on system events
  useEffect(() => {
    const interval = setInterval(() => {
      const shouldGenerate = Math.random() < 0.1; // 10% chance every 30 seconds
      
      if (shouldGenerate) {
        const notificationTypes = [
          {
            type: 'system' as const,
            title: 'Sistema Atualizado',
            message: 'Nova versão do sistema foi implantada com sucesso'
          },
          {
            type: 'task_assigned' as const,
            title: 'Nova Tarefa Atribuída',
            message: 'Uma nova tarefa foi atribuída a você'
          },
          {
            type: 'deadline_approaching' as const,
            title: 'Prazo Aproximando',
            message: 'Uma tarefa importante vence em breve'
          }
        ];
        
        const randomNotification = notificationTypes[Math.floor(Math.random() * notificationTypes.length)];
        createNotification(
          randomNotification.type,
          randomNotification.title,
          randomNotification.message
        );
      }
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  return {
    notifications,
    unreadCount,
    createNotification,
    markAsRead,
    markAllAsRead
  };
};