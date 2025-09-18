class BaseTool {
  constructor() {
    this.name = this.constructor.name;
    this.methods = this.getAvailableMethods();
  }

  // Override in subclasses
  getAvailableMethods() {
    return [];
  }

  getMethodDescription(method) {
    return `Description for ${method}`;
  }

  getMethodParameters(method) {
    return {};
  }

  // Helper method to validate parameters
  validateParameters(parameters, requiredParams) {
    const missing = requiredParams.filter(param => !(param in parameters));
    if (missing.length > 0) {
      throw new Error(`Missing required parameters: ${missing.join(', ')}`);
    }
  }

  // Helper method to format responses
  formatResponse(data, success = true, message = null) {
    return {
      success,
      data,
      message,
      timestamp: new Date().toISOString(),
      tool: this.name
    };
  }

  // Helper method to handle errors
  handleError(error, context = '') {
    console.error(`[${this.name}] Error${context ? ` in ${context}` : ''}:`, error.message);
    return this.formatResponse(null, false, error.message);
  }
}

module.exports = BaseTool;
