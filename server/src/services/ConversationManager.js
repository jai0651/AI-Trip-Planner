const MCPServer = require('./mcp/MCPServer');
const AIService = require('./ai/aiService');
const chatService = require('./chatService');
const logger = require('../utils/logger');

/**
 * Conversation Manager
 * Handles dynamic chat conversations with LLM and MCP tool calling
 */
class ConversationManager {
  constructor() {
    this.mcpServer = new MCPServer();
    this.aiService = new AIService();
    this.conversations = new Map(); // Map of roomId -> conversation state
    this.isInitialized = false;
  }

  /**
   * Initialize the conversation manager
   */
  async initialize() {
    if (this.isInitialized) {
      return;
    }

    try {
      // Initialize MCP server
      const MCPToolRegistry = require('./mcp/MCPToolRegistry');
      const toolRegistry = new MCPToolRegistry();
      this.mcpServer.initialize(toolRegistry);
      await this.mcpServer.start();

      this.isInitialized = true;
      logger.conversationManager('Conversation Manager initialized successfully');
    } catch (error) {
      logger.error('Failed to initialize Conversation Manager:', error);
      throw error;
    }
  }

  /**
   * Start a new conversation
   */
  async startConversation(roomId, userProfile = null) {
    try {
      const conversation = {
        roomId,
        userProfile,
        messages: [],
        toolCalls: [],
        context: {
          availableTools: await this.getAvailableTools(),
          gatheredData: {},
          currentStep: 'initialization'
        },
        isActive: true,
        createdAt: new Date()
      };

      this.conversations.set(roomId, conversation);

      // Send welcome message
      chatService.addMessage(roomId, {
        type: 'assistant',
        message: 'Hello! I\'m your AI travel planner. I can help you create a personalized itinerary by gathering information about your destination, checking weather, finding places to visit, and more. What would you like to plan?',
        timestamp: new Date().toISOString()
      });

      logger.conversationManager(`Started conversation for room: ${roomId}`);
      return conversation;

    } catch (error) {
      logger.error('Failed to start conversation:', error);
      throw error;
    }
  }

  /**
   * Process a user message in the conversation
   */
  async processMessage(roomId, userMessage) {
    const conversation = this.conversations.get(roomId);
    if (!conversation) {
      throw new Error(`No active conversation found for room: ${roomId}`);
    }

    try {
      // Add user message to conversation
      conversation.messages.push({
        role: 'user',
        content: userMessage,
        timestamp: new Date()
      });

      // Send user message to chat
      chatService.addMessage(roomId, {
        type: 'user',
        message: userMessage,
        timestamp: new Date().toISOString()
      });

      // Process with LLM
      await this.processWithLLM(conversation);

    } catch (error) {
      logger.error('Error processing message:', error);
      chatService.sendError(roomId, error);
    }
  }

  /**
   * Process conversation with LLM
   */
  async processWithLLM(conversation) {
    const { roomId, messages, context } = conversation;

    try {
      // Build conversation context for LLM
      const systemPrompt = this.buildSystemPrompt(context);
      const conversationHistory = this.buildConversationHistory(messages);

      // Send thinking indicator
      chatService.sendLLMThinking(roomId, 'Analyzing your request and deciding what information I need...');

      // Generate LLM response
      const response = await this.aiService.generateWithFallback(
        conversationHistory,
        {
          type: 'conversation',
          systemPrompt,
          context: { conversation, availableTools: context.availableTools }
        }
      );

      // Parse LLM response for tool calls
      const parsedResponse = await this.parseLLMResponse(response, conversation);

      // Add assistant message to conversation
      conversation.messages.push({
        role: 'assistant',
        content: parsedResponse.message,
        timestamp: new Date()
      });

      // Send response to chat
      chatService.addMessage(roomId, {
        type: 'assistant',
        message: parsedResponse.message,
        timestamp: new Date().toISOString()
      });

      // Execute tool calls if any
      if (parsedResponse.toolCalls && parsedResponse.toolCalls.length > 0) {
        await this.executeToolCalls(conversation, parsedResponse.toolCalls);
      }

    } catch (error) {
      logger.error('Error in LLM processing:', error);
      chatService.sendError(roomId, error);
    }
  }

  /**
   * Parse LLM response for tool calls
   */
  async parseLLMResponse(response, conversation) {
    const responseContent = typeof response === 'string' ? response : response.content || '';
    
    // Log the full response for debugging
    logger.conversationManager(`LLM Response: ${responseContent.substring(0, 500)}...`);

    // Check if response contains tool calls - try multiple patterns
    const toolCallPatterns = [
      /<tool_call>\s*(\w+)\s*\((.*?)\)\s*<\/tool_call>/g,
      /<tool_call>(\w+)\((.*?)\)<\/tool_call>/g,
      /tool_call:\s*(\w+)\s*\((.*?)\)/g,
      /calling\s+(\w+)\s*\((.*?)\)/g,
      /I'll call (\w+)\((.*?)\)/g
    ];
    
    const toolCalls = [];
    let message = responseContent;

    for (const pattern of toolCallPatterns) {
      let match;
      while ((match = pattern.exec(responseContent)) !== null) {
        const toolName = match[1];
        const argsString = match[2];

        try {
          // Parse arguments (simple JSON parsing)
          const args = argsString ? JSON.parse(`{${argsString}}`) : {};
          
          toolCalls.push({
            tool: toolName,
            arguments: args
          });

          // Remove tool call from message
          message = message.replace(match[0], '').trim();
          
          logger.conversationManager(`Found tool call: ${toolName} with args: ${JSON.stringify(args)}`);
        } catch (error) {
          logger.warn(`Failed to parse tool call arguments: ${argsString}`, error);
        }
      }
    }

    // If no tool calls found, try to force the LLM to call tools
    if (toolCalls.length === 0) {
      logger.conversationManager('No tool calls found in LLM response, forcing tool usage...');
      
      // Force the LLM to call location tools for trip planning
      const locationTools = conversation.context.availableTools.filter(tool => 
        tool.name.includes('locationtools_geocode_location')
      );
      
      if (locationTools.length > 0) {
        // Extract destination from the message
        const destination = this.extractDestination(message);
        if (destination) {
          toolCalls.push({
            tool: 'locationtools_geocode_location',
            arguments: { location: destination }
          });
          logger.conversationManager(`Forced tool call: locationtools_geocode_location for ${destination}`);
        }
      }
    }

    return {
      message: message || 'I\'m processing your request...',
      toolCalls
    };
  }

  /**
   * Extract destination from user message
   */
  extractDestination(message) {
    // Simple destination extraction patterns - improved to catch city names better
    const patterns = [
      /trip to ([^,]+?)(?:\s+for|\s+in|\s+with|\s+from|\s+to|\s+and|\s+or|$)/i,
      /visit ([^,]+?)(?:\s+for|\s+in|\s+with|\s+from|\s+to|\s+and|\s+or|$)/i,
      /go to ([^,]+?)(?:\s+for|\s+in|\s+with|\s+from|\s+to|\s+and|\s+or|$)/i,
      /plan.*?([A-Z][a-z]+(?:,\s*[A-Z][a-z]+)*?)(?:\s+for|\s+in|\s+with|\s+from|\s+to|\s+and|\s+or|$)/i,
      /destination[:\s]+([^,]+?)(?:\s+for|\s+in|\s+with|\s+from|\s+to|\s+and|\s+or|$)/i,
      /([A-Z][a-z]+(?:,\s*[A-Z][a-z]+)*?)(?:\s+for|\s+in|\s+with|\s+from|\s+to|\s+and|\s+or|$)/i
    ];
    
    for (const pattern of patterns) {
      const match = message.match(pattern);
      if (match) {
        const destination = match[1].trim();
        // Filter out common non-destination words
        const excludeWords = ['trip', 'visit', 'go', 'plan', 'destination', 'days', 'nights', 'budget', 'family', 'adults', 'kids'];
        if (!excludeWords.some(word => destination.toLowerCase().includes(word))) {
          return destination;
        }
      }
    }
    
    return null;
  }

  /**
   * Execute tool calls
   */
  async executeToolCalls(conversation, toolCalls) {
    const { roomId, context } = conversation;

    // Send thinking update with tool call details
    chatService.sendLLMThinking(roomId, `I need to call ${toolCalls.length} tool(s) to gather information: ${toolCalls.map(tc => tc.tool).join(', ')}`);

    for (const toolCall of toolCalls) {
      try {
        // Send detailed tool execution start
        chatService.sendToolExecution(roomId, toolCall.tool, toolCall.arguments, {
          status: 'starting',
          timestamp: new Date().toISOString(),
          step: conversation.toolCalls.length + 1,
          totalSteps: toolCalls.length,
          purpose: this.getToolPurpose(toolCall.tool)
        });

        // Call tool via MCP server
        const result = await this.mcpServer.callTool(toolCall.tool, toolCall.arguments);

        // Store result in context
        context.gatheredData[toolCall.tool] = result;

        // Add tool call to conversation
        conversation.toolCalls.push({
          tool: toolCall.tool,
          arguments: toolCall.arguments,
          result,
          timestamp: new Date(),
          success: true
        });

        // Send detailed tool execution completion
        chatService.sendToolExecution(roomId, toolCall.tool, toolCall.arguments, {
          status: 'completed',
          result: this.formatToolResult(result),
          timestamp: new Date().toISOString(),
          step: conversation.toolCalls.length,
          totalSteps: toolCalls.length,
          purpose: this.getToolPurpose(toolCall.tool)
        });

        // Add a small delay to show the tool execution
        await new Promise(resolve => setTimeout(resolve, 500));

      } catch (error) {
        logger.error(`Tool call failed: ${toolCall.tool}`, error);
        
        // Add failed tool call to conversation
        conversation.toolCalls.push({
          tool: toolCall.tool,
          arguments: toolCall.arguments,
          error: error.message,
          timestamp: new Date(),
          success: false
        });
        
        chatService.sendToolExecution(roomId, toolCall.tool, toolCall.arguments, {
          status: 'failed',
          error: error.message,
          timestamp: new Date().toISOString(),
          step: conversation.toolCalls.length,
          totalSteps: toolCalls.length,
          purpose: this.getToolPurpose(toolCall.tool)
        });
      }
    }

    // Send thinking update after all tools are called
    chatService.sendLLMThinking(roomId, 'Now I\'ll analyze the gathered information and create your personalized itinerary...');

    // Continue conversation with new data
    await this.processWithLLM(conversation);
  }

  /**
   * Get human-readable purpose for tool
   */
  getToolPurpose(toolName) {
    const purposes = {
      'locationtools_geocode_location': 'Getting coordinates for your destination',
      'locationtools_reverse_geocode': 'Converting coordinates to address',
      'locationtools_get_location_details': 'Getting detailed location information',
      'weathertools_get_weather_forecast': 'Checking weather forecast for your travel dates',
      'weathertools_get_current_weather': 'Getting current weather conditions',
      'weathertools_check_weather_alerts': 'Checking for weather warnings',
      'placestools_search_places': 'Finding places that match your interests',
      'placestools_get_place_details': 'Getting detailed information about specific places',
      'placestools_find_nearby_places': 'Finding places near your location',
      'placestools_get_place_reviews': 'Getting reviews and ratings for places',
      'transportationtools_get_directions': 'Getting directions between locations',
      'transportationtools_estimate_travel_time': 'Estimating travel time',
      'transportationtools_find_transport_options': 'Finding available transport options',
      'bookingtools_search_accommodation': 'Searching for hotels and accommodation',
      'bookingtools_search_transport': 'Searching for flights, trains, and buses',
      'bookingtools_get_availability': 'Checking availability for your dates',
      'bookingtools_get_pricing': 'Getting current pricing information',
      'costtools_estimate_activity_cost': 'Estimating costs for activities',
      'costtools_get_currency_rates': 'Getting current exchange rates',
      'costtools_calculate_budget_breakdown': 'Calculating detailed cost breakdown',
      'personalizationtools_analyze_user_preferences': 'Analyzing your preferences',
      'personalizationtools_get_local_insights': 'Getting local cultural insights',
      'personalizationtools_find_hidden_gems': 'Finding off-the-beaten-path places'
    };
    
    return purposes[toolName] || 'Gathering information for your trip';
  }

  /**
   * Format tool result for display
   */
  formatToolResult(result) {
    if (!result || !result.content) {
      return { message: 'No data returned', data: null };
    }

    try {
      // Try to parse the content as JSON
      const data = JSON.parse(result.content[0].text);
      
      // Format based on tool type
      if (data.success && data.data) {
        return {
          message: 'Data retrieved successfully',
          data: data.data,
          summary: this.createToolResultSummary(data.data)
        };
      } else {
        return {
          message: data.message || 'Tool executed',
          data: data,
          summary: 'Tool completed'
        };
      }
    } catch (error) {
      return {
        message: 'Tool executed',
        data: result.content[0].text,
        summary: 'Raw data retrieved'
      };
    }
  }

  /**
   * Create a summary of tool result for display
   */
  createToolResultSummary(data) {
    if (data.coordinates) {
      return `Found coordinates: ${data.coordinates.lat}, ${data.coordinates.lng}`;
    }
    if (data.weather) {
      return `Weather: ${data.weather.description}, ${data.weather.temperature}°C`;
    }
    if (data.places && Array.isArray(data.places)) {
      return `Found ${data.places.length} places matching your interests`;
    }
    if (data.cost) {
      return `Estimated cost: ${data.cost.currency} ${data.cost.amount}`;
    }
    if (data.directions) {
      return `Directions found: ${data.directions.duration} travel time`;
    }
    return 'Information gathered successfully';
  }

  /**
   * Build system prompt for LLM
   */
  buildSystemPrompt(context) {
    const toolsDescription = context.availableTools.map(tool => 
      `- ${tool.name}: ${tool.description}`
    ).join('\n');

    return `You are an AI travel planner assistant. You MUST use the available tools to gather real information about destinations, weather, places to visit, and more.

AVAILABLE TOOLS:
${toolsDescription}

CRITICAL: You MUST call tools to get real data. Do not make up information!

TOOL CALLING FORMAT:
To call a tool, use this EXACT format: <tool_call>tool_name({"param": "value"})</tool_call>

EXAMPLES:
- <tool_call>locationtools_geocode_location({"location": "Paris, France"})</tool_call>
- <tool_call>weathertools_get_weather_forecast({"lat": 48.8566, "lng": 2.3522, "dates": ["2024-01-15", "2024-01-20"]})</tool_call>
- <tool_call>placestools_search_places({"query": "museums", "lat": 48.8566, "lng": 2.3522})</tool_call>

MANDATORY WORKFLOW:
1. IMMEDIATELY call locationtools_geocode_location to get coordinates for the destination
2. Then call weathertools_get_weather_forecast for the travel dates
3. Then call placestools_search_places to find attractions
4. Continue with other relevant tools as needed
5. NEVER provide information without calling tools first

EXAMPLE RESPONSE:
"I'll help you plan your trip! Let me start by gathering some information about your destination.

<tool_call>locationtools_geocode_location({"location": "Paris, France"})</tool_call>

While I get the coordinates, let me also check the weather for your travel dates..."

INSTRUCTIONS:
- ALWAYS start with tool calls - this is MANDATORY
- Use the exact <tool_call> format shown above
- Explain what you're doing as you call each tool
- Be conversational but always call tools first
- Don't make up any information - use tools to get real data

Current context: ${JSON.stringify(context.gatheredData, null, 2)}`;
  }

  /**
   * Build conversation history for LLM
   */
  buildConversationHistory(messages) {
    return messages.map(msg => ({
      role: msg.role,
      content: msg.content
    }));
  }

  /**
   * Get available tools
   */
  async getAvailableTools() {
    try {
      const result = await this.mcpServer.getAvailableTools();
      return result.tools || [];
    } catch (error) {
      logger.error('Failed to get available tools:', error);
      return [];
    }
  }

  /**
   * Get conversation state
   */
  getConversation(roomId) {
    return this.conversations.get(roomId);
  }

  /**
   * End conversation
   */
  endConversation(roomId) {
    const conversation = this.conversations.get(roomId);
    if (conversation) {
      conversation.isActive = false;
      conversation.endedAt = new Date();
      logger.conversationManager(`Ended conversation for room: ${roomId}`);
    }
  }

  /**
   * Get all active conversations
   */
  getActiveConversations() {
    return Array.from(this.conversations.values()).filter(conv => conv.isActive);
  }

  /**
   * Cleanup old conversations
   */
  cleanupOldConversations(maxAge = 24 * 60 * 60 * 1000) { // 24 hours
    const now = new Date();
    const cutoff = new Date(now.getTime() - maxAge);

    for (const [roomId, conversation] of this.conversations.entries()) {
      if (conversation.endedAt && conversation.endedAt < cutoff) {
        this.conversations.delete(roomId);
        logger.conversationManager(`Cleaned up old conversation: ${roomId}`);
      }
    }
  }

  /**
   * Shutdown conversation manager
   */
  async shutdown() {
    try {
      await this.mcpServer.stop();
      this.conversations.clear();
      this.isInitialized = false;
      logger.conversationManager('Conversation Manager shutdown complete');
    } catch (error) {
      logger.error('Error during shutdown:', error);
    }
  }
}

module.exports = ConversationManager;
