const { spawn } = require('child_process');
const logger = require('../../utils/logger');

/**
 * MCP Server for handling tool calls via stdio
 * This server acts as a bridge between the LLM and MCP tools
 */
class MCPServer {
  constructor() {
    this.toolRegistry = null;
    this.isRunning = false;
    this.process = null;
    this.messageId = 0;
    this.pendingCalls = new Map();
  }

  /**
   * Initialize the MCP server with tool registry
   */
  initialize(toolRegistry) {
    this.toolRegistry = toolRegistry;
    logger.mcpServer('MCP Server initialized with tool registry');
  }

  /**
   * Start the MCP server process
   */
  async start() {
    if (this.isRunning) {
      logger.mcpServer('MCP Server already running');
      return;
    }

    try {
      // Start the MCP server process
      const nodePath = process.execPath; // Use the same node that's running this process
      this.process = spawn(nodePath, [__dirname + '/mcp-server-process.js'], {
        stdio: ['pipe', 'pipe', 'pipe'],
        cwd: __dirname
      });

      this.process.stdout.on('data', (data) => {
        this.handleServerResponse(data);
      });

      this.process.stderr.on('data', (data) => {
        logger.error('MCP Server stderr:', data.toString());
      });

      this.process.on('close', (code) => {
        logger.mcpServer(`MCP Server process exited with code ${code}`);
        this.isRunning = false;
      });

      this.process.on('error', (error) => {
        logger.error('MCP Server process error:', error);
        this.isRunning = false;
      });

      // Wait for server to be ready
      await this.waitForServerReady();
      this.isRunning = true;
      logger.mcpServer('MCP Server started successfully');

    } catch (error) {
      logger.error('Failed to start MCP Server:', error);
      throw error;
    }
  }

  /**
   * Stop the MCP server
   */
  async stop() {
    if (!this.isRunning || !this.process) {
      return;
    }

    try {
      this.process.kill();
      this.isRunning = false;
      this.pendingCalls.clear();
      logger.mcpServer('MCP Server stopped');
    } catch (error) {
      logger.error('Error stopping MCP Server:', error);
    }
  }

  /**
   * Call a tool via MCP server
   */
  async callTool(toolName, parameters) {
    if (!this.isRunning) {
      throw new Error('MCP Server is not running');
    }

    const messageId = ++this.messageId;
    const message = {
      jsonrpc: '2.0',
      id: messageId,
      method: 'tools/call',
      params: {
        name: toolName,
        arguments: parameters
      }
    };

    return new Promise((resolve, reject) => {
      // Store the pending call
      this.pendingCalls.set(messageId, { resolve, reject });

      // Send the message to the server
      this.process.stdin.write(JSON.stringify(message) + '\n');

      // Set timeout for the call
      setTimeout(() => {
        if (this.pendingCalls.has(messageId)) {
          this.pendingCalls.delete(messageId);
          reject(new Error(`Tool call timeout: ${toolName}`));
        }
      }, 30000); // 30 second timeout
    });
  }

  /**
   * Get available tools from MCP server
   */
  async getAvailableTools() {
    if (!this.isRunning) {
      throw new Error('MCP Server is not running');
    }

    const messageId = ++this.messageId;
    const message = {
      jsonrpc: '2.0',
      id: messageId,
      method: 'tools/list'
    };

    logger.mcpServer(`Sending getAvailableTools request: ${JSON.stringify(message)}`);

    return new Promise((resolve, reject) => {
      this.pendingCalls.set(messageId, { resolve, reject });

      try {
        this.process.stdin.write(JSON.stringify(message) + '\n');
        logger.mcpServer(`Sent message to MCP server process`);
      } catch (error) {
        logger.error('Error sending message to MCP server:', error);
        reject(error);
        return;
      }

      setTimeout(() => {
        if (this.pendingCalls.has(messageId)) {
          this.pendingCalls.delete(messageId);
          logger.error('Get tools timeout - no response from MCP server');
          reject(new Error('Get tools timeout'));
        }
      }, 10000);
    });
  }

  /**
   * Handle responses from MCP server
   */
  handleServerResponse(data) {
    const lines = data.toString().trim().split('\n');
    
    logger.mcpServer(`Received response from MCP server: ${data.toString().substring(0, 200)}...`);
    
    for (const line of lines) {
      if (!line.trim()) continue;

      try {
        const response = JSON.parse(line);
        logger.mcpServer(`Parsed response: ${JSON.stringify(response)}`);
        
        if (response.id && this.pendingCalls.has(response.id)) {
          const { resolve, reject } = this.pendingCalls.get(response.id);
          this.pendingCalls.delete(response.id);

          if (response.error) {
            logger.error('MCP Server returned error:', response.error);
            reject(new Error(response.error.message || 'MCP Server error'));
          } else {
            logger.mcpServer(`Resolving call ${response.id} with result`);
            resolve(response.result);
          }
        } else {
          logger.mcpServer(`No pending call found for response ID: ${response.id}`);
        }
      } catch (error) {
        logger.error('Error parsing MCP server response:', error);
      }
    }
  }

  /**
   * Wait for server to be ready
   */
  async waitForServerReady() {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error('MCP Server startup timeout'));
      }, 5000);

      // Just wait for the process to start, no ping needed
      setTimeout(() => {
        if (this.process && !this.process.killed) {
          clearTimeout(timeout);
          resolve();
        } else {
          clearTimeout(timeout);
          reject(new Error('MCP Server process not started'));
        }
      }, 2000); // Wait 2 seconds for process to start
    });
  }

  /**
   * Check if server is running
   */
  isServerRunning() {
    return this.isRunning && this.process && !this.process.killed;
  }

  /**
   * Get server status
   */
  getStatus() {
    return {
      isRunning: this.isRunning,
      isServerRunning: this.isServerRunning(),
      pendingCalls: this.pendingCalls.size,
      messageId: this.messageId
    };
  }
}

module.exports = MCPServer;
