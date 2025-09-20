# Dynamic Chat System for AI Trip Planner

## Overview

The AI Trip Planner has been completely redesigned with a **dynamic, conversation-driven architecture** that allows the LLM to call MCP tools on-the-fly based on user requests. This replaces the previous static planning approach with a more flexible, interactive system.

## Key Changes

### ❌ Old Architecture (Discarded)
- **Static Planning**: LLM created a fixed plan upfront, then executed tools sequentially
- **Rigid Flow**: Pre-determined tool execution order
- **Limited Flexibility**: Couldn't adapt to user needs during conversation
- **Complex Parameter Mapping**: Required manual parameter updates between tool calls

### ✅ New Architecture (Implemented)
- **Dynamic Tool Calling**: LLM decides which tools to call and when during conversation
- **Conversation-Driven**: Natural chat flow with real-time tool execution
- **MCP Stdio Server**: Clean separation between LLM and tool execution
- **Flexible Parameters**: LLM determines tool parameters dynamically

## Architecture Components

### 1. MCP Server (`MCPServer.js`)
- **Purpose**: Handles tool calls via stdio communication
- **Features**: 
  - Spawns separate process for tool execution
  - JSON-RPC 2.0 protocol for communication
  - Timeout handling and error management
  - Tool discovery and execution

### 2. MCP Server Process (`mcp-server-process.js`)
- **Purpose**: Standalone process that executes MCP tools
- **Features**:
  - Handles tool registry operations
  - Executes tool calls with proper error handling
  - Returns structured responses
  - Manages tool lifecycle

### 3. Conversation Manager (`ConversationManager.js`)
- **Purpose**: Orchestrates the entire chat conversation
- **Features**:
  - Manages conversation state and context
  - Handles LLM interactions
  - Processes tool calls dynamically
  - Maintains conversation history

### 4. Updated AI Service
- **Purpose**: Enhanced to support conversation-based generation
- **Features**:
  - Conversation mode with message arrays
  - System prompt integration
  - Fallback handling for different adapters
  - Tool call parsing and execution

### 5. Dynamic Chat Interface (`DynamicChatInterface.jsx`)
- **Purpose**: Frontend interface for the new system
- **Features**:
  - Real-time tool execution display
  - Visual indicators for different message types
  - Tool call status tracking
  - Responsive design

## How It Works

### 1. User Starts Conversation
```javascript
// User sends: "I want to plan a trip to Paris"
await conversationManager.processMessage(roomId, userMessage);
```

### 2. LLM Analyzes Request
```javascript
// LLM receives system prompt with available tools
const systemPrompt = buildSystemPrompt(context);
const response = await aiService.generateConversationResponse(messages, options);
```

### 3. LLM Calls Tools Dynamically
```javascript
// LLM response contains tool calls:
// <tool_call>locationtools_geocode_location({"location": "Paris, France"})</tool_call>
const parsedResponse = await parseLLMResponse(response, conversation);
```

### 4. Tools Execute via MCP Server
```javascript
// Tool calls are executed through MCP server
const result = await mcpServer.callTool(toolCall.tool, toolCall.arguments);
```

### 5. LLM Continues Conversation
```javascript
// LLM processes tool results and continues conversation
await processWithLLM(conversation);
```

## API Endpoints

### Chat Management
- `POST /api/chat/start` - Start new conversation
- `POST /api/chat/message` - Send message to conversation
- `GET /api/chat/conversation/:roomId` - Get conversation state
- `POST /api/chat/end` - End conversation
- `GET /api/chat/tools` - Get available tools
- `GET /api/chat/status` - Get system status

### WebSocket Events
- `user` - User message
- `assistant` - LLM response
- `tool_execution` - Tool call status
- `llm_thinking` - LLM processing indicator
- `success` - Operation completed
- `error` - Error occurred

## Tool Calling Format

The LLM uses a simple XML-like format for tool calls:

```xml
<tool_call>tool_name({"param": "value"})</tool_call>
```

### Examples:
```xml
<tool_call>locationtools_geocode_location({"location": "Paris, France"})</tool_call>
<tool_call>weathertools_get_weather_forecast({"lat": 48.8566, "lng": 2.3522, "dates": ["2024-01-15", "2024-01-20"]})</tool_call>
<tool_call>placestools_search_places({"query": "museums", "lat": 48.8566, "lng": 2.3522})</tool_call>
```

## Available Tools

The system includes 7 categories of tools:

1. **Location Tools** - Geocoding, reverse geocoding, location details
2. **Places Tools** - Search places, get details, find nearby places
3. **Weather Tools** - Weather forecasts, current conditions, alerts
4. **Transportation Tools** - Directions, travel time, transport options
5. **Booking Tools** - Accommodation, transport, availability, pricing
6. **Cost Tools** - Activity costs, currency rates, budget breakdown
7. **Personalization Tools** - User preferences, local insights, hidden gems

## Testing

### Run the Test Script
```bash
cd server
node test-dynamic-system.js
```

### Run Unit Tests
```bash
cd server
npm test -- --testPathPattern=dynamicChat
```

## Configuration

### Environment Variables
```bash
# AI Service Configuration
OPENAI_API_KEY=your_openai_key
OPENAI_MODEL=gpt-4
OPENAI_TEMPERATURE=0.7

# OpenRouter Configuration (Alternative)
OPENROUTER_API_KEY=your_openrouter_key
OPENROUTER_MODEL=openai/gpt-4o-mini

# Local LLM Configuration (Alternative)
LOCAL_LLM_PATH=/path/to/model.gguf
LOCAL_LLM_GPU_LAYERS=20
LOCAL_LLM_CONTEXT_SIZE=4096
```

## Benefits of New Architecture

### 1. **Flexibility**
- LLM can adapt tool usage based on conversation context
- No rigid execution order
- Dynamic parameter determination

### 2. **User Experience**
- Natural conversation flow
- Real-time tool execution feedback
- Interactive planning process

### 3. **Maintainability**
- Clean separation of concerns
- Modular tool system
- Easy to add new tools

### 4. **Scalability**
- MCP server can be scaled independently
- Tool execution is isolated
- Better error handling and recovery

## Migration Guide

### For Developers
1. **Update Frontend**: Use `DynamicChatInterface` instead of `ChatInterface`
2. **Update API Calls**: Use new `/api/chat/*` endpoints
3. **Handle New Events**: Process new WebSocket message types
4. **Tool Integration**: Tools work the same way, just called dynamically

### For Users
- **No Changes Required**: The interface looks and feels the same
- **Better Experience**: More natural conversation flow
- **Real-time Feedback**: See tools being called and executed
- **More Flexible**: Can ask follow-up questions and get dynamic responses

## Troubleshooting

### Common Issues

1. **MCP Server Not Starting**
   - Check if Node.js is available
   - Verify file permissions
   - Check for port conflicts

2. **Tool Calls Failing**
   - Verify API keys are configured
   - Check tool parameters
   - Review error logs

3. **LLM Not Responding**
   - Check AI service configuration
   - Verify API keys
   - Check rate limits

### Debug Mode
```bash
# Enable debug logging
DEBUG=mcp*,conversation* node server/src/index.js
```

## Future Enhancements

1. **Tool Caching**: Cache tool results for better performance
2. **Parallel Execution**: Execute multiple tools simultaneously
3. **Tool Chaining**: Automatic tool result chaining
4. **Custom Tools**: Allow users to define custom tools
5. **Tool Analytics**: Track tool usage and performance

---

This new architecture provides a much more flexible and user-friendly experience while maintaining the powerful tool capabilities of the original system.
