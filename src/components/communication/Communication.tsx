import React, { useState } from 'react';
import { Send, Paperclip, Users, Video, Phone } from 'lucide-react';
import { MessageList } from './MessageList';
import { messages } from '../../data/mockData';
import { useToast } from '../../contexts/ToastContext';
import { useData } from '../../contexts/DataContext';

export const Communication: React.FC = () => {
  const [newMessage, setNewMessage] = useState('');
  const { showSuccess, showInfo } = useToast();
  const { addMessage } = useData();

  const handleSendMessage = () => {
    if (newMessage.trim()) {
      addMessage({
        content: newMessage,
        sender: { 
          id: '1', 
          name: 'Maria Silva',
          email: 'maria.silva@erptech.com.br',
          role: 'admin_saas',
          companyId: 'saas_company',
          permissions: ['all'],
          isActive: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        },
        recipients: [],
        type: 'text',
        companyId: '1',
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
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center">
                  <span className="text-white text-xs font-medium">MS</span>
                </div>
                <div>
                  <p className="text-sm font-medium text-primary">Maria Silva</p>
                  <p className="text-xs text-gray-500">Gerente de Projeto</p>
                </div>
                <div className="w-2 h-2 bg-green-400 rounded-full ml-auto"></div>
              </div>

              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                  <span className="text-white text-xs font-medium">JS</span>
                </div>
                <div>
                  <p className="text-sm font-medium text-primary">João Santos</p>
                  <p className="text-xs text-gray-500">Desenvolvedor</p>
                </div>
                <div className="w-2 h-2 bg-green-400 rounded-full ml-auto"></div>
              </div>

              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-purple-500 rounded-full flex items-center justify-center">
                  <span className="text-white text-xs font-medium">AC</span>
                </div>
                <div>
                  <p className="text-sm font-medium text-primary">Ana Costa</p>
                  <p className="text-xs text-gray-500">Analista</p>
                </div>
                <div className="w-2 h-2 bg-gray-400 rounded-full ml-auto"></div>
              </div>

              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-orange-500 rounded-full flex items-center justify-center">
                  <span className="text-white text-xs font-medium">RC</span>
                </div>
                <div>
                  <p className="text-sm font-medium text-primary">Roberto Cliente</p>
                  <p className="text-xs text-gray-500">Hospital Santa Maria</p>
                </div>
                <div className="w-2 h-2 bg-green-400 rounded-full ml-auto"></div>
              </div>
            </div>
          </div>
        </div>

        {/* Main Chat Area */}
        <div className="lg:col-span-3">
          <div className="bg-white border border-gray-200 rounded-lg flex flex-col h-[600px]">
            {/* Chat Header */}
            <div className="p-4 border-b border-gray-200">
              <h3 className="font-semibold text-primary">ERP Implantação - Hospital Santa Maria</h3>
              <p className="text-sm text-gray-500">4 participantes online</p>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4">
              <MessageList messages={messages} />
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