const axios = require('axios');

class OpenRouterAdapter {
  constructor(config = {}) {
    this.config = {
      apiKey: config.apiKey || process.env.OPENROUTER_API_KEY,
      baseUrl: 'https://openrouter.ai/api/v1',
      model: config.model || 'openai/gpt-4o',
      temperature: config.temperature || 0.7,
      maxTokens: config.maxTokens || 2000,
      timeout: config.timeout || 30000,
      siteUrl: config.siteUrl || process.env.OPENROUTER_SITE_URL,
      siteName: config.siteName || process.env.OPENROUTER_SITE_NAME || 'AI Trip Planner',
      ...config
    };

    this.client = axios.create({
      baseURL: this.config.baseUrl,
      headers: {
        'Authorization': `Bearer ${this.config.apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': this.config.siteUrl || 'http://localhost:3000',
        'X-Title': this.config.siteName
      },
      timeout: this.config.timeout
    });

    this.isAvailableFlag = !!this.config.apiKey;
  }

  async generate(prompt, options = {}) {
    if (!this.isAvailable()) {
      throw new Error('OpenRouter adapter not available - missing API key');
    }

    try {
      const startTime = Date.now();
      
      const requestData = {
        model: options.model || this.config.model,
        messages: [
          {
            role: 'system',
            content: this.getSystemPrompt(options.type)
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: options.temperature || this.config.temperature,
        max_tokens: options.maxTokens || this.config.maxTokens,
        ...options.extraParams
      };

      const response = await this.client.post('/chat/completions', requestData);
      
      const responseTime = Date.now() - startTime;
      console.log(`[OpenRouter] Response generated in ${responseTime}ms`);

      return {
        content: response.data.choices[0].message.content,
        usage: response.data.usage,
        responseTime,
        backend: 'openrouter',
        model: options.model || this.config.model,
        provider: this.extractProvider(options.model || this.config.model)
      };

    } catch (error) {
      console.error('[OpenRouter] Error generating response:', error);
      
      if (error.response?.status === 429) {
        throw new Error('OpenRouter rate limit exceeded, please try again later');
      } else if (error.response?.status === 401) {
        throw new Error('OpenRouter API key invalid or expired');
      } else if (error.response?.status === 402) {
        throw new Error('OpenRouter insufficient credits');
      } else {
        throw new Error(`OpenRouter generation failed: ${error.message}`);
      }
    }
  }

  extractProvider(modelName) {
    // Extract provider from model name (e.g., "openai/gpt-4o" -> "openai")
    const parts = modelName.split('/');
    return parts.length > 1 ? parts[0] : 'unknown';
  }

  getSystemPrompt(type = 'general') {
    const prompts = {
      planning: `You are an expert AI travel planner. Generate detailed, personalized itineraries in valid JSON format. Always include specific times, costs, and local insights. Be creative but practical.`,
      
      personalization: `You are a travel personalization AI. Modify itineraries to better match user preferences while maintaining feasibility. Provide detailed reasoning for changes.`,
      
      replanning: `You are a travel replanning AI. Adapt existing itineraries based on real-time events while minimizing disruption to the user's experience.`,
      
      summary: `You are a travel summary AI. Create engaging, personalized trip summaries that highlight key experiences and build excitement.`,
      
      general: `You are a helpful AI assistant specialized in travel planning. Provide accurate, detailed, and personalized responses.`
    };

    return prompts[type] || prompts.general;
  }

  async getAvailableModels() {
    try {
      const response = await this.client.get('/models');
      return response.data.data || [];
    } catch (error) {
      console.error('[OpenRouter] Error fetching models:', error);
      return [];
    }
  }

  async getModelInfo(modelName) {
    try {
      const models = await this.getAvailableModels();
      return models.find(model => model.id === modelName) || null;
    } catch (error) {
      console.error('[OpenRouter] Error fetching model info:', error);
      return null;
    }
  }

  async getCredits() {
    try {
      const response = await this.client.get('/credits');
      return response.data;
    } catch (error) {
      console.error('[OpenRouter] Error fetching credits:', error);
      return null;
    }
  }

  isAvailable() {
    return this.isAvailableFlag && !!this.config.apiKey;
  }

//   async testConnection() {
//     try {
//       const testPrompt = "Hello, are you working?";
//       const response = await this.generate(testPrompt, { 
//         temperature: 0.1,
//         maxTokens: 50 
//       });
      
//       return {
//         available: true,
//         response: response.content.substring(0, 100) + '...',
//         model: this.config.model,
//         provider: this.extractProvider(this.config.model)
//       };
//     } catch (error) {
//       return {
//         available: false,
//         error: error.message
//       };
//     }
//   }

  getCostEstimate(tokens, modelName = null) {
    const model = modelName || this.config.model;
    
    // OpenRouter pricing varies by model and provider
    // These are approximate costs as of 2024
    const costEstimates = {
      'openai/gpt-4o': 0.005 / 1000, // $0.005 per 1K tokens
      'openai/gpt-4o-mini': 0.00015 / 1000, // $0.00015 per 1K tokens
      'openai/gpt-4-turbo': 0.01 / 1000, // $0.01 per 1K tokens
      'openai/gpt-3.5-turbo': 0.0005 / 1000, // $0.0005 per 1K tokens
      'anthropic/claude-3.5-sonnet': 0.003 / 1000, // $0.003 per 1K tokens
      'anthropic/claude-3-haiku': 0.00025 / 1000, // $0.00025 per 1K tokens
      'google/gemini-pro': 0.0005 / 1000, // $0.0005 per 1K tokens
      'meta-llama/llama-3.1-8b-instruct': 0.0002 / 1000, // $0.0002 per 1K tokens
      'meta-llama/llama-3.1-70b-instruct': 0.0009 / 1000, // $0.0009 per 1K tokens
    };

    const costPerToken = costEstimates[model] || 0.001 / 1000; // Default fallback
    
    return {
      backend: 'openrouter',
      model,
      provider: this.extractProvider(model),
      tokens,
      costPerToken,
      totalCost: tokens * costPerToken,
      currency: 'USD',
      note: 'OpenRouter unified pricing'
    };
  }

  // Get recommended models for different use cases
  getRecommendedModels(useCase = 'general') {
    const recommendations = {
      general: [
        'openai/gpt-4o-mini',
        'anthropic/claude-3-haiku',
        'google/gemini-pro'
      ],
      high_quality: [
        'openai/gpt-4o',
        'anthropic/claude-3.5-sonnet',
        'openai/gpt-4-turbo'
      ],
      cost_effective: [
        'openai/gpt-3.5-turbo',
        'meta-llama/llama-3.1-8b-instruct',
        'google/gemini-pro'
      ],
      fast: [
        'openai/gpt-4o-mini',
        'anthropic/claude-3-haiku',
        'meta-llama/llama-3.1-8b-instruct'
      ],
      creative: [
        'openai/gpt-4o',
        'anthropic/claude-3.5-sonnet',
        'openai/gpt-4-turbo'
      ]
    };

    return recommendations[useCase] || recommendations.general;
  }

  // Switch model at runtime
  switchModel(modelName) {
    if (!modelName) {
      throw new Error('Model name is required');
    }
    
    this.config.model = modelName;
    console.log(`[OpenRouter] Switched to model: ${modelName}`);
  }

  // Get model capabilities
  async getModelCapabilities(modelName = null) {
    const model = modelName || this.config.model;
    const modelInfo = await this.getModelInfo(model);
    
    if (!modelInfo) {
      return null;
    }

    return {
      model: model,
      provider: this.extractProvider(model),
      context_length: modelInfo.context_length,
      pricing: modelInfo.pricing,
      capabilities: {
        supports_streaming: true,
        supports_function_calling: modelInfo.capabilities?.function_calling || false,
        supports_vision: modelInfo.capabilities?.vision || false,
        supports_json_mode: modelInfo.capabilities?.json_mode || false
      }
    };
  }
}

module.exports = OpenRouterAdapter;
