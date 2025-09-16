const axios = require('axios');

class HuggingFaceAdapter {
  constructor(config = {}) {
    this.config = {
      apiKey: config.apiKey || process.env.HUGGINGFACE_API_KEY,
      model: config.model || 'microsoft/DialoGPT-medium',
      endpoint: config.endpoint || `https://api-inference.huggingface.co/models/${config.model || 'microsoft/DialoGPT-medium'}`,
      temperature: config.temperature || 0.7,
      maxTokens: config.maxTokens || 2000,
      timeout: config.timeout || 30000,
      ...config
    };

    this.isAvailableFlag = !!this.config.apiKey;
    this.client = axios.create({
      baseURL: this.config.endpoint,
      headers: {
        'Authorization': `Bearer ${this.config.apiKey}`,
        'Content-Type': 'application/json'
      },
      timeout: this.config.timeout
    });
  }

  async generate(prompt, options = {}) {
    if (!this.isAvailable()) {
      throw new Error('Hugging Face adapter not available - missing API key');
    }

    try {
      const startTime = Date.now();
      
      // Prepare the input for Hugging Face API
      const input = this.prepareInput(prompt, options);
      
      const response = await this.client.post('', {
        inputs: input,
        parameters: {
          temperature: options.temperature || this.config.temperature,
          max_length: options.maxTokens || this.config.maxTokens,
          do_sample: true,
          return_full_text: false,
          ...options.parameters
        }
      });

      const responseTime = Date.now() - startTime;
      console.log(`[Hugging Face] Response generated in ${responseTime}ms`);

      // Extract the generated text
      let generatedText = '';
      if (Array.isArray(response.data)) {
        generatedText = response.data[0]?.generated_text || response.data[0]?.text || '';
      } else if (response.data.generated_text) {
        generatedText = response.data.generated_text;
      } else if (response.data.text) {
        generatedText = response.data.text;
      }

      // Clean up the response
      const cleanedResponse = this.cleanResponse(generatedText, prompt);

      return {
        content: cleanedResponse,
        usage: {
          prompt_tokens: this.estimateTokens(prompt),
          completion_tokens: this.estimateTokens(cleanedResponse),
          total_tokens: this.estimateTokens(prompt + cleanedResponse)
        },
        responseTime,
        backend: 'huggingface',
        model: this.config.model
      };

    } catch (error) {
      console.error('[Hugging Face] Error generating response:', error);
      
      if (error.response?.status === 503) {
        throw new Error('Hugging Face model is loading, please try again in a few minutes');
      } else if (error.response?.status === 429) {
        throw new Error('Hugging Face rate limit exceeded, please try again later');
      } else {
        throw new Error(`Hugging Face generation failed: ${error.message}`);
      }
    }
  }

  prepareInput(prompt, options = {}) {
    const systemPrompt = this.getSystemPrompt(options.type);
    return `${systemPrompt}\n\nUser: ${prompt}\n\nAssistant:`;
  }

  cleanResponse(response, originalPrompt) {
    // Remove the original prompt if it's included in the response
    let cleaned = response;
    
    if (cleaned.includes(originalPrompt)) {
      cleaned = cleaned.replace(originalPrompt, '').trim();
    }
    
    // Remove system prompts and clean up
    cleaned = cleaned
      .replace(/^.*?Assistant:\s*/, '') // Remove everything before "Assistant:"
      .replace(/\n\nUser:.*$/, '') // Remove any trailing user input
      .replace(/^Assistant:\s*/, '') // Remove "Assistant:" prefix
      .trim();

    return cleaned;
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

  estimateTokens(text) {
    // Rough estimation: 1 token ≈ 4 characters for English text
    return Math.ceil(text.length / 4);
  }

  isAvailable() {
    return this.isAvailableFlag;
  }

  async testConnection() {
    try {
      const testPrompt = "Hello, are you working?";
      const response = await this.generate(testPrompt, { 
        temperature: 0.1,
        maxTokens: 50 
      });
      
      return {
        available: true,
        response: response.content.substring(0, 100) + '...',
        model: this.config.model
      };
    } catch (error) {
      return {
        available: false,
        error: error.message
      };
    }
  }

  async getModelInfo() {
    try {
      const response = await this.client.get('/');
      return {
        model: this.config.model,
        status: response.data?.status || 'unknown',
        info: response.data
      };
    } catch (error) {
      return {
        model: this.config.model,
        status: 'error',
        error: error.message
      };
    }
  }

  getCostEstimate(tokens) {
    // Hugging Face Inference API pricing (as of 2024)
    // Free tier: 1000 requests/month
    // Paid: $0.06 per 1K tokens for most models
    
    const costPerToken = 0.06 / 1000; // $0.06 per 1K tokens
    
    return {
      tokens,
      costPerToken,
      totalCost: tokens * costPerToken,
      currency: 'USD',
      note: 'Hugging Face Inference API pricing'
    };
  }

  async waitForModel() {
    // Check if model is loading and wait for it to be ready
    let attempts = 0;
    const maxAttempts = 10;
    
    while (attempts < maxAttempts) {
      try {
        const modelInfo = await this.getModelInfo();
        if (modelInfo.status === 'ready' || modelInfo.status === 'loaded') {
          return true;
        }
        
        console.log(`[Hugging Face] Model loading... (attempt ${attempts + 1}/${maxAttempts})`);
        await new Promise(resolve => setTimeout(resolve, 5000)); // Wait 5 seconds
        attempts++;
      } catch (error) {
        console.warn(`[Hugging Face] Model check failed: ${error.message}`);
        await new Promise(resolve => setTimeout(resolve, 5000));
        attempts++;
      }
    }
    
    throw new Error('Model failed to load within timeout period');
  }
}

module.exports = HuggingFaceAdapter;
