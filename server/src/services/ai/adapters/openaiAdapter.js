const OpenAI = require('openai');

class OpenAIAdapter {
  constructor(config = {}) {
    this.openai = new OpenAI({
      apiKey: config.apiKey || process.env.OPENAI_API_KEY
    });
    
    this.config = {
      model: config.model || 'gpt-4',
      temperature: config.temperature || 0.7,
      maxTokens: config.maxTokens || 2000,
      timeout: config.timeout || 30000,
      ...config
    };

    this.isAvailableFlag = !!this.openai.apiKey;
  }

  async generate(prompt, options = {}) {
    if (!this.isAvailable()) {
      throw new Error('OpenAI adapter not available - missing API key');
    }

    try {
      const startTime = Date.now();
      
      const response = await this.openai.chat.completions.create({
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
        timeout: this.config.timeout
      });

      const responseTime = Date.now() - startTime;
      console.log(`[OpenAI] Response generated in ${responseTime}ms`);

      return {
        content: response.choices[0].message.content,
        usage: response.usage,
        responseTime,
        backend: 'openai',
        model: options.model || this.config.model
      };

    } catch (error) {
      console.error('[OpenAI] Error generating response:', error);
      throw new Error(`OpenAI generation failed: ${error.message}`);
    }
  }

  /**
   * Generate conversation response with message array
   */
  async generateConversation(messages, options = {}) {
    if (!this.isAvailable()) {
      throw new Error('OpenAI adapter not available - missing API key');
    }

    try {
      const startTime = Date.now();
      
      const response = await this.openai.chat.completions.create({
        model: options.model || this.config.model,
        messages: messages,
        temperature: options.temperature || this.config.temperature,
        max_tokens: options.maxTokens || this.config.maxTokens,
        timeout: this.config.timeout
      });

      const responseTime = Date.now() - startTime;
      console.log(`[OpenAI] Conversation response generated in ${responseTime}ms`);

      return {
        content: response.choices[0].message.content,
        usage: response.usage,
        responseTime,
        backend: 'openai',
        model: options.model || this.config.model
      };

    } catch (error) {
      console.error('[OpenAI] Error generating conversation response:', error);
      throw new Error(`OpenAI conversation generation failed: ${error.message}`);
    }
  }

  getSystemPrompt(type = 'general') {
    const prompts = {
      itinerary: `You are an expert AI travel planner. Generate detailed, personalized itineraries in valid JSON format. Always include specific times, costs, and local insights. Be creative but practical.`,
      
      personalization: `You are a travel personalization AI. Modify itineraries to better match user preferences while maintaining feasibility. Provide detailed reasoning for changes.`,
      
      replanning: `You are a travel replanning AI. Adapt existing itineraries based on real-time events while minimizing disruption to the user's experience.`,
      
      summary: `You are a travel summary AI. Create engaging, personalized trip summaries that highlight key experiences and build excitement.`,
      
      general: `You are a helpful AI assistant specialized in travel planning. Provide accurate, detailed, and personalized responses.`
    };

    return prompts[type] || prompts.general;
  }

  isAvailable() {
    return this.isAvailableFlag && !!this.openai.apiKey;
  }

  async testConnection() {
    try {
      const response = await this.openai.models.list();
      return {
        available: true,
        models: response.data.map(m => m.id).slice(0, 5) // First 5 models
      };
    } catch (error) {
      return {
        available: false,
        error: error.message
      };
    }
  }

  getCostEstimate(tokens) {
    // Rough cost estimates for OpenAI models (as of 2024)
    const costs = {
      'gpt-4': 0.03 / 1000, // $0.03 per 1K tokens
      'gpt-4-turbo': 0.01 / 1000,
      'gpt-3.5-turbo': 0.002 / 1000
    };

    const model = this.config.model;
    const costPerToken = costs[model] || costs['gpt-4'];
    
    return {
      tokens,
      costPerToken,
      totalCost: tokens * costPerToken,
      currency: 'USD'
    };
  }
}

module.exports = OpenAIAdapter;
