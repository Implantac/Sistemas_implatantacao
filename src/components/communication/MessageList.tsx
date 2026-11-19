import React from 'react';
import { Message } from '../../types';

interface MessageListProps {
  messages: Message[];
  currentUserId?: string;
}

export const MessageList: React.FC<MessageListProps> = ({ messages, currentUserId }) => {
  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString('pt-BR', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatDate = (timestamp: string) => {
    return new Date(timestamp).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  let lastDate = '';

  return (
    <div className="space-y-4">
      {messages.map((message) => {
        const messageDate = formatDate(message.timestamp);
        const showDateSeparator = messageDate !== lastDate;
        lastDate = messageDate;

        const isCurrentUser = !!currentUserId && message.sender.id === currentUserId;

        return (
          <div key={message.id}>
            {showDateSeparator && (
              <div className="flex items-center justify-center my-4">
                <div className="bg-gray-100 text-gray-600 text-xs px-3 py-1 rounded-full">
                  {messageDate}
                </div>
              </div>
            )}

            <div className={`flex ${isCurrentUser ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-xs lg:max-w-md ${isCurrentUser ? 'order-2' : 'order-1'}`}>
                {!isCurrentUser && (
                  <div className="flex items-center space-x-2 mb-1">
                    <div className="w-6 h-6 bg-accent rounded-full flex items-center justify-center">
                      <span className="text-white text-xs font-medium">
                        {message.sender.name.split(' ').map(n => n[0]).join('')}
                      </span>
                    </div>
                    <span className="text-sm font-medium text-primary">{message.sender.name}</span>
                  </div>
                )}

                <div
                  className={`px-4 py-2 rounded-lg ${
                    isCurrentUser
                      ? 'bg-accent text-white'
                      : 'bg-gray-100 text-primary'
                  }`}
                >
                  <p className="text-sm">{message.content}</p>
                </div>

                <div className={`text-xs text-gray-500 mt-1 ${isCurrentUser ? 'text-right' : 'text-left'}`}>
                  {formatTime(message.timestamp)}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
