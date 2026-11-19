import { useState, useEffect } from 'react';
import { useData } from '../contexts/DataContext';
import { Notification } from '../types';

export const useNotifications = () => {
  const { notifications, addNotification, markNotificationAsRead } = useData();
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

  return {
    notifications,
    unreadCount,
    createNotification,
    markAsRead,
    markAllAsRead
  };
};
