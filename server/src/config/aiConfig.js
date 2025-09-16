class AIConfig {
  constructor() {
    this.config = {
      defaultBackend: process.env.AI_BACKEND || 'openai',
      fallbackBackend: process.env.AI_FALLBACK_BACKEND || 'huggingface',
      enableCache: process.env.AI_ENABLE_CACHE !== 'false',
      enableValidation: process.env.AI_ENABLE_VALIDATION !== 'false',
      
      backends: {
        openai: {
          enabled: !!process.env.OPENAI_API_KEY,
          priority: 1,
          config: {
            apiKey: process.env.OPENAI_API_KEY,
            model: process.env.OPENAI_MODEL || 'gpt-4',
            temperature: parseFloat(process.env.OPENAI_TEMPERATURE) || 0.7,
            maxTokens: parseInt(process.env.OPENAI_MAX_TOKENS) || 2000
          }
        },
        local: {
          enabled: !!process.env.LOCAL_LLM_PATH,
          priority: 2,
          config: {
            modelPath: process.env.LOCAL_LLM_PATH,
            gpuLayers: parseInt(process.env.LOCAL_LLM_GPU_LAYERS) || 20,
            contextSize: parseInt(process.env.LOCAL_LLM_CONTEXT_SIZE) || 4096,
            temperature: parseFloat(process.env.LOCAL_LLM_TEMPERATURE) || 0.7
          }
        },
        huggingface: {
          enabled: !!process.env.HUGGINGFACE_API_KEY,
          priority: 3,
          config: {
            apiKey: process.env.HUGGINGFACE_API_KEY,
            model: process.env.HUGGINGFACE_MODEL || 'microsoft/DialoGPT-medium',
            endpoint: process.env.HUGGINGFACE_ENDPOINT || 
              `https://api-inference.huggingface.co/models/${process.env.HUGGINGFACE_MODEL || 'microsoft/DialoGPT-medium'}`
          }
        }
      },
      
      cache: {
        ttl: parseInt(process.env.AI_CACHE_TTL) || 300000, // 5 minutes
        maxSize: parseInt(process.env.AI_CACHE_MAX_SIZE) || 1000,
        cleanupInterval: parseInt(process.env.AI_CACHE_CLEANUP_INTERVAL) || 60000 // 1 minute
      }
    };
  }

  getConfig() {
    return this.config;
  }

  getAvailableBackends() {
    return Object.entries(this.config.backends)
      .filter(([name, backend]) => backend.enabled)
      .sort((a, b) => a[1].priority - b[1].priority)
      .map(([name, backend]) => ({
        name,
        priority: backend.priority,
        config: backend.config
      }));
  }

  getBackendConfig(backendName) {
    const backend = this.config.backends[backendName];
    if (!backend || !backend.enabled) {
      throw new Error(`Backend ${backendName} is not available`);
    }
    return backend.config;
  }

  isBackendAvailable(backendName) {
    const backend = this.config.backends[backendName];
    return backend && backend.enabled;
  }

  getDefaultBackend() {
    const available = this.getAvailableBackends();
    if (available.length === 0) {
      throw new Error('No AI backends are available');
    }
    
    // Try to use the configured default backend
    const defaultBackend = available.find(b => b.name === this.config.defaultBackend);
    if (defaultBackend) {
      return defaultBackend.name;
    }
    
    // Fall back to the highest priority available backend
    return available[0].name;
  }

  getFallbackBackend() {
    const available = this.getAvailableBackends();
    if (available.length <= 1) {
      return null; // No fallback available
    }
    
    // Try to use the configured fallback backend
    const fallbackBackend = available.find(b => b.name === this.config.fallbackBackend);
    if (fallbackBackend) {
      return fallbackBackend.name;
    }
    
    // Fall back to the second highest priority backend
    return available[1]?.name || null;
  }

  validateConfig() {
    const errors = [];
    const warnings = [];

    // Check if any backends are available
    const availableBackends = this.getAvailableBackends();
    if (availableBackends.length === 0) {
      errors.push('No AI backends are configured or available');
    }

    // Check OpenAI configuration
    if (this.config.backends.openai.enabled) {
      if (!process.env.OPENAI_API_KEY) {
        errors.push('OpenAI is enabled but OPENAI_API_KEY is not set');
      }
    }

    // Check Local LLM configuration
    if (this.config.backends.local.enabled) {
      if (!process.env.LOCAL_LLM_PATH) {
        errors.push('Local LLM is enabled but LOCAL_LLM_PATH is not set');
      }
    }

    // Check Hugging Face configuration
    if (this.config.backends.huggingface.enabled) {
      if (!process.env.HUGGINGFACE_API_KEY) {
        errors.push('Hugging Face is enabled but HUGGINGFACE_API_KEY is not set');
      }
    }

    // Check cache configuration
    if (this.config.enableCache) {
      if (this.config.cache.maxSize <= 0) {
        warnings.push('AI cache max size is set to 0 or negative');
      }
      if (this.config.cache.ttl <= 0) {
        warnings.push('AI cache TTL is set to 0 or negative');
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
      availableBackends: availableBackends.length
    };
  }

  getHealthStatus() {
    const validation = this.validateConfig();
    const availableBackends = this.getAvailableBackends();
    
    return {
      status: validation.isValid ? 'healthy' : 'unhealthy',
      availableBackends: availableBackends.length,
      configuredBackends: Object.keys(this.config.backends).length,
      defaultBackend: this.config.defaultBackend,
      fallbackBackend: this.config.fallbackBackend,
      cacheEnabled: this.config.enableCache,
      validationEnabled: this.config.enableValidation,
      errors: validation.errors,
      warnings: validation.warnings,
      timestamp: new Date().toISOString()
    };
  }

  // Runtime backend switching
  switchBackend(backendName) {
    if (!this.isBackendAvailable(backendName)) {
      throw new Error(`Backend ${backendName} is not available`);
    }
    
    this.config.defaultBackend = backendName;
    console.log(`[AI Config] Switched default backend to ${backendName}`);
  }

  // Get cost estimates for different backends
  getCostEstimates(tokens) {
    const estimates = {};
    
    if (this.isBackendAvailable('openai')) {
      estimates.openai = this.getOpenAICostEstimate(tokens);
    }
    
    if (this.isBackendAvailable('huggingface')) {
      estimates.huggingface = this.getHuggingFaceCostEstimate(tokens);
    }
    
    if (this.isBackendAvailable('local')) {
      estimates.local = this.getLocalLLMCostEstimate(tokens);
    }
    
    return estimates;
  }

  getOpenAICostEstimate(tokens) {
    const costs = {
      'gpt-4': 0.03 / 1000,
      'gpt-4-turbo': 0.01 / 1000,
      'gpt-3.5-turbo': 0.002 / 1000
    };
    
    const model = this.config.backends.openai.config.model;
    const costPerToken = costs[model] || costs['gpt-4'];
    
    return {
      backend: 'openai',
      model,
      tokens,
      costPerToken,
      totalCost: tokens * costPerToken,
      currency: 'USD'
    };
  }

  getHuggingFaceCostEstimate(tokens) {
    const costPerToken = 0.06 / 1000; // $0.06 per 1K tokens
    
    return {
      backend: 'huggingface',
      model: this.config.backends.huggingface.config.model,
      tokens,
      costPerToken,
      totalCost: tokens * costPerToken,
      currency: 'USD'
    };
  }

  getLocalLLMCostEstimate(tokens) {
    return {
      backend: 'local',
      model: this.config.backends.local.config.modelPath,
      tokens,
      costPerToken: 0,
      totalCost: 0,
      currency: 'USD',
      note: 'Local processing - no API costs'
    };
  }
}

module.exports = new AIConfig();
