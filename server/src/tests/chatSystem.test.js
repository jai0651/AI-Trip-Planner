// Load environment variables
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const WebSocket = require('ws');
const http = require('http');
const chatService = require('../services/chatService');

describe('Chat System Integration', () => {
  let server;
  let ws;
  let testRoomId = 'test-room-123';

  beforeAll((done) => {
    // Create HTTP server for testing
    server = http.createServer();
    chatService.initialize(server);
    
    server.listen(0, () => {
      const port = server.address().port;
      const wsUrl = `ws://localhost:${port}/ws?room=${testRoomId}`;
      
      ws = new WebSocket(wsUrl);
      ws.on('open', () => {
        done();
      });
    });
  });

  afterAll((done) => {
    if (ws) {
      ws.close();
    }
    if (server) {
      server.close(done);
    }
  });

  describe('WebSocket Connection', () => {
    test('should connect to WebSocket successfully', (done) => {
      const newWs = new WebSocket(`ws://localhost:${server.address().port}/ws?room=test-connection`);
      
      newWs.on('open', () => {
        expect(newWs.readyState).toBe(WebSocket.OPEN);
        newWs.close();
        done();
      });
      
      newWs.on('error', (error) => {
        done(error);
      });
    });

    test('should receive welcome message on connection', (done) => {
      const newWs = new WebSocket(`ws://localhost:${server.address().port}/ws?room=test-welcome`);
      
      newWs.on('message', (data) => {
        const message = JSON.parse(data);
        if (message.type === 'system' && message.message.includes('Connected')) {
          expect(message.message).toContain('AI Trip Planner');
          newWs.close();
          done();
        }
      });
      
      newWs.on('error', (error) => {
        done(error);
      });
    });
  });

  describe('Message Broadcasting', () => {
    test('should broadcast messages to room members', (done) => {
      const roomId = 'test-broadcast';
      const ws1 = new WebSocket(`ws://localhost:${server.address().port}/ws?room=${roomId}`);
      const ws2 = new WebSocket(`ws://localhost:${server.address().port}/ws?room=${roomId}`);
      
      let messageReceived = false;
      
      ws1.on('open', () => {
        ws2.on('open', () => {
          // Send a message from ws1
          ws1.send(JSON.stringify({
            type: 'user_message',
            message: 'Test message'
          }));
        });
      });
      
      ws2.on('message', (data) => {
        const message = JSON.parse(data);
        if (message.type === 'user_message' && message.message === 'Test message') {
          messageReceived = true;
          ws1.close();
          ws2.close();
          done();
        }
      });
      
      setTimeout(() => {
        if (!messageReceived) {
          ws1.close();
          ws2.close();
          done(new Error('Message not received'));
        }
      }, 5000);
    });
  });

  describe('Chat Service Methods', () => {
    test('should send MCP updates', (done) => {
      const testMessage = {
        message: 'Starting itinerary generation',
        step: 'initialization',
        progress: 0
      };
      
      ws.on('message', (data) => {
        const message = JSON.parse(data);
        if (message.type === 'mcp_update' && message.message === testMessage.message) {
          expect(message.step).toBe(testMessage.step);
          expect(message.progress).toBe(testMessage.progress);
          done();
        }
      });
      
      chatService.sendMCPUpdate(testRoomId, testMessage);
    });

    test('should send tool execution updates', (done) => {
      const toolCall = {
        tool: 'locationtools_geocode_location',
        parameters: { location: 'Varanasi, India' },
        result: { success: true, data: { lat: 25.3176, lng: 82.9739 } },
        status: 'completed',
        purpose: 'Get coordinates',
        step: 1,
        progress: 50
      };
      
      ws.on('message', (data) => {
        const message = JSON.parse(data);
        if (message.type === 'tool_execution' && message.tool === toolCall.tool) {
          expect(message.status).toBe(toolCall.status);
          expect(message.parameters).toEqual(toolCall.parameters);
          done();
        }
      });
      
      chatService.sendToolExecution(testRoomId, toolCall.tool, toolCall.parameters, toolCall.result);
    });

    test('should send success messages', (done) => {
      const successMessage = {
        message: 'Itinerary generated successfully',
        step: 'completed',
        progress: 100,
        itinerary: {
          trip_id: 'test-trip-123',
          days: 3,
          total_cost: 25000
        }
      };
      
      ws.on('message', (data) => {
        const message = JSON.parse(data);
        if (message.type === 'success' && message.message === successMessage.message) {
          expect(message.itinerary).toEqual(successMessage.itinerary);
          done();
        }
      });
      
      chatService.sendSuccess(testRoomId, successMessage);
    });

    test('should send error messages', (done) => {
      const errorMessage = {
        message: 'Failed to generate itinerary',
        stack: 'Error stack trace'
      };
      
      ws.on('message', (data) => {
        const message = JSON.parse(data);
        if (message.type === 'error' && message.message === errorMessage.message) {
          expect(message.stack).toBe(errorMessage.stack);
          done();
        }
      });
      
      chatService.sendError(testRoomId, new Error(errorMessage.message));
    });
  });

  describe('Room Management', () => {
    test('should handle room switching', (done) => {
      const newRoomId = 'test-room-switch';
      const ws1 = new WebSocket(`ws://localhost:${server.address().port}/ws?room=${newRoomId}`);
      
      ws1.on('open', () => {
        // Send join room message
        ws1.send(JSON.stringify({
          type: 'join_room',
          roomId: 'different-room'
        }));
        
        // Send a message to the new room
        setTimeout(() => {
          chatService.sendMCPUpdate('different-room', {
            message: 'Test room switch',
            step: 'test'
          });
        }, 100);
      });
      
      ws1.on('message', (data) => {
        const message = JSON.parse(data);
        if (message.type === 'mcp_update' && message.message === 'Test room switch') {
          ws1.close();
          done();
        }
      });
    });

    test('should maintain message history per room', (done) => {
      const roomId = 'test-history';
      const ws1 = new WebSocket(`ws://localhost:${server.address().port}/ws?room=${roomId}`);
      
      // Send some messages to the room
      chatService.addMessage(roomId, {
        type: 'system',
        message: 'History test message 1'
      });
      
      chatService.addMessage(roomId, {
        type: 'system',
        message: 'History test message 2'
      });
      
      ws1.on('open', () => {
        // Request message history
        ws1.send(JSON.stringify({
          type: 'get_history'
        }));
      });
      
      ws1.on('message', (data) => {
        const message = JSON.parse(data);
        if (message.type === 'history' && message.messages) {
          expect(message.messages.length).toBeGreaterThanOrEqual(2);
          const messages = message.messages.map(m => m.message);
          expect(messages).toContain('History test message 1');
          expect(messages).toContain('History test message 2');
          ws1.close();
          done();
        }
      });
    });
  });

  describe('Connection Management', () => {
    test('should handle client disconnection', (done) => {
      const ws1 = new WebSocket(`ws://localhost:${server.address().port}/ws?room=test-disconnect`);
      
      ws1.on('open', () => {
        const stats = chatService.getStats();
        expect(stats.totalClients).toBeGreaterThan(0);
        
        ws1.close();
        
        // Wait a bit for cleanup
        setTimeout(() => {
          const newStats = chatService.getStats();
          expect(newStats.totalClients).toBeLessThan(stats.totalClients);
          done();
        }, 100);
      });
    });

    test('should handle ping/pong for connection health', (done) => {
      const ws1 = new WebSocket(`ws://localhost:${server.address().port}/ws?room=test-ping`);
      
      ws1.on('open', () => {
        // Send ping
        ws1.send(JSON.stringify({
          type: 'ping'
        }));
      });
      
      ws1.on('message', (data) => {
        const message = JSON.parse(data);
        if (message.type === 'pong') {
          ws1.close();
          done();
        }
      });
    });
  });

  describe('Error Handling', () => {
    test('should handle malformed JSON messages', (done) => {
      const ws1 = new WebSocket(`ws://localhost:${server.address().port}/ws?room=test-malformed`);
      
      ws1.on('open', () => {
        // Send malformed JSON
        ws1.send('{"invalid": json}');
      });
      
      ws1.on('message', (data) => {
        const message = JSON.parse(data);
        if (message.type === 'error' && message.message.includes('Invalid message format')) {
          ws1.close();
          done();
        }
      });
    });

    test('should handle unknown message types', (done) => {
      const ws1 = new WebSocket(`ws://localhost:${server.address().port}/ws?room=test-unknown`);
      
      ws1.on('open', () => {
        // Send unknown message type
        ws1.send(JSON.stringify({
          type: 'unknown_type',
          data: 'test'
        }));
        
        // Should not crash, just ignore
        setTimeout(() => {
          ws1.close();
          done();
        }, 100);
      });
    });
  });

  describe('Performance', () => {
    test('should handle multiple concurrent connections', (done) => {
      const connections = [];
      const numConnections = 10;
      let connectedCount = 0;
      
      for (let i = 0; i < numConnections; i++) {
        const ws = new WebSocket(`ws://localhost:${server.address().port}/ws?room=test-concurrent-${i}`);
        
        ws.on('open', () => {
          connectedCount++;
          if (connectedCount === numConnections) {
            // All connections established
            connections.forEach(ws => ws.close());
            done();
          }
        });
        
        ws.on('error', (error) => {
          done(error);
        });
        
        connections.push(ws);
      }
    });

    test('should handle rapid message sending', (done) => {
      const ws1 = new WebSocket(`ws://localhost:${server.address().port}/ws?room=test-rapid`);
      let messageCount = 0;
      const totalMessages = 50;
      
      ws1.on('open', () => {
        // Send rapid messages
        for (let i = 0; i < totalMessages; i++) {
          chatService.addMessage('test-rapid', {
            type: 'system',
            message: `Rapid message ${i}`
          });
        }
      });
      
      ws1.on('message', (data) => {
        messageCount++;
        if (messageCount >= totalMessages) {
          ws1.close();
          done();
        }
      });
    });
  });
});
