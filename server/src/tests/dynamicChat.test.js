const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const ConversationManager = require('../services/ConversationManager');
const MCPServer = require('../services/mcp/MCPServer');
const MCPToolRegistry = require('../services/mcp/MCPToolRegistry');

describe('Dynamic Chat System Integration', () => {
  let conversationManager;
  let mcpServer;
  let toolRegistry;

  beforeAll(async () => {
    console.log('🧪 Testing Dynamic Chat System Integration');
    
    // Initialize components
    toolRegistry = new MCPToolRegistry();
    mcpServer = new MCPServer();
    mcpServer.initialize(toolRegistry);
    
    conversationManager = new ConversationManager();
    await conversationManager.initialize();
  });

  afterAll(async () => {
    if (conversationManager) {
      await conversationManager.shutdown();
    }
    if (mcpServer) {
      await mcpServer.stop();
    }
  });

  describe('MCP Server', () => {
    test('should start MCP server successfully', async () => {
      await mcpServer.start();
      expect(mcpServer.isServerRunning()).toBe(true);
      console.log('✅ MCP Server started successfully');
    });

    test('should get available tools', async () => {
      const tools = await mcpServer.getAvailableTools();
      expect(Array.isArray(tools.tools)).toBe(true);
      expect(tools.tools.length).toBeGreaterThan(0);
      console.log(`✅ Found ${tools.tools.length} available tools`);
    });

    test('should call a tool successfully', async () => {
      const result = await mcpServer.callTool('locationtools_geocode_location', {
        location: 'Paris, France'
      });
      
      expect(result).toBeDefined();
      expect(result.content).toBeDefined();
      console.log('✅ Tool call successful');
    });
  });

  describe('Conversation Manager', () => {
    test('should start a conversation', async () => {
      const conversation = await conversationManager.startConversation('test-room-1');
      
      expect(conversation).toBeDefined();
      expect(conversation.roomId).toBe('test-room-1');
      expect(conversation.isActive).toBe(true);
      expect(conversation.context.availableTools.length).toBeGreaterThan(0);
      console.log('✅ Conversation started successfully');
    });

    test('should process a user message', async () => {
      // Mock chat service to avoid WebSocket dependency
      const originalAddMessage = require('../services/chatService').addMessage;
      require('../services/chatService').addMessage = jest.fn();
      
      try {
        await conversationManager.processMessage('test-room-1', 'I want to plan a trip to Paris');
        
        const conversation = conversationManager.getConversation('test-room-1');
        expect(conversation.messages.length).toBeGreaterThan(0);
        console.log('✅ Message processed successfully');
      } finally {
        // Restore original function
        require('../services/chatService').addMessage = originalAddMessage;
      }
    });

    test('should get conversation state', () => {
      const conversation = conversationManager.getConversation('test-room-1');
      
      expect(conversation).toBeDefined();
      expect(conversation.roomId).toBe('test-room-1');
      console.log('✅ Conversation state retrieved');
    });

    test('should end conversation', () => {
      conversationManager.endConversation('test-room-1');
      
      const conversation = conversationManager.getConversation('test-room-1');
      expect(conversation.isActive).toBe(false);
      console.log('✅ Conversation ended successfully');
    });
  });

  describe('Tool Registry Integration', () => {
    test('should have all required tool categories', () => {
      const tools = toolRegistry.getAvailableTools();
      const categories = new Set(tools.map(tool => tool.name.split('_')[0]));
      
      const expectedCategories = [
        'locationtools',
        'placestools', 
        'weathertools',
        'transportationtools',
        'bookingtools',
        'costtools',
        'personalizationtools'
      ];
      
      expectedCategories.forEach(category => {
        expect(categories.has(category)).toBe(true);
      });
      
      console.log('✅ All required tool categories present');
    });

    test('should call tools through registry', async () => {
      const result = await toolRegistry.callTool('locationtools_geocode_location', {
        location: 'Tokyo, Japan'
      });
      
      expect(result).toBeDefined();
      expect(result.success).toBeDefined();
      console.log('✅ Tool called through registry successfully');
    });
  });

  describe('System Integration', () => {
    test('should handle complete conversation flow', async () => {
      // Mock chat service methods
      const chatService = require('../services/chatService');
      const originalMethods = {
        addMessage: chatService.addMessage,
        sendLLMThinking: chatService.sendLLMThinking,
        sendToolExecution: chatService.sendToolExecution,
        sendError: chatService.sendError
      };
      
      // Mock all chat service methods
      Object.keys(originalMethods).forEach(method => {
        chatService[method] = jest.fn();
      });
      
      try {
        // Start a new conversation
        const conversation = await conversationManager.startConversation('integration-test');
        
        // Process a message that should trigger tool calls
        await conversationManager.processMessage('integration-test', 'Plan a 3-day trip to Rome, Italy with a budget of $2000');
        
        // Verify conversation state
        const finalConversation = conversationManager.getConversation('integration-test');
        expect(finalConversation).toBeDefined();
        expect(finalConversation.messages.length).toBeGreaterThan(0);
        
        console.log('✅ Complete conversation flow handled successfully');
      } finally {
        // Restore original methods
        Object.keys(originalMethods).forEach(method => {
          chatService[method] = originalMethods[method];
        });
      }
    });
  });
});
