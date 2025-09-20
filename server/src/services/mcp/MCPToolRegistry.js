const LocationTools = require('./tools/LocationTools');
const PlacesTools = require('./tools/PlacesTools');
const WeatherTools = require('./tools/WeatherTools');
const TransportationTools = require('./tools/TransportationTools');
const BookingTools = require('./tools/BookingTools');
const CostTools = require('./tools/CostTools');
const PersonalizationTools = require('./tools/PersonalizationTools');
const logger = require('../../utils/logger');

class MCPToolRegistry {
  constructor() {
    this.tools = new Map();
    this.initializeTools();
  }

  initializeTools() {
    // Register all available tools
    const toolClasses = [
      LocationTools,
      PlacesTools,
      WeatherTools,
      TransportationTools,
      BookingTools,
      CostTools,
      PersonalizationTools
    ];

    toolClasses.forEach(ToolClass => {
      const toolInstance = new ToolClass();
      const toolMethods = toolInstance.getAvailableMethods();
      
      toolMethods.forEach(method => {
        const toolName = `${toolInstance.constructor.name.toLowerCase()}_${method}`;
        this.tools.set(toolName, {
          instance: toolInstance,
          method: method,
          description: toolInstance.getMethodDescription(method),
          parameters: toolInstance.getMethodParameters(method)
        });
      });
    });
  }

  getAvailableTools() {
    const tools = [];
    for (const [name, tool] of this.tools) {
      tools.push({
        name,
        description: tool.description,
        parameters: tool.parameters
      });
    }
    return tools;
  }

  async callTool(toolName, parameters) {
    const tool = this.tools.get(toolName);
    if (!tool) {
      throw new Error(`Tool '${toolName}' not found`);
    }

    try {
      logger.toolExecution(toolName, 'Calling tool', { parameters });
      const result = await tool.instance[tool.method](parameters);
      logger.toolExecution(toolName, 'Tool completed successfully');
      return result;
    } catch (error) {
      logger.error(`Tool ${toolName} failed:`, { error: error.message, toolName });
      throw error;
    }
  }

  getToolDescription(toolName) {
    const tool = this.tools.get(toolName);
    return tool ? tool.description : null;
  }

  getToolParameters(toolName) {
    const tool = this.tools.get(toolName);
    return tool ? tool.parameters : null;
  }

  // Get tools by category
  getToolsByCategory(category) {
    const tools = [];
    for (const [name, tool] of this.tools) {
      if (name.toLowerCase().includes(category.toLowerCase())) {
        tools.push({
          name,
          description: tool.description,
          parameters: tool.parameters
        });
      }
    }
    return tools;
  }
}

module.exports = MCPToolRegistry;
