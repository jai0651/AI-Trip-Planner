import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Send, Bot, User, Loader2, CheckCircle, XCircle, AlertCircle } from 'lucide-react';

const ChatInterface = ({ roomId = 'default', className = '', onItineraryGenerated }) => {
  const navigate = useNavigate();
  const [messages, setMessages] = useState([]);
  const [isConnected, setIsConnected] = useState(false);
  const [ws, setWs] = useState(null);
  const [inputMessage, setInputMessage] = useState('');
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

  const handleWebSocketMessage = (data) => {
    switch (data.type) {
      case 'history':
        setMessages(data.messages || []);
        break;
      case 'mcp_update':
        addMessage({
          type: 'mcp_update',
          message: data.message,
          step: data.step,
          progress: data.progress,
          timestamp: data.timestamp,
          plan: data.plan,
          data_sources: data.data_sources
        });
        break;
      case 'tool_execution':
        addMessage({
          type: 'tool_execution',
          tool: data.tool,
          parameters: data.parameters,
          result: data.result,
          status: data.status,
          purpose: data.purpose,
          step: data.step,
          progress: data.progress,
          timestamp: data.timestamp
        });
        break;
      case 'success':
        addMessage({
          type: 'success',
          message: data.message,
          step: data.step,
          progress: data.progress,
          itinerary: data.itinerary,
          timestamp: data.timestamp
        });
        
        // If itinerary is generated successfully, update the parent component
        if (data.itinerary && onItineraryGenerated) {
          console.log('ChatInterface: Calling onItineraryGenerated with:', data.itinerary);
          onItineraryGenerated(data.itinerary);
          // Don't auto-navigate - let the user decide when to view the itinerary
        } else {
          console.log('ChatInterface: Not calling onItineraryGenerated. itinerary:', !!data.itinerary, 'onItineraryGenerated:', !!onItineraryGenerated);
        }
        break;
      case 'error':
        addMessage({
          type: 'error',
          message: data.message,
          stack: data.stack,
          timestamp: data.timestamp
        });
        break;
      default:
        addMessage(data);
    }
  };

  const addMessage = (message) => {
    const id = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    setMessages(prev => {
      // Check for duplicate messages based on content and timestamp
      const isDuplicate = prev.some(existing => 
        existing.message === message.message && 
        existing.type === message.type &&
        Math.abs(new Date(existing.timestamp) - new Date(message.timestamp)) < 1000 // Within 1 second
      );
      
      if (isDuplicate) {
        console.log('Duplicate message detected, skipping:', message);
        return prev;
      }
      
      return [...prev, { id, ...message }];
    });
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const sendMessage = () => {
    if (!inputMessage.trim() || !ws || ws.readyState !== WebSocket.OPEN) return;

    const message = {
      type: 'user_message',
      message: inputMessage,
      timestamp: new Date().toISOString()
    };

    ws.send(JSON.stringify(message));
    addMessage({
      type: 'user',
      message: inputMessage,
      timestamp: new Date().toISOString()
    });
    setInputMessage('');
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const getMessageIcon = (type) => {
    switch (type) {
      case 'system':
        return <Bot className="w-4 h-4 text-blue-500" />;
      case 'user':
        return <User className="w-4 h-4 text-green-500" />;
      case 'mcp_update':
        return <Bot className="w-4 h-4 text-purple-500" />;
      case 'tool_execution':
        return <Loader2 className="w-4 h-4 text-orange-500" />;
      case 'success':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'error':
        return <XCircle className="w-4 h-4 text-red-500" />;
      default:
        return <Bot className="w-4 h-4 text-gray-500" />;
    }
  };

  const getMessageBgColor = (type) => {
    switch (type) {
      case 'system':
        return 'bg-blue-50 border-blue-200';
      case 'user':
        return 'bg-green-50 border-green-200';
      case 'mcp_update':
        return 'bg-purple-50 border-purple-200';
      case 'tool_execution':
        return 'bg-orange-50 border-orange-200';
      case 'success':
        return 'bg-green-50 border-green-200';
      case 'error':
        return 'bg-red-50 border-red-200';
      default:
        return 'bg-gray-50 border-gray-200';
    }
  };

  const formatTimestamp = (timestamp) => {
    return new Date(timestamp).toLocaleTimeString();
  };

  const renderProgressBar = (progress) => {
    if (progress === undefined) return null;
    
    return (
      <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
        <div 
          className="bg-blue-600 h-2 rounded-full transition-all duration-300"
          style={{ width: `${progress}%` }}
        />
      </div>
    );
  };

  const renderToolExecution = (message) => {
    const { tool, parameters, result, status, purpose, step } = message;
    
    return (
      <div className="space-y-2">
        <div className="flex items-center space-x-2">
          {getMessageIcon('tool_execution')}
          <span className="font-medium text-sm">
            {status === 'starting' && 'Starting'}
            {status === 'completed' && 'Completed'}
            {status === 'failed' && 'Failed'}
            {status === 'error' && 'Error'}
            {' '}Tool: {tool}
          </span>
        </div>
        
        {purpose && (
          <p className="text-sm text-gray-600 ml-6">
            Purpose: {purpose}
          </p>
        )}
        
        {step && (
          <p className="text-sm text-gray-600 ml-6">
            Step: {step}
          </p>
        )}
        
        {parameters && (
          <div className="ml-6 text-xs bg-gray-100 p-2 rounded">
            <strong>Parameters:</strong>
            <pre className="mt-1">{JSON.stringify(parameters, null, 2)}</pre>
          </div>
        )}
        
        {result && status === 'completed' && (
          <div className="ml-6 text-xs bg-green-100 p-2 rounded">
            <strong>Result:</strong>
            <pre className="mt-1">{JSON.stringify(result, null, 2)}</pre>
          </div>
        )}
        
        {message.error && (
          <div className="ml-6 text-xs bg-red-100 p-2 rounded">
            <strong>Error:</strong> {message.error}
          </div>
        )}
        
        {renderProgressBar(message.progress)}
      </div>
    );
  };

  const renderMCPUpdate = (message) => {
    const { step, progress, plan, data_sources } = message;
    
    return (
      <div className="space-y-2">
        <div className="flex items-center space-x-2">
          {getMessageIcon('mcp_update')}
          <span className="font-medium text-sm">MCP Update</span>
        </div>
        
        <p className="ml-6">{message.message}</p>
        
        {step && (
          <p className="ml-6 text-sm text-gray-600">
            Step: {step}
          </p>
        )}
        
        {plan && (
          <div className="ml-6 text-xs bg-purple-100 p-2 rounded">
            <strong>Plan:</strong>
            <ul className="mt-1 space-y-1">
              {plan.steps?.map((step, index) => (
                <li key={index} className="flex items-center space-x-2">
                  <span className="w-2 h-2 bg-purple-400 rounded-full" />
                  <span>{step.tool}: {step.purpose}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        
        {data_sources && (
          <div className="ml-6 text-xs bg-blue-100 p-2 rounded">
            <strong>Data Sources:</strong> {data_sources.join(', ')}
          </div>
        )}
        
        {renderProgressBar(progress)}
      </div>
    );
  };

  const renderSuccess = (message) => {
    const { itinerary } = message;
    
    return (
      <div className="space-y-2">
        <div className="flex items-center space-x-2">
          {getMessageIcon('success')}
          <span className="font-medium text-sm text-green-700">Success!</span>
        </div>
        
        <p className="ml-6">{message.message}</p>
        
        {itinerary && (
          <div className="ml-6 text-xs bg-green-100 p-2 rounded">
            <strong>Itinerary Summary:</strong>
            <ul className="mt-1 space-y-1">
              <li>Trip ID: {itinerary.trip_id}</li>
              <li>Days: {itinerary.days}</li>
              <li>Total Cost: {itinerary.currency} {itinerary.total_cost}</li>
              <li>Themes: {itinerary.main_themes?.join(', ')}</li>
            </ul>
          </div>
        )}
        
        {renderProgressBar(message.progress)}
      </div>
    );
  };

  return (
    <div className={`flex flex-col h-full bg-white border border-gray-200 rounded-lg ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-gray-50">
        <div className="flex items-center space-x-2">
          <Bot className="w-5 h-5 text-blue-500" />
          <h3 className="font-semibold text-gray-900">AI Trip Planner</h3>
          <span className="text-xs text-gray-500">Room: {roomId}</span>
        </div>
        <div className="flex items-center space-x-2">
          <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`} />
          <span className="text-xs text-gray-500">
            {isConnected ? 'Connected' : 'Disconnected'}
          </span>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="text-center text-gray-500 py-8">
            <Bot className="w-12 h-12 mx-auto mb-4 text-gray-300" />
            <p>Start generating an itinerary to see real-time updates here!</p>
          </div>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={`p-3 rounded-lg border ${getMessageBgColor(message.type)}`}
            >
              <div className="flex items-start space-x-2">
                {getMessageIcon(message.type)}
                <div className="flex-1">
                  {message.type === 'tool_execution' ? (
                    renderToolExecution(message)
                  ) : message.type === 'mcp_update' ? (
                    renderMCPUpdate(message)
                  ) : message.type === 'success' ? (
                    renderSuccess(message)
                  ) : (
                    <div>
                      <p className="text-sm">{message.message}</p>
                      {message.progress !== undefined && renderProgressBar(message.progress)}
                    </div>
                  )}
                  
                  <div className="text-xs text-gray-500 mt-1">
                    {formatTimestamp(message.timestamp)}
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 border-t border-gray-200">
        <div className="flex space-x-2">
          <input
            type="text"
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Type a message..."
            className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={!isConnected}
          />
          <button
            onClick={sendMessage}
            disabled={!isConnected || !inputMessage.trim()}
            className="px-4 py-2 bg-blue-500 text-white rounded-md hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-1"
          >
            <Send className="w-4 h-4" />
            <span>Send</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChatInterface;
