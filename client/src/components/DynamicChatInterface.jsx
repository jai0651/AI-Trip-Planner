import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Send, Bot, User, Loader2, CheckCircle, XCircle, AlertCircle, Wrench, MapPin, Cloud, Star, Brain, Eye, EyeOff } from 'lucide-react';

const DynamicChatInterface = ({ roomId = 'default', className = '', onItineraryGenerated }) => {
  const navigate = useNavigate();
  const [messages, setMessages] = useState([]);
  const [isConnected, setIsConnected] = useState(false);
  const [ws, setWs] = useState(null);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [conversationStarted, setConversationStarted] = useState(false);
  const [showThinking, setShowThinking] = useState(false);
  const [thinkingProcess, setThinkingProcess] = useState(null);
  const messagesEndRef = useRef(null);
  const wsRef = useRef(null);

  useEffect(() => {
    connectWebSocket();
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [roomId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const connectWebSocket = () => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.hostname}:4000/ws?room=${roomId}`;
    
    const newWs = new WebSocket(wsUrl);
    wsRef.current = newWs;

    newWs.onopen = () => {
      console.log('Connected to WebSocket');
      setIsConnected(true);
      addMessage({
        type: 'system',
        message: 'Connected to AI Trip Planner',
        timestamp: new Date().toISOString()
      });
    };

    newWs.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        handleWebSocketMessage(data);
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    };

    newWs.onclose = () => {
      console.log('WebSocket disconnected');
      setIsConnected(false);
      addMessage({
        type: 'system',
        message: 'Disconnected from server',
        timestamp: new Date().toISOString()
      });
    };

    newWs.onerror = (error) => {
      console.error('WebSocket error:', error);
      setIsConnected(false);
    };

    setWs(newWs);
  };

  const startConversation = async () => {
    try {
      const response = await fetch('/api/chat/start', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ roomId })
      });

      if (response.ok) {
        setConversationStarted(true);
        console.log('Conversation started');
      } else {
        console.error('Failed to start conversation');
      }
    } catch (error) {
      console.error('Error starting conversation:', error);
    }
  };

  // Auto-start conversation when WebSocket connects
  useEffect(() => {
    if (isConnected && !conversationStarted) {
      startConversation();
    }
  }, [isConnected, conversationStarted]);

  const handleWebSocketMessage = (data) => {
    switch (data.type) {
      case 'history':
        setMessages(data.messages || []);
        break;
      case 'user':
      case 'assistant':
      case 'system':
        addMessage({
          type: data.type,
          message: data.message,
          timestamp: data.timestamp
        });
        break;
      case 'llm_thinking':
        addMessage({
          type: 'thinking',
          thought: data.thought,
          timestamp: data.timestamp
        });
        break;
      case 'tool_execution':
        addMessage({
          type: 'tool_execution',
          tool: data.tool,
          parameters: data.parameters,
          result: data.result,
          status: data.status,
          timestamp: data.timestamp
        });
        break;
      case 'success':
        if (data.itinerary) {
          onItineraryGenerated?.(data.itinerary);
        }
        addMessage({
          type: 'success',
          message: data.message,
          timestamp: data.timestamp,
          itinerary: data.itinerary
        });
        break;
      case 'error':
        addMessage({
          type: 'error',
          message: data.message,
          timestamp: data.timestamp
        });
        break;
      default:
        console.log('Unknown message type:', data.type);
    }
  };

  const addMessage = (message) => {
    setMessages(prev => [...prev, { ...message, id: Date.now() }]);
  };

  const sendMessage = async () => {
    if (!inputMessage.trim() || isLoading) return;

    const message = inputMessage.trim();
    setInputMessage('');
    setIsLoading(true);

    try {
      // Send message via API
      const response = await fetch('/api/chat/message', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ roomId, message })
      });

      if (!response.ok) {
        throw new Error('Failed to send message');
      }
    } catch (error) {
      console.error('Error sending message:', error);
      addMessage({
        type: 'error',
        message: 'Failed to send message. Please try again.',
        timestamp: new Date().toISOString()
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchThinkingProcess = async () => {
    try {
      const response = await fetch(`/api/chat/thinking/${roomId}`);
      if (response.ok) {
        const data = await response.json();
        setThinkingProcess(data.thinkingProcess);
      }
    } catch (error) {
      console.error('Error fetching thinking process:', error);
    }
  };

  const toggleThinking = () => {
    if (!showThinking) {
      fetchThinkingProcess();
    }
    setShowThinking(!showThinking);
  };

  const getMessageIcon = (type) => {
    switch (type) {
      case 'user': return <User className="w-4 h-4" />;
      case 'assistant': return <Bot className="w-4 h-4" />;
      case 'system': return <AlertCircle className="w-4 h-4" />;
      case 'thinking': return <Loader2 className="w-4 h-4 animate-spin" />;
      case 'tool_execution': return <Wrench className="w-4 h-4" />;
      case 'success': return <CheckCircle className="w-4 h-4" />;
      case 'error': return <XCircle className="w-4 h-4" />;
      default: return <Bot className="w-4 h-4" />;
    }
  };

  const getToolIcon = (toolName) => {
    if (toolName?.includes('location')) return <MapPin className="w-4 h-4" />;
    if (toolName?.includes('weather')) return <Cloud className="w-4 h-4" />;
    if (toolName?.includes('places')) return <Star className="w-4 h-4" />;
    return <Wrench className="w-4 h-4" />;
  };

  const formatMessage = (message) => {
    if (message.type === 'tool_execution') {
      return (
        <div className="space-y-2">
          <div className="flex items-center gap-2 text-sm text-gray-600">
            {getToolIcon(message.tool)}
            <span className="font-medium">{message.tool}</span>
            <span className={`px-2 py-1 rounded text-xs ${
              message.status === 'completed' ? 'bg-green-100 text-green-800' :
              message.status === 'failed' ? 'bg-red-100 text-red-800' :
              message.status === 'starting' ? 'bg-blue-100 text-blue-800' :
              'bg-gray-100 text-gray-800'
            }`}>
              {message.status}
            </span>
          </div>
          {message.result && (
            <div className="text-xs text-gray-500 bg-gray-50 p-2 rounded">
              {JSON.stringify(message.result, null, 2)}
            </div>
          )}
        </div>
      );
    }

    if (message.type === 'thinking') {
      return (
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>{message.thought}</span>
        </div>
      );
    }

    return message.message;
  };

  return (
    <div className={`flex flex-col h-full bg-white ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b bg-gray-50">
        <div className="flex items-center gap-2">
          <Bot className="w-6 h-6 text-blue-600" />
          <h2 className="text-lg font-semibold">AI Trip Planner</h2>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={toggleThinking}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              showThinking 
                ? 'bg-blue-100 text-blue-700 border border-blue-200' 
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {showThinking ? <EyeOff className="w-4 h-4" /> : <Brain className="w-4 h-4" />}
            {showThinking ? 'Hide Thinking' : 'Travel Agent Thinking'}
          </button>
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`} />
            <span className="text-sm text-gray-600">
              {isConnected ? 'Connected' : 'Disconnected'}
            </span>
          </div>
        </div>
      </div>

      {/* Thinking Process Panel */}
      {showThinking && thinkingProcess && (
        <div className="border-b bg-blue-50 p-4 max-h-64 overflow-y-auto">
          <div className="flex items-center gap-2 mb-3">
            <Brain className="w-5 h-5 text-blue-600" />
            <h3 className="font-semibold text-blue-800">Travel Agent Thinking Process</h3>
          </div>
          
          <div className="space-y-3">
            {/* Summary Stats */}
            <div className="flex gap-4 text-sm">
              <div className="flex items-center gap-1">
                <Wrench className="w-4 h-4 text-gray-600" />
                <span>{thinkingProcess.totalToolCalls} tools called</span>
              </div>
              <div className="flex items-center gap-1">
                <CheckCircle className="w-4 h-4 text-green-600" />
                <span>{thinkingProcess.successfulToolCalls} successful</span>
              </div>
              {thinkingProcess.failedToolCalls > 0 && (
                <div className="flex items-center gap-1">
                  <XCircle className="w-4 h-4 text-red-600" />
                  <span>{thinkingProcess.failedToolCalls} failed</span>
                </div>
              )}
            </div>

            {/* Tool Calls */}
            <div className="space-y-2">
              {thinkingProcess.toolCalls.map((toolCall, index) => (
                <div key={index} className="bg-white rounded-lg p-3 border">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      {getToolIcon(toolCall.tool)}
                      <span className="font-medium text-sm">{toolCall.tool}</span>
                      {toolCall.success ? (
                        <CheckCircle className="w-4 h-4 text-green-600" />
                      ) : (
                        <XCircle className="w-4 h-4 text-red-600" />
                      )}
                    </div>
                    <span className="text-xs text-gray-500">
                      {new Date(toolCall.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                  
                  <div className="text-sm text-gray-600 mb-2">
                    {toolCall.purpose}
                  </div>
                  
                  {toolCall.success && toolCall.result && (
                    <div className="text-xs text-gray-500 bg-gray-50 p-2 rounded">
                      {toolCall.result.summary}
                    </div>
                  )}
                  
                  {!toolCall.success && toolCall.error && (
                    <div className="text-xs text-red-600 bg-red-50 p-2 rounded">
                      Error: {toolCall.error}
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Gathered Data Summary */}
            {thinkingProcess.gatheredData.length > 0 && (
              <div className="mt-4">
                <h4 className="font-medium text-sm text-blue-800 mb-2">Data Gathered:</h4>
                <div className="grid grid-cols-2 gap-2">
                  {thinkingProcess.gatheredData.map((data, index) => (
                    <div key={index} className="text-xs bg-white p-2 rounded border">
                      <div className="font-medium">{data.tool}</div>
                      <div className="text-gray-600">{data.summary}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex gap-3 ${
              message.type === 'user' ? 'justify-end' : 'justify-start'
            }`}
          >
            {message.type !== 'user' && (
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
                {getMessageIcon(message.type)}
              </div>
            )}
            <div
              className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                message.type === 'user'
                  ? 'bg-blue-600 text-white'
                  : message.type === 'error'
                  ? 'bg-red-100 text-red-800'
                  : message.type === 'success'
                  ? 'bg-green-100 text-green-800'
                  : message.type === 'thinking'
                  ? 'bg-yellow-100 text-yellow-800'
                  : message.type === 'tool_execution'
                  ? 'bg-purple-100 text-purple-800'
                  : 'bg-gray-100 text-gray-800'
              }`}
            >
              {formatMessage(message)}
            </div>
            {message.type === 'user' && (
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center">
                <User className="w-4 h-4 text-white" />
              </div>
            )}
          </div>
        ))}
        {isLoading && (
          <div className="flex gap-3 justify-start">
            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
              <Loader2 className="w-4 h-4 animate-spin" />
            </div>
            <div className="bg-gray-100 text-gray-800 px-4 py-2 rounded-lg">
              Thinking...
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="border-t p-4">
        <div className="flex gap-2">
          <input
            type="text"
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Ask me to plan your trip..."
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            disabled={!isConnected || isLoading}
          />
          <button
            onClick={sendMessage}
            disabled={!inputMessage.trim() || !isConnected || isLoading}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default DynamicChatInterface;
