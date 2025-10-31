import React, { useState, useEffect } from 'react';
import { Brain, MessageCircle, Lightbulb, TrendingUp, Target, Zap, Send, Mic, MicOff } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';

interface AIMessage {
  id: string;
  type: 'user' | 'ai';
  content: string;
  timestamp: string;
  suggestions?: string[];
}

interface AIInsight {
  id: string;
  title: string;
  description: string;
  confidence: number;
  actionable: boolean;
  category: 'optimization' | 'prediction' | 'recommendation' | 'alert';
}

export const AIAssistant: React.FC = () => {
  const { showSuccess, showInfo } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<AIMessage[]>([
    {
      id: '1',
      type: 'ai',
      content: 'Olá! Sou seu assistente de IA. Como posso ajudar você hoje? Posso analisar dados, gerar insights ou responder perguntas sobre seus projetos.',
      timestamp: new Date().toISOString(),
      suggestions: ['Analisar performance dos projetos', 'Identificar riscos potenciais', 'Otimizar recursos da equipe']
    }
  ]);
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [isListening, setIsListening] = useState(false);

  const [aiInsights] = useState<AIInsight[]>([
    {
      id: '1',
      title: 'Otimização de Cronograma',
      description: 'Baseado nos dados históricos, recomendo ajustar o cronograma do projeto Hospital Santa Maria para evitar atrasos.',
      confidence: 87,
      actionable: true,
      category: 'optimization'
    },
    {
      id: '2',
      title: 'Predição de Orçamento',
      description: 'Há 78% de probabilidade de estouro de orçamento no projeto ABC se mantido o ritmo atual de gastos.',
      confidence: 78,
      actionable: true,
      category: 'prediction'
    },
    {
      id: '3',
      title: 'Recomendação de Equipe',
      description: 'Sugiro realocar Ana Costa para o projeto ABC para acelerar a entrega em 15%.',
      confidence: 92,
      actionable: true,
      category: 'recommendation'
    }
  ]);

  const generateAIResponse = (userMessage: string): string => {
    const responses = {
      'projetos': 'Analisando seus projetos... Você tem 2 projetos ativos com progresso médio de 82%. O projeto Hospital Santa Maria está 75% concluído e o projeto ABC está em 90%. Recomendo focar na finalização do projeto ABC.',
      'riscos': 'Identifiquei 2 riscos ativos em seus projetos. O risco de atraso na migração de dados tem probabilidade de 70% e impacto alto. Recomendo alocar recursos adicionais.',
      'equipe': 'Sua equipe tem eficiência média de 94.2%. Maria Silva está sobrecarregada (95% utilização), enquanto Ana Costa tem capacidade disponível (65% utilização). Sugiro redistribuir tarefas.',
      'orçamento': 'Análise financeira mostra utilização de 73% do orçamento total. Projeto Hospital Santa Maria está dentro do orçamento, mas projeto ABC precisa de atenção.',
      'performance': 'Performance geral está excelente! Taxa de conclusão de 87%, satisfação do cliente em 4.6/5 e uptime do sistema em 99.8%.'
    };

    const lowerMessage = userMessage.toLowerCase();
    
    for (const [key, response] of Object.entries(responses)) {
      if (lowerMessage.includes(key)) {
        return response;
      }
    }

    return 'Entendi sua pergunta. Com base nos dados atuais, posso fornecer análises detalhadas sobre projetos, riscos, equipe, orçamento e performance. Que aspecto específico você gostaria de explorar?';
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim()) return;

    const userMessage: AIMessage = {
      id: Date.now().toString(),
      type: 'user',
      content: inputMessage,
      timestamp: new Date().toISOString()
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsTyping(true);

    // Simulate AI processing
    await new Promise(resolve => setTimeout(resolve, 1500));

    const aiResponse: AIMessage = {
      id: (Date.now() + 1).toString(),
      type: 'ai',
      content: generateAIResponse(inputMessage),
      timestamp: new Date().toISOString(),
      suggestions: ['Gerar relatório detalhado', 'Criar plano de ação', 'Agendar reunião']
    };

    setMessages(prev => [...prev, aiResponse]);
    setIsTyping(false);
  };

  const handleSuggestionClick = (suggestion: string) => {
    setInputMessage(suggestion);
  };

  const toggleVoiceInput = () => {
    setIsListening(!isListening);
    if (!isListening) {
      showInfo('Assistente de Voz', 'Iniciando reconhecimento de voz...');
      // Simulate voice recognition
      setTimeout(() => {
        setInputMessage('Como está a performance dos meus projetos?');
        setIsListening(false);
        showSuccess('Voz Reconhecida', 'Comando de voz processado com sucesso!');
      }, 3000);
    }
  };

  const getInsightIcon = (category: AIInsight['category']) => {
    switch (category) {
      case 'optimization':
        return <Zap size={20} className="text-orange-500" />;
      case 'prediction':
        return <TrendingUp size={20} className="text-blue-500" />;
      case 'recommendation':
        return <Lightbulb size={20} className="text-yellow-500" />;
      case 'alert':
        return <Target size={20} className="text-red-500" />;
      default:
        return <Brain size={20} className="text-purple-500" />;
    }
  };

  return (
    <>
      {/* AI Assistant Button */}
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 w-16 h-16 bg-gradient-to-br from-purple-500 via-indigo-500 to-blue-500 text-white rounded-full shadow-2xl hover:shadow-3xl transition-all duration-300 hover:scale-110 z-40 animate-glow"
      >
        <Brain size={24} className="mx-auto" />
      </button>

      {/* AI Assistant Panel */}
      {isOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn">
          <div className="bg-white/95 dark:bg-gray-800/95 backdrop-blur-xl rounded-3xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden border border-gray-200/50 dark:border-gray-700/50 animate-scaleIn">
            {/* Header */}
            <div className="p-6 border-b border-gray-200 dark:border-gray-700 bg-gradient-to-r from-purple-50/80 to-indigo-50/80 dark:from-purple-900/20 dark:to-indigo-900/20">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-indigo-600 rounded-2xl flex items-center justify-center shadow-lg">
                    <Brain size={24} className="text-white" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-indigo-600 bg-clip-text text-transparent">
                      Assistente de IA
                    </h2>
                    <p className="text-gray-600 dark:text-gray-300">Powered by Advanced AI • Sempre aprendendo</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
                >
                  ×
                </button>
              </div>
            </div>

            <div className="flex h-[70vh]">
              {/* Chat Area */}
              <div className="flex-1 flex flex-col">
                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-6 space-y-4">
                  {messages.map((message) => (
                    <div key={message.id} className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-xs lg:max-w-md p-4 rounded-2xl ${
                        message.type === 'user'
                          ? 'bg-gradient-to-r from-accent to-accent-dark text-white'
                          : 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white'
                      } shadow-lg`}>
                        <p className="text-sm leading-relaxed">{message.content}</p>
                        {message.suggestions && (
                          <div className="mt-3 space-y-2">
                            {message.suggestions.map((suggestion, index) => (
                              <button
                                key={index}
                                onClick={() => handleSuggestionClick(suggestion)}
                                className="block w-full text-left text-xs bg-white/20 hover:bg-white/30 px-3 py-2 rounded-lg transition-colors"
                              >
                                {suggestion}
                              </button>
                            ))}
                          </div>
                        )}
                        <div className="text-xs opacity-75 mt-2">
                          {new Date(message.timestamp).toLocaleTimeString('pt-BR')}
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  {isTyping && (
                    <div className="flex justify-start">
                      <div className="bg-gray-100 dark:bg-gray-700 p-4 rounded-2xl shadow-lg">
                        <div className="flex space-x-1">
                          <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                          <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                          <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Input Area */}
                <div className="p-6 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700">
                  <div className="flex space-x-3">
                    <button
                      onClick={toggleVoiceInput}
                      className={`p-3 rounded-xl transition-all duration-300 ${
                        isListening 
                          ? 'bg-red-500 text-white animate-pulse' 
                          : 'bg-gray-200 dark:bg-gray-600 text-gray-600 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-500'
                      }`}
                    >
                      {isListening ? <MicOff size={20} /> : <Mic size={20} />}
                    </button>
                    <input
                      type="text"
                      value={inputMessage}
                      onChange={(e) => setInputMessage(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                      placeholder="Digite sua pergunta ou comando..."
                      className="flex-1 px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white dark:bg-gray-600 text-gray-900 dark:text-white"
                    />
                    <button
                      onClick={handleSendMessage}
                      disabled={!inputMessage.trim() || isTyping}
                      className="bg-gradient-to-r from-purple-500 to-indigo-600 text-white px-6 py-3 rounded-xl hover:from-purple-600 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 flex items-center space-x-2 shadow-lg hover:shadow-xl"
                    >
                      <Send size={20} />
                      <span>Enviar</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* AI Insights Sidebar */}
              <div className="w-80 border-l border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-700 p-6">
                <h3 className="text-lg font-bold text-primary dark:text-white mb-4">Insights de IA</h3>
                <div className="space-y-4">
                  {aiInsights.map((insight) => (
                    <div key={insight.id} className="bg-white dark:bg-gray-600 p-4 rounded-xl border border-gray-200 dark:border-gray-500 hover:shadow-lg transition-all duration-300">
                      <div className="flex items-start space-x-3">
                        {getInsightIcon(insight.category)}
                        <div className="flex-1">
                          <h4 className="font-semibold text-primary dark:text-white text-sm mb-1">{insight.title}</h4>
                          <p className="text-xs text-gray-600 dark:text-gray-300 mb-2">{insight.description}</p>
                          <div className="flex items-center justify-between">
                            <span className="text-xs text-gray-500">Confiança: {insight.confidence}%</span>
                            {insight.actionable && (
                              <button
                                onClick={() => showInfo('IA', `Implementando: ${insight.title}`)}
                                className="text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded-full hover:bg-purple-200 transition-colors"
                              >
                                Implementar
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};