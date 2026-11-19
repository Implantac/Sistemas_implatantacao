import React, { useState } from 'react';
import { Send, Paperclip, Users, Video, Phone } from 'lucide-react';
import { MessageList } from './MessageList';
import { useToast } from '../../contexts/ToastContext';
import { useData } from '../../contexts/DataContext';

export const Communication: React.FC = () => {
  const [newMessage, setNewMessage] = useState('');
  const { showSuccess, showInfo } = useToast();
  const { addMessage, messages, users } = useData();
  const currentUser = users[0];
  const onlineParticipants = users.filter((user) => user.isActive).length;

  const handleSendMessage = async () => {
    if (newMessage.trim()) {
      await addMessage({
        content: newMessage,
        sender: currentUser || {
          id: 'system-user',
          name: 'Sistema',
          email: 'sistema@local',
          role: 'admin_saas',
          companyId: 'saas_company',
          permissions: [],
          isActive: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        },
        recipients: [],
        type: 'text',
        companyId: currentUser?.companyId || 'saas_company',
        isRead: false
      });
      showSuccess('Mensagem enviada', 'Sua mensagem foi enviada com sucesso!');
      setNewMessage('');
    }
  };

  const handleVideoCall = () => {
    showInfo('Videoconferência', 'Iniciando videoconferência...');
  };

  const handlePhoneCall = () => {
    showInfo('Chamada', 'Iniciando chamada de voz...');
  };
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-primary">Comunicação</h2>
        <div className="flex space-x-2">
          <button 
            onClick={handleVideoCall}
            className="bg-success text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors flex items-center space-x-2"
          >
            <Video size={20} />
            <span>Videoconferência</span>
          </button>
          <button 
            onClick={handlePhoneCall}
            className="bg-info text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
          >
            <Phone size={20} />
            <span>Chamada</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Sidebar - Participants */}
        <div className="lg:col-span-1">
          <div className="bg-white border border-gray-200 rounded-lg p-4">
            <div className="flex items-center space-x-2 mb-4">
              <Users size={20} className="text-gray-600" />
              <h3 className="font-semibold text-primary">Participantes</h3>
            </div>

            <div className="space-y-3">
              {users.slice(0, 8).map((user) => (
                <div key={user.id} className="flex items-center space-x-3">
                  <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                    <span className="text-white text-xs font-medium">
                      {user.name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()}
                    </span>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-primary">{user.name}</p>
                    <p className="text-xs text-gray-500">{user.role}</p>
                  </div>
                  <div className={`w-2 h-2 rounded-full ml-auto ${user.isActive ? 'bg-green-400' : 'bg-gray-400'}`}></div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Main Chat Area */}
        <div className="lg:col-span-3">
          <div className="bg-white border border-gray-200 rounded-lg flex flex-col h-[600px]">
            {/* Chat Header */}
            <div className="p-4 border-b border-gray-200">
              <h3 className="font-semibold text-primary">Canal Geral de Implantação</h3>
              <p className="text-sm text-gray-500">{onlineParticipants} participante(s) online</p>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4">
              <MessageList messages={messages} currentUserId={currentUser?.id} />
            </div>

            {/* Message Input */}
            <div className="p-4 border-t border-gray-200">
              <div className="flex space-x-2">
                <button className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors">
                  <Paperclip size={20} />
                </button>
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                  placeholder="Digite sua mensagem..."
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-accent focus:border-transparent"
                />
                <button
                  onClick={handleSendMessage}
                  disabled={!newMessage.trim()}
                  className="bg-accent text-white px-6 py-2 rounded-lg hover:bg-accent-dark disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center space-x-2"
                >
                  <Send size={20} />
                  <span>Enviar</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
