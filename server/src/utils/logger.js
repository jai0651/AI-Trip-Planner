const fs = require('fs');
const path = require('path');

class Logger {
  constructor() {
    this.logDir = path.join(__dirname, '../../logs');
    this.ensureLogDirectory();
    this.logFile = path.join(this.logDir, `app-${this.getDateString()}.log`);
  }

  ensureLogDirectory() {
    if (!fs.existsSync(this.logDir)) {
      fs.mkdirSync(this.logDir, { recursive: true });
    }
  }

  getDateString() {
    const now = new Date();
    return now.toISOString().split('T')[0]; // YYYY-MM-DD format
  }

//   getTimestamp() {
//     return new Date().toISOString();
//   }

  formatMessage(level, message, context = {}) {
    // const timestamp = this.getTimestamp();
    const contextStr = Object.keys(context).length > 0 ? ` | ${JSON.stringify(context)}` : '';
    return `[${level.toUpperCase()}] ${message}${contextStr}`;
  }

  writeToFile(message) {
    try {
      fs.appendFileSync(this.logFile, message + '\n');
    } catch (error) {
      // Fallback to console if file writing fails
      console.error('Failed to write to log file:', error.message);
      console.log(message);
    }
  }

  log(level, message, context = {}) {
    const formattedMessage = this.formatMessage(level, message, context);
    this.writeToFile(formattedMessage);
  }

  info(message, context = {}) {
    this.log('info', message, context);
  }

  warn(message, context = {}) {
    this.log('warn', message, context);
  }

  error(message, context = {}) {
    this.log('error', message, context);
  }

  debug(message, context = {}) {
    this.log('debug', message, context);
  }

  // Special method for tool execution logs
  toolExecution(tool, action, context = {}) {
    this.log('info', `[MCP] ${action}: ${tool}`, context);
  }

  // Special method for LLM Decision Engine logs
  llmDecision(message, context = {}) {
    this.log('info', `[LLM Decision Engine] ${message}`, context);
  }

  // Special method for AI Service logs
  aiService(message, context = {}) {
    this.log('info', `[AI Service] ${message}`, context);
  }

  // Special method for Chat Service logs
  chatService(message, context = {}) {
    this.log('info', `[ChatService] ${message}`, context);
  }

  // Special method for API logs
  apiService(service, message, context = {}) {
    this.log('info', `[${service}] ${message}`, context);
  }

  // Special method for MCP Server logs
  mcpServer(message, context = {}) {
    this.log('info', `[MCP Server] ${message}`, context);
  }

  // Special method for Conversation Manager logs
  conversationManager(message, context = {}) {
    this.log('info', `[Conversation Manager] ${message}`, context);
  }

  // Method to get recent logs (for debugging)
  getRecentLogs(lines = 50) {
    try {
      if (!fs.existsSync(this.logFile)) {
        return 'No log file found';
      }
      
      const content = fs.readFileSync(this.logFile, 'utf8');
      const logLines = content.split('\n').filter(line => line.trim());
      return logLines.slice(-lines).join('\n');
    } catch (error) {
      return `Error reading logs: ${error.message}`;
    }
  }

  // Method to clear old logs (keep only last 7 days)
  cleanupOldLogs() {
    try {
      const files = fs.readdirSync(this.logDir);
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      
      files.forEach(file => {
        if (file.startsWith('app-') && file.endsWith('.log')) {
          const filePath = path.join(this.logDir, file);
          const stats = fs.statSync(filePath);
          
          if (stats.mtime < sevenDaysAgo) {
            fs.unlinkSync(filePath);
            this.info(`Cleaned up old log file: ${file}`);
          }
        }
      });
    } catch (error) {
      this.error(`Error cleaning up logs: ${error.message}`);
    }
  }
}

// Create singleton instance
const logger = new Logger();

// Clean up old logs on startup
logger.cleanupOldLogs();

module.exports = logger;
