#!/usr/bin/env node

/**
 * MCP Server Process
 * This process handles tool calls via stdio communication
 * It acts as a bridge between the main server and MCP tools
 */

const MCPToolRegistry = require('./MCPToolRegistry');
const logger = require('../../utils/logger');

class MCPServerProcess {
  constructor() {
    this.toolRegistry = new MCPToolRegistry();
    this.isReady = false;
    this.setupStdioHandlers();
  }

  setupStdioHandlers() {
    // Handle stdin messages
    process.stdin.on('data', (data) => {
      this.handleMessage(data);
    });

    // Handle process termination
    process.on('SIGINT', () => {
      this.shutdown();
    });

    process.on('SIGTERM', () => {
      this.shutdown();
    });

    // Handle uncaught exceptions
    process.on('uncaughtException', (error) => {
      logger.error('MCP Server Process uncaught exception:', error);
      this.shutdown();
    });

    process.on('unhandledRejection', (reason, promise) => {
      logger.error('MCP Server Process unhandled rejection:', reason);
      this.shutdown();
    });

    // Mark as ready
    this.isReady = true;
    logger.mcpServer('MCP Server Process started and ready');
  }

  async handleMessage(data) {
    const lines = data.toString().trim().split('\n');
    
    for (const line of lines) {
      if (!line.trim()) continue;

      try {
        const message = JSON.parse(line);
        logger.mcpServer(`Received message: ${JSON.stringify(message)}`);
        await this.processMessage(message);
      } catch (error) {
        logger.error('Error parsing message:', error);
        this.sendError(null, -32700, 'Parse error', error.message);
      }
    }
  }

  async processMessage(message) {
    const { jsonrpc, id, method, params } = message;

    if (jsonrpc !== '2.0') {
      this.sendError(id, -32600, 'Invalid Request', 'jsonrpc must be 2.0');
      return;
    }

    try {
      let result;

      switch (method) {
        case 'ping':
          result = { status: 'ready', timestamp: new Date().toISOString() };
          break;

        case 'tools/list':
          result = await this.listTools();
          break;

        case 'tools/call':
          result = await this.callTool(params);
          break;

        case 'tools/describe':
          result = await this.describeTool(params);
          break;

        default:
          this.sendError(id, -32601, 'Method not found', `Unknown method: ${method}`);
          return;
      }

      this.sendResponse(id, result);

    } catch (error) {
      logger.error('Error processing message:', error);
      this.sendError(id, -32603, 'Internal error', error.message);
    }
  }

  async listTools() {
    const tools = this.toolRegistry.getAvailableTools();
    return {
      tools: tools.map(tool => ({
        name: tool.name,
        description: tool.description,
        inputSchema: {
          type: 'object',
          properties: tool.parameters,
          required: Object.keys(tool.parameters).filter(key => 
            tool.parameters[key].required
          )
        }
      }))
    };
  }

  async callTool(params) {
    const { name, arguments: args } = params;

    if (!name) {
      throw new Error('Tool name is required');
    }

    if (!args || typeof args !== 'object') {
      throw new Error('Tool arguments must be an object');
    }

    logger.mcpServer(`Calling tool: ${name} with args:`, args);

    try {
      const result = await this.toolRegistry.callTool(name, args);
      
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify(result, null, 2)
          }
        ],
        isError: false
      };

    } catch (error) {
      logger.error(`Tool call failed: ${name}`, error);
      
      return {
        content: [
          {
            type: 'text',
            text: `Error: ${error.message}`
          }
        ],
        isError: true
      };
    }
  }

  async describeTool(params) {
    const { name } = params;

    if (!name) {
      throw new Error('Tool name is required');
    }

    const tools = this.toolRegistry.getAvailableTools();
    const tool = tools.find(t => t.name === name);

    if (!tool) {
      throw new Error(`Tool not found: ${name}`);
    }

    return {
      name: tool.name,
      description: tool.description,
      inputSchema: {
        type: 'object',
        properties: tool.parameters,
        required: Object.keys(tool.parameters).filter(key => 
          tool.parameters[key].required
        )
      }
    };
  }

  sendResponse(id, result) {
    const response = {
      jsonrpc: '2.0',
      id,
      result
    };

    process.stdout.write(JSON.stringify(response) + '\n');
  }

  sendError(id, code, message, data = null) {
    const error = {
      jsonrpc: '2.0',
      id,
      error: {
        code,
        message,
        ...(data && { data })
      }
    };

    process.stdout.write(JSON.stringify(error) + '\n');
  }

  shutdown() {
    logger.mcpServer('MCP Server Process shutting down');
    process.exit(0);
  }
}

// Start the server process
new MCPServerProcess();
