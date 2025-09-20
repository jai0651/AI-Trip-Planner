const WebSocket = require('ws');
const { v4: uuidv4 } = require('uuid');
const logger = require('../utils/logger');

class ChatService {
  constructor() {
    this.wss = null;
    this.clients = new Map(); // Map of clientId -> WebSocket
    this.rooms = new Map(); // Map of roomId -> Set of clientIds
    this.messageHistory = new Map(); // Map of roomId -> Array of messages
    this.isInitialized = false;
  }

  initialize(server) {
    if (this.isInitialized) {
      logger.chatService('Already initialized');
      return;
    }

    this.wss = new WebSocket.Server({ 
      server,
      path: '/ws',
      cors: {
        origin: process.env.FRONTEND_URL || 'http://localhost:3000',
        credentials: true
      }
    });

    this.wss.on('connection', (ws, req) => {
      const clientId = uuidv4();
      const roomId = this.extractRoomId(req.url) || 'default';
      
      logger.chatService(`New client connected: ${clientId} to room: ${roomId}`);
      
      // Store client connection
      this.clients.set(clientId, {
        ws,
        roomId,
        connectedAt: new Date(),
        lastActivity: new Date()
      });

      // Add client to room
      if (!this.rooms.has(roomId)) {
        this.rooms.set(roomId, new Set());
        this.messageHistory.set(roomId, []);
      }
      this.rooms.get(roomId).add(clientId);

      // Send welcome message
      this.sendToClient(clientId, {
        type: 'system',
        message: 'Connected to AI Trip Planner',
        timestamp: new Date().toISOString(),
        clientId
      });

      // Send recent message history
      this.sendMessageHistory(clientId, roomId);

      // Handle incoming messages
      ws.on('message', (data) => {
        try {
          const message = JSON.parse(data);
          this.handleClientMessage(clientId, message);
        } catch (error) {
          logger.error('Error parsing client message:', { error: error.message, clientId });
          this.sendToClient(clientId, {
            type: 'error',
            message: 'Invalid message format',
            timestamp: new Date().toISOString()
          });
        }
      });

      // Handle client disconnect
      ws.on('close', () => {
        logger.chatService(`Client disconnected: ${clientId}`);
        this.removeClient(clientId);
      });

      // Handle errors
      ws.on('error', (error) => {
        logger.error(`WebSocket error for client ${clientId}:`, { error: error.message, clientId });
        this.removeClient(clientId);
      });

      // Send ping to keep connection alive
      ws.on('pong', () => {
        const client = this.clients.get(clientId);
        if (client) {
          client.lastActivity = new Date();
        }
      });
    });

    // Ping clients every 30 seconds to keep connections alive
    setInterval(() => {
      this.pingClients();
    }, 30000);

    this.isInitialized = true;
    logger.chatService('WebSocket server initialized');
  }

  extractRoomId(url) {
    const match = url.match(/[?&]room=([^&]+)/);
    return match ? decodeURIComponent(match[1]) : null;
  }

  handleClientMessage(clientId, message) {
    const client = this.clients.get(clientId);
    if (!client) return;

    client.lastActivity = new Date();

    switch (message.type) {
      case 'ping':
        this.sendToClient(clientId, {
          type: 'pong',
          timestamp: new Date().toISOString()
        });
        break;

      case 'join_room':
        this.joinRoom(clientId, message.roomId);
        break;

      case 'leave_room':
        this.leaveRoom(clientId, message.roomId);
        break;

      case 'get_history':
        this.sendMessageHistory(clientId, client.roomId);
        break;

      default:
        logger.warn(`Unknown message type: ${message.type}`, { clientId, messageType: message.type });
    }
  }

  joinRoom(clientId, roomId) {
    const client = this.clients.get(clientId);
    if (!client) return;

    // Leave current room
    this.leaveRoom(clientId, client.roomId);

    // Join new room
    if (!this.rooms.has(roomId)) {
      this.rooms.set(roomId, new Set());
      this.messageHistory.set(roomId, []);
    }
    
    this.rooms.get(roomId).add(clientId);
    client.roomId = roomId;

    this.sendToClient(clientId, {
      type: 'system',
      message: `Joined room: ${roomId}`,
      timestamp: new Date().toISOString()
    });

    // Send room history
    this.sendMessageHistory(clientId, roomId);
  }

  leaveRoom(clientId, roomId) {
    if (!this.rooms.has(roomId)) return;

    this.rooms.get(roomId).delete(clientId);
    
    // Clean up empty rooms
    if (this.rooms.get(roomId).size === 0) {
      this.rooms.delete(roomId);
      this.messageHistory.delete(roomId);
    }
  }

  removeClient(clientId) {
    const client = this.clients.get(clientId);
    if (client) {
      this.leaveRoom(clientId, client.roomId);
      this.clients.delete(clientId);
    }
  }

  sendToClient(clientId, message) {
    const client = this.clients.get(clientId);
    if (!client || client.ws.readyState !== WebSocket.OPEN) return;

    try {
      client.ws.send(JSON.stringify(message));
    } catch (error) {
      logger.error(`Error sending message to client ${clientId}:`, { error: error.message, clientId });
      this.removeClient(clientId);
    }
  }

  sendToRoom(roomId, message) {
    if (!this.rooms.has(roomId)) return;

    const roomClients = this.rooms.get(roomId);
    roomClients.forEach(clientId => {
      this.sendToClient(clientId, message);
    });
  }

  sendMessageHistory(clientId, roomId) {
    if (!this.messageHistory.has(roomId)) return;

    const history = this.messageHistory.get(roomId);
    this.sendToClient(clientId, {
      type: 'history',
      messages: history.slice(-50), // Send last 50 messages
      timestamp: new Date().toISOString()
    });
  }

  addMessage(roomId, message) {
    if (!this.messageHistory.has(roomId)) {
      this.messageHistory.set(roomId, []);
    }

    const messageWithId = {
      id: uuidv4(),
      ...message,
      timestamp: new Date().toISOString()
    };

    this.messageHistory.get(roomId).push(messageWithId);

    // Keep only last 100 messages per room
    if (this.messageHistory.get(roomId).length > 100) {
      this.messageHistory.get(roomId).shift();
    }

    // Send to all clients in room
    this.sendToRoom(roomId, messageWithId);
  }

  // Server update methods
  sendServerUpdate(roomId, update) {
    this.addMessage(roomId, {
      type: 'server_update',
      ...update
    });
  }

  sendProgressUpdate(roomId, progress) {
    this.addMessage(roomId, {
      type: 'progress',
      ...progress
    });
  }

  sendToolCall(roomId, toolCall) {
    this.addMessage(roomId, {
      type: 'tool_call',
      ...toolCall
    });
  }

  sendError(roomId, error) {
    this.addMessage(roomId, {
      type: 'error',
      message: error.message || error,
      stack: error.stack,
      timestamp: new Date().toISOString()
    });
  }

  sendSuccess(roomId, success) {
    this.addMessage(roomId, {
      type: 'success',
      ...success
    });
  }

  // MCP-specific update methods
  sendMCPUpdate(roomId, update) {
    this.addMessage(roomId, {
      type: 'mcp_update',
      ...update
    });
  }

  sendLLMThinking(roomId, thought) {
    this.addMessage(roomId, {
      type: 'llm_thinking',
      thought,
      timestamp: new Date().toISOString()
    });
  }

  sendToolExecution(roomId, toolName, parameters, result) {
    this.addMessage(roomId, {
      type: 'tool_execution',
      tool: toolName,
      parameters,
      result,
      timestamp: new Date().toISOString()
    });
  }

  // Utility methods
  pingClients() {
    this.clients.forEach((client, clientId) => {
      if (client.ws.readyState === WebSocket.OPEN) {
        client.ws.ping();
      } else {
        this.removeClient(clientId);
      }
    });
  }

  getStats() {
    return {
      totalClients: this.clients.size,
      totalRooms: this.rooms.size,
      isInitialized: this.isInitialized,
      rooms: Array.from(this.rooms.keys())
    };
  }

  // Cleanup method
  cleanup() {
    if (this.wss) {
      this.wss.close();
    }
    this.clients.clear();
    this.rooms.clear();
    this.messageHistory.clear();
    this.isInitialized = false;
    logger.chatService('Cleaned up');
  }
}

// Export singleton instance
module.exports = new ChatService();
