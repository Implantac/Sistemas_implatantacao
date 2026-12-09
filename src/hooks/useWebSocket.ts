import { useState, useEffect, useRef } from 'react';

interface WebSocketMessage {
  type: string;
  data: any;
  timestamp: string;
}

interface UseWebSocketOptions {
  url?: string;
  reconnectAttempts?: number;
  reconnectInterval?: number;
  onMessage?: (message: WebSocketMessage) => void;
  onConnect?: () => void;
  onDisconnect?: () => void;
  onError?: (error: Event) => void;
}

export const useWebSocket = (options: UseWebSocketOptions = {}) => {
  const {
    url = 'wss://api.usesistemas.com.br/ws',
    reconnectAttempts = 5,
    reconnectInterval = 3000,
    onMessage,
    onConnect,
    onDisconnect,
    onError
  } = options;

  const [isConnected, setIsConnected] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'disconnected' | 'error'>('disconnected');
  const [lastMessage, setLastMessage] = useState<WebSocketMessage | null>(null);
  const [messageHistory, setMessageHistory] = useState<WebSocketMessage[]>([]);
  
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const reconnectCountRef = useRef(0);

  const connect = () => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      return;
    }

    setConnectionStatus('connecting');
    
    try {
      // Simula a conexão WebSocket para demonstração
      setTimeout(() => {
        setIsConnected(true);
        setConnectionStatus('connected');
        reconnectCountRef.current = 0;
        onConnect?.();
        
        // Simula o recebimento de mensagens
        const messageInterval = setInterval(() => {
          if (Math.random() > 0.7) {
            const message: WebSocketMessage = {
              type: 'notification',
              data: {
                title: 'Atualização do Sistema',
                message: 'Nova atividade detectada no projeto',
                priority: 'medium'
              },
              timestamp: new Date().toISOString()
            };
            
            setLastMessage(message);
            setMessageHistory(prev => [message, ...prev.slice(0, 49)]);
            onMessage?.(message);
          }
        }, 10000);

        return () => clearInterval(messageInterval);
      }, 1000);
      
    } catch (error) {
      setConnectionStatus('error');
      onError?.(error as Event);
      scheduleReconnect();
    }
  };

  const disconnect = () => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
    }
    
    setIsConnected(false);
    setConnectionStatus('disconnected');
    onDisconnect?.();
  };

  const scheduleReconnect = () => {
    if (reconnectCountRef.current < reconnectAttempts) {
      reconnectTimeoutRef.current = setTimeout(() => {
        reconnectCountRef.current++;
        connect();
      }, reconnectInterval);
    }
  };

  const sendMessage = (message: any) => {
    if (isConnected) {
      // Simula o envio de mensagem
      console.log('Sending message:', message);
      return true;
    }
    return false;
  };

  useEffect(() => {
    connect();
    
    return () => {
      disconnect();
    };
  }, []);

  return {
    isConnected,
    connectionStatus,
    lastMessage,
    messageHistory,
    sendMessage,
    connect,
    disconnect
  };
};
