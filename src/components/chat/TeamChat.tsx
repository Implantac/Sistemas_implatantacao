import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  Smile,
  Paperclip,
  MoreVertical,
  Search,
  X,
  Check,
  CheckCheck,
  Image as ImageIcon,
  File,
  User,
  Users,
  Hash
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface Message {
  id: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  content: string;
  timestamp: Date;
  edited?: boolean;
  reactions?: { emoji: string; users: string[] }[];
  attachments?: { name: string; url: string; type: string }[];
  replyTo?: string;
  status: 'sending' | 'sent' | 'delivered' | 'read';
}

interface Channel {
  id: string;
  name: string;
  type: 'direct' | 'group' | 'channel';
  unread: number;
  lastMessage?: string;
  members?: number;
}

interface TeamChatProps {
  currentUserId: string;
  currentUserName: string;
  currentUserAvatar?: string;
}

export const TeamChat: React.FC<TeamChatProps> = ({
  currentUserId,
  currentUserName,
  currentUserAvatar
}) => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      userId: 'user-2',
      userName: 'Maria Silva',
      content: 'Boa tarde! Conseguiram revisar o documento?',
      timestamp: new Date(Date.now() - 1000 * 60 * 30),
      status: 'read',
      reactions: [{ emoji: '👍', users: ['user-1', 'user-3'] }]
    },
    {
      id: '2',
      userId: currentUserId,
      userName: currentUserName,
      userAvatar: currentUserAvatar,
      content: 'Sim! Já fiz as alterações sugeridas.',
      timestamp: new Date(Date.now() - 1000 * 60 * 25),
      status: 'read'
    },
    {
      id: '3',
      userId: 'user-3',
      userName: 'João Santos',
      content: 'Perfeito! Podemos avançar para a próxima fase.',
      timestamp: new Date(Date.now() - 1000 * 60 * 20),
      status: 'read'
    }
  ]);

  const [channels, setChannels] = useState<Channel[]>([
    { id: '1', name: 'Geral', type: 'channel', unread: 0, members: 45 },
    { id: '2', name: 'Projeto Alpha', type: 'channel', unread: 3, members: 12, lastMessage: 'Nova tarefa adicionada' },
    { id: '3', name: 'Maria Silva', type: 'direct', unread: 1 },
    { id: '4', name: 'Time de Desenvolvimento', type: 'group', unread: 0, members: 8 }
  ]);

  const [activeChannel, setActiveChannel] = useState<Channel>(channels[1]);
  const [inputValue, setInputValue] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [replyingTo, setReplyingTo] = useState<Message | null>(null);
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const emojis = ['😊', '👍', '❤️', '🎉', '🔥', '💯', '👏', '🚀', '✅', '⭐'];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    if (inputValue.length > 0) {
      setIsTyping(true);
      const timeout = setTimeout(() => setIsTyping(false), 1000);
      return () => clearTimeout(timeout);
    } else {
      setIsTyping(false);
    }
  }, [inputValue]);

  const sendMessage = () => {
    if (!inputValue.trim()) return;

    const newMessage: Message = {
      id: Date.now().toString(),
      userId: currentUserId,
      userName: currentUserName,
      userAvatar: currentUserAvatar,
      content: inputValue,
      timestamp: new Date(),
      status: 'sending',
      replyTo: replyingTo?.id
    };

    setMessages(prev => [...prev, newMessage]);
    setInputValue('');
    setReplyingTo(null);

    setTimeout(() => {
      setMessages(prev =>
        prev.map(m => (m.id === newMessage.id ? { ...m, status: 'sent' } : m))
      );
    }, 500);

    setTimeout(() => {
      setMessages(prev =>
        prev.map(m => (m.id === newMessage.id ? { ...m, status: 'delivered' } : m))
      );
    }, 1000);

    setTimeout(() => {
      setMessages(prev =>
        prev.map(m => (m.id === newMessage.id ? { ...m, status: 'read' } : m))
      );
    }, 2000);
  };

  const addReaction = (messageId: string, emoji: string) => {
    setMessages(prev =>
      prev.map(msg => {
        if (msg.id === messageId) {
          const reactions = msg.reactions || [];
          const existingReaction = reactions.find(r => r.emoji === emoji);

          if (existingReaction) {
            if (existingReaction.users.includes(currentUserId)) {
              return {
                ...msg,
                reactions: reactions.map(r =>
                  r.emoji === emoji
                    ? { ...r, users: r.users.filter(u => u !== currentUserId) }
                    : r
                ).filter(r => r.users.length > 0)
              };
            } else {
              return {
                ...msg,
                reactions: reactions.map(r =>
                  r.emoji === emoji ? { ...r, users: [...r.users, currentUserId] } : r
                )
              };
            }
          } else {
            return {
              ...msg,
              reactions: [...reactions, { emoji, users: [currentUserId] }]
            };
          }
        }
        return msg;
      })
    );
  };

  const getStatusIcon = (status: Message['status']) => {
    switch (status) {
      case 'sent':
        return <Check size={14} className="text-gray-400" />;
      case 'delivered':
        return <CheckCheck size={14} className="text-gray-400" />;
      case 'read':
        return <CheckCheck size={14} className="text-blue-500" />;
      default:
        return null;
    }
  };

  const getChannelIcon = (type: Channel['type']) => {
    switch (type) {
      case 'direct':
        return <User size={16} />;
      case 'group':
        return <Users size={16} />;
      default:
        return <Hash size={16} />;
    }
  };

  const filteredChannels = channels.filter(c =>
    c.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="flex h-[600px] bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 overflow-hidden shadow-lg">
      <div className="w-64 border-r border-gray-200 dark:border-gray-700 flex flex-col">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-3">
            Conversas
          </h3>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar..."
              className="w-full pl-10 pr-3 py-2 bg-gray-100 dark:bg-gray-700 border-0 rounded-lg text-sm focus:ring-2 focus:ring-accent"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {filteredChannels.map(channel => (
            <button
              key={channel.id}
              onClick={() => setActiveChannel(channel)}
              className={`w-full flex items-center space-x-3 p-3 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors ${
                activeChannel.id === channel.id ? 'bg-accent/10 border-r-2 border-accent' : ''
              }`}
            >
              <div className={`flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center ${
                channel.type === 'direct'
                  ? 'bg-gradient-to-br from-blue-500 to-blue-600'
                  : channel.type === 'group'
                  ? 'bg-gradient-to-br from-purple-500 to-purple-600'
                  : 'bg-gradient-to-br from-green-500 to-green-600'
              }`}>
                <span className="text-white text-sm">
                  {getChannelIcon(channel.type)}
                </span>
              </div>

              <div className="flex-1 text-left min-w-0">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                    {channel.name}
                  </span>
                  {channel.unread > 0 && (
                    <span className="flex-shrink-0 ml-2 px-2 py-0.5 bg-accent text-white text-xs font-bold rounded-full">
                      {channel.unread}
                    </span>
                  )}
                </div>
                {channel.lastMessage && (
                  <p className="text-xs text-gray-500 dark:text-gray-400 truncate">
                    {channel.lastMessage}
                  </p>
                )}
                {channel.members && (
                  <p className="text-xs text-gray-400 dark:text-gray-500">
                    {channel.members} membros
                  </p>
                )}
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 flex flex-col">
        <div className="p-4 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            {getChannelIcon(activeChannel.type)}
            <div>
              <h3 className="font-bold text-gray-900 dark:text-white">
                {activeChannel.name}
              </h3>
              {activeChannel.members && (
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {activeChannel.members} membros • {isTyping ? 'Alguém está digitando...' : 'Online'}
                </p>
              )}
            </div>
          </div>
          <button className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors">
            <MoreVertical size={20} className="text-gray-500" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((message, index) => {
            const isCurrentUser = message.userId === currentUserId;
            const showAvatar = index === 0 || messages[index - 1].userId !== message.userId;
            const replyToMessage = message.replyTo
              ? messages.find(m => m.id === message.replyTo)
              : null;

            return (
              <div
                key={message.id}
                className={`flex ${isCurrentUser ? 'justify-end' : 'justify-start'} group`}
              >
                <div className={`flex items-end space-x-2 max-w-[70%] ${isCurrentUser ? 'flex-row-reverse space-x-reverse' : ''}`}>
                  {!isCurrentUser && (
                    <div className="flex-shrink-0 w-8 h-8">
                      {showAvatar && (
                        message.userAvatar ? (
                          <img
                            src={message.userAvatar}
                            alt={message.userName}
                            className="w-8 h-8 rounded-full"
                          />
                        ) : (
                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-accent to-accent-dark flex items-center justify-center">
                            <span className="text-xs text-white font-bold">
                              {message.userName.charAt(0)}
                            </span>
                          </div>
                        )
                      )}
                    </div>
                  )}

                  <div>
                    {!isCurrentUser && showAvatar && (
                      <p className="text-xs text-gray-500 dark:text-gray-400 mb-1 ml-2">
                        {message.userName}
                      </p>
                    )}

                    {replyToMessage && (
                      <div className="mb-1 ml-2 p-2 bg-gray-100 dark:bg-gray-700 rounded-lg text-xs">
                        <p className="text-gray-500 dark:text-gray-400 font-semibold">
                          {replyToMessage.userName}
                        </p>
                        <p className="text-gray-600 dark:text-gray-300 truncate">
                          {replyToMessage.content}
                        </p>
                      </div>
                    )}

                    <div
                      className={`relative px-4 py-2 rounded-2xl ${
                        isCurrentUser
                          ? 'bg-gradient-to-br from-accent to-accent-dark text-white'
                          : 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white'
                      }`}
                    >
                      <p className="text-sm break-words">{message.content}</p>

                      {message.reactions && message.reactions.length > 0 && (
                        <div className="absolute -bottom-2 left-2 flex space-x-1">
                          {message.reactions.map((reaction, i) => (
                            <button
                              key={i}
                              onClick={() => addReaction(message.id, reaction.emoji)}
                              className="flex items-center space-x-0.5 px-1.5 py-0.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600 rounded-full text-xs hover:scale-110 transition-transform"
                            >
                              <span>{reaction.emoji}</span>
                              <span className="text-gray-600 dark:text-gray-400">
                                {reaction.users.length}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className={`flex items-center space-x-2 mt-1 ${isCurrentUser ? 'justify-end' : ''}`}>
                      <span className="text-xs text-gray-400">
                        {formatDistanceToNow(message.timestamp, {
                          addSuffix: true,
                          locale: ptBR
                        })}
                      </span>
                      {isCurrentUser && getStatusIcon(message.status)}
                    </div>

                    <div className="opacity-0 group-hover:opacity-100 transition-opacity mt-1 flex items-center space-x-1">
                      {emojis.slice(0, 5).map(emoji => (
                        <button
                          key={emoji}
                          onClick={() => addReaction(message.id, emoji)}
                          className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded text-sm transition-colors"
                        >
                          {emoji}
                        </button>
                      ))}
                      <button
                        onClick={() => setReplyingTo(message)}
                        className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded text-xs text-gray-500 transition-colors"
                      >
                        Responder
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        <div className="p-4 border-t border-gray-200 dark:border-gray-700">
          {replyingTo && (
            <div className="mb-2 p-2 bg-gray-100 dark:bg-gray-700 rounded-lg flex items-center justify-between">
              <div className="text-sm">
                <p className="text-gray-500 dark:text-gray-400 text-xs">
                  Respondendo para {replyingTo.userName}
                </p>
                <p className="text-gray-700 dark:text-gray-300 truncate">
                  {replyingTo.content}
                </p>
              </div>
              <button
                onClick={() => setReplyingTo(null)}
                className="p-1 hover:bg-gray-200 dark:hover:bg-gray-600 rounded"
              >
                <X size={16} />
              </button>
            </div>
          )}

          <div className="flex items-end space-x-2">
            <div className="flex space-x-1">
              <button className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors">
                <Paperclip size={20} className="text-gray-500" />
              </button>
              <button
                onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors relative"
              >
                <Smile size={20} className="text-gray-500" />
                {showEmojiPicker && (
                  <div className="absolute bottom-full left-0 mb-2 p-2 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 grid grid-cols-5 gap-1">
                    {emojis.map(emoji => (
                      <button
                        key={emoji}
                        onClick={() => {
                          setInputValue(prev => prev + emoji);
                          setShowEmojiPicker(false);
                        }}
                        className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded text-xl"
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                )}
              </button>
            </div>

            <textarea
              ref={inputRef}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  sendMessage();
                }
              }}
              placeholder="Digite sua mensagem..."
              rows={1}
              className="flex-1 px-4 py-2 bg-gray-100 dark:bg-gray-700 border-0 rounded-xl resize-none focus:ring-2 focus:ring-accent text-gray-900 dark:text-white"
            />

            <button
              onClick={sendMessage}
              disabled={!inputValue.trim()}
              className="p-3 bg-gradient-to-br from-accent to-accent-dark text-white rounded-xl hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send size={20} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
