const { v4: uuidv4 } = require('uuid');
const OpenAIAdapter = require('./adapters/openaiAdapter');
const OpenRouterAdapter = require('./adapters/openRouterAdapter');
const LocalLLMAdapter = require('./adapters/localLLMAdapter');
const HuggingFaceAdapter = require('./adapters/huggingFaceAdapter');
const PromptEngine = require('./prompts/promptEngine');
const AICache = require('./cache/aiCache');
const AIValidator = require('./validation/aiValidator');

class AIService {
  constructor(config = {}) {
    this.config = {
      defaultBackend: config.defaultBackend || process.env.AI_BACKEND || 'openai',
      fallbackBackend: config.fallbackBackend || process.env.AI_FALLBACK_BACKEND || 'huggingface',
      enableCache: config.enableCache !== false,
      enableValidation: config.enableValidation !== false,
      ...config
    };

    this.adapters = this.initializeAdapters();
    this.promptEngine = new PromptEngine();
    this.cache = this.config.enableCache ? new AICache() : null;
    this.validator = this.config.enableValidation ? new AIValidator() : null;
    
    this.performanceMetrics = {
      totalRequests: 0,
      successfulRequests: 0,
      failedRequests: 0,
      averageResponseTime: 0,
      backendUsage: {}
    };
  }

  initializeAdapters() {
    const adapters = {};

    // OpenAI Adapter
    if (process.env.OPENAI_API_KEY) {
      adapters.openai = new OpenAIAdapter({
        apiKey: process.env.OPENAI_API_KEY,
        model: process.env.OPENAI_MODEL || 'gpt-4',
        temperature: parseFloat(process.env.OPENAI_TEMPERATURE) || 0.7
      });
    }

    // OpenRouter Adapter
    if (process.env.OPENROUTER_API_KEY) {
      adapters.openrouter = new OpenRouterAdapter({
        apiKey: process.env.OPENROUTER_API_KEY,
        model: process.env.OPENROUTER_MODEL || 'openai/gpt-4o-mini',
        temperature: parseFloat(process.env.OPENROUTER_TEMPERATURE) || 0.7,
        siteUrl: process.env.OPENROUTER_SITE_URL || 'http://localhost:3000',
        siteName: process.env.OPENROUTER_SITE_NAME || 'AI Trip Planner'
      });
    }

    // Local LLM Adapter
    if (process.env.LOCAL_LLM_PATH) {
      adapters.local = new LocalLLMAdapter({
        modelPath: process.env.LOCAL_LLM_PATH,
        gpuLayers: parseInt(process.env.LOCAL_LLM_GPU_LAYERS) || 20,
        contextSize: parseInt(process.env.LOCAL_LLM_CONTEXT_SIZE) || 4096
      });
    }

    // Hugging Face Adapter
    if (process.env.HUGGINGFACE_API_KEY) {
      adapters.huggingface = new HuggingFaceAdapter({
        apiKey: process.env.HUGGINGFACE_API_KEY,
        model: process.env.HUGGINGFACE_MODEL || 'microsoft/DialoGPT-medium',
        endpoint: process.env.HUGGINGFACE_ENDPOINT
      });
    }

    return adapters;
  }

//   async generateItinerary(userProfile, context = {}) {
//     const startTime = Date.now();
//     const requestId = uuidv4();

//     try {
//       console.log(`[AI Service] Generating itinerary for ${userProfile.user.name} (${requestId})`);

//       // Check cache first
//       if (this.cache) {
//         const cachedResponse = await this.cache.get('itinerary', userProfile);
//         if (cachedResponse) {
//           console.log(`[AI Service] Cache hit for itinerary generation`);
//           return cachedResponse;
//         }
//       }

//       // Build prompt
//       const prompt = this.promptEngine.buildItineraryPrompt(userProfile, context);
      
//       // Generate response using available backends
//       const response = await this.generateWithFallback(prompt, {
//         type: 'itinerary',
//         userProfile,
//         context
//       });

//       // Validate response
//       if (this.validator) {
//         const validationResult = await this.validator.validateItinerary(response);
//         if (!validationResult.isValid) {
//           console.warn(`[AI Service] Validation failed: ${validationResult.errors.join(', ')}`);
//           // Use fallback or retry with different backend
//           return await this.handleValidationFailure(prompt, validationResult, userProfile, context);
//         }
//       }

//       // Cache successful response
//       if (this.cache) {
//         await this.cache.set('itinerary', userProfile, response);
//       }

//       // Update metrics
//       this.updateMetrics('itinerary', Date.now() - startTime, true);

//       console.log(`[AI Service] Itinerary generated successfully in ${Date.now() - startTime}ms`);
//       return response;

//     } catch (error) {
//       console.error(`[AI Service] Error generating itinerary:`, error);
//       this.updateMetrics('itinerary', Date.now() - startTime, false);
      
//       // Return fallback response
//       return this.generateFallbackItinerary(userProfile, context);
//     }
//   }

//   async personalizeItinerary(itinerary, userProfile, preferences = {}) {
//     const startTime = Date.now();

//     try {
//       const prompt = this.promptEngine.buildPersonalizationPrompt(itinerary, userProfile, preferences);
      
//       const response = await this.generateWithFallback(prompt, {
//         type: 'personalization',
//         userProfile,
//         context: { itinerary, preferences }
//       });

//       this.updateMetrics('personalization', Date.now() - startTime, true);
//       return response;

//     } catch (error) {
//       console.error(`[AI Service] Error personalizing itinerary:`, error);
//       this.updateMetrics('personalization', Date.now() - startTime, false);
//       return itinerary; // Return original if personalization fails
//     }
//   }

//   async replanItinerary(itinerary, event, userProfile) {
//     const startTime = Date.now();

//     try {
//       const prompt = this.promptEngine.buildReplanningPrompt(itinerary, event, userProfile);
      
//       const response = await this.generateWithFallback(prompt, {
//         type: 'replanning',
//         userProfile,
//         context: { itinerary, event }
//       });

//       this.updateMetrics('replanning', Date.now() - startTime, true);
//       return response;

//     } catch (error) {
//       console.error(`[AI Service] Error replanning itinerary:`, error);
//       this.updateMetrics('replanning', Date.now() - startTime, false);
//       return this.generateFallbackReplan(itinerary, event);
//     }
//   }

//   async generateSummary(itinerary, userProfile) {
//     const startTime = Date.now();

//     try {
//       const prompt = this.promptEngine.buildSummaryPrompt(itinerary, userProfile);
      
//       const response = await this.generateWithFallback(prompt, {
//         type: 'summary',
//         userProfile,
//         context: { itinerary }
//       });

//       this.updateMetrics('summary', Date.now() - startTime, true);
//       return response;

//     } catch (error) {
//       console.error(`[AI Service] Error generating summary:`, error);
//       this.updateMetrics('summary', Date.now() - startTime, false);
//       return this.generateFallbackSummary(itinerary, userProfile);
//     }
//   }

  async generatePlanWithAIBackendFallback(prompt, options = {}) {
    const backends = this.getAvailableBackends();
    const errors = [];

    for (const backendName of backends) {
      try {
        console.log(`[AI Service] Trying backend: ${backendName}`);
        const adapter = this.adapters[backendName];
        
        if (!adapter) {
          throw new Error(`Backend ${backendName} not available`);
        }

        const response = await adapter.generate(prompt, options);
        
        // Track backend usage
        this.performanceMetrics.backendUsage[backendName] = 
          (this.performanceMetrics.backendUsage[backendName] || 0) + 1;

        return response;

      } catch (error) {
        console.warn(`[AI Service] Backend ${backendName} failed:`, error.message);
        errors.push({ backend: backendName, error: error.message });
      }
    }

    throw new Error(`All AI backends failed. Errors: ${errors.map(e => `${e.backend}: ${e.error}`).join(', ')}`);
  }

  /**
   * Generate response for conversation with system prompt and message history
   */
  async generateConversationResponse(messages, options = {}) {
    const startTime = Date.now();
    const requestId = uuidv4();

    try {
      console.log(`[AI Service] Generating conversation response (${requestId})`);

      // Build the full conversation with system prompt
      const systemPrompt = options.systemPrompt || 'You are a helpful AI assistant.';
      const conversationMessages = [
        { role: 'system', content: systemPrompt },
        ...messages
      ];

      // Generate response using available backends
      const response = await this.generateWithFallback(conversationMessages, {
        type: 'conversation',
        ...options
      });

      // Update metrics
      this.updateMetrics('conversation', Date.now() - startTime, true);

      console.log(`[AI Service] Conversation response generated in ${Date.now() - startTime}ms`);
      return response;

    } catch (error) {
      console.error(`[AI Service] Error generating conversation response:`, error);
      this.updateMetrics('conversation', Date.now() - startTime, false);
      throw error;
    }
  }

  /**
   * Generate response with fallback for conversation
   */
  async generateWithFallback(messages, options = {}) {
    const backends = this.getAvailableBackends();
    const errors = [];

    for (const backendName of backends) {
      try {
        console.log(`[AI Service] Trying backend: ${backendName}`);
        const adapter = this.adapters[backendName];
        
        if (!adapter) {
          throw new Error(`Backend ${backendName} not available`);
        }

        // Handle both string prompts and message arrays
        let response;
        if (Array.isArray(messages)) {
          // For conversation mode, we need to handle message arrays differently
          if (adapter.generateConversation) {
            response = await adapter.generateConversation(messages, options);
          } else {
            // Fallback to string generation for adapters that don't support conversation
            const prompt = this.buildPromptFromMessages(messages);
            response = await adapter.generate(prompt, options);
          }
        } else {
          response = await adapter.generate(messages, options);
        }
        
        // Track backend usage
        this.performanceMetrics.backendUsage[backendName] = 
          (this.performanceMetrics.backendUsage[backendName] || 0) + 1;

        return response;

      } catch (error) {
        console.warn(`[AI Service] Backend ${backendName} failed:`, error.message);
        errors.push({ backend: backendName, error: error.message });
      }
    }

    throw new Error(`All AI backends failed. Errors: ${errors.map(e => `${e.backend}: ${e.error}`).join(', ')}`);
  }

  /**
   * Build prompt from message array for adapters that don't support conversation mode
   */
  buildPromptFromMessages(messages) {
    return messages.map(msg => {
      if (msg.role === 'system') {
        return `System: ${msg.content}`;
      } else if (msg.role === 'user') {
        return `User: ${msg.content}`;
      } else if (msg.role === 'assistant') {
        return `Assistant: ${msg.content}`;
      }
      return `${msg.role}: ${msg.content}`;
    }).join('\n\n');
  }

  getAvailableBackends() {
    const priority = {
      openai: 1,
      openrouter: 2,
      local: 3,
      huggingface: 4
    };

    return Object.keys(this.adapters)
      .filter(name => this.adapters[name] && this.adapters[name].isAvailable())
      .sort((a, b) => (priority[a] || 999) - (priority[b] || 999));
  }

//   async handleValidationFailure(prompt, validationResult, userProfile, context) {
//     console.log(`[AI Service] Handling validation failure, trying different approach`);
    
//     // Try with different temperature or model
//     const modifiedPrompt = this.promptEngine.buildItineraryPrompt(userProfile, context, {
//       strictFormat: true,
//       includeExamples: true
//     });

//     return await this.generateWithFallback(modifiedPrompt, {
//       type: 'itinerary',
//       userProfile,
//       context,
//       temperature: 0.3 // Lower temperature for more consistent output
//     });
//   }

//   generateFallbackItinerary(userProfile, context) {
//     console.log(`[AI Service] Generating fallback itinerary using heuristic approach`);
    
//     // Fallback to original heuristic-based approach
//     const ItineraryGenerator = require('../itineraryGenerator');
//     const generator = new ItineraryGenerator();
//     return generator.generateItinerary(userProfile);
//   }

//   generateFallbackReplan(itinerary, event) {
//     return {
//       ...itinerary,
//       warnings: [
//         ...(itinerary.warnings || []),
//         `Event: ${event.type} - ${event.description || 'No description'} (AI replanning unavailable)`
//       ],
//       meta: {
//         ...itinerary.meta,
//         generator_version: 'heuristic-fallback',
//         ai_unavailable: true
//       }
//     };
//   }

//   generateFallbackSummary(itinerary, userProfile) {
//     return {
//       total_cost: itinerary.summary?.total_cost || 0,
//       currency: userProfile.user.currency,
//       duration_days: itinerary.days?.length || 0,
//       main_themes: userProfile.interests || [],
//       human: `A ${itinerary.days?.length || 0}-day trip to ${userProfile.location_base} focusing on ${userProfile.interests?.join(', ') || 'various activities'}.`,
//       top_3_justifications: [
//         'Curated experiences based on your interests',
//         'Optimized for your travel style',
//         'Weather-aware planning with alternatives'
//       ]
//     };
//   }

//   updateMetrics(type, responseTime, success) {
//     this.performanceMetrics.totalRequests++;
//     if (success) {
//       this.performanceMetrics.successfulRequests++;
//     } else {
//       this.performanceMetrics.failedRequests++;
//     }

//     // Update average response time
//     const totalTime = this.performanceMetrics.averageResponseTime * (this.performanceMetrics.totalRequests - 1);
//     this.performanceMetrics.averageResponseTime = (totalTime + responseTime) / this.performanceMetrics.totalRequests;
//   }

//   getMetrics() {
//     return {
//       ...this.performanceMetrics,
//       successRate: this.performanceMetrics.totalRequests > 0 
//         ? (this.performanceMetrics.successfulRequests / this.performanceMetrics.totalRequests) * 100 
//         : 0,
//       availableBackends: Object.keys(this.adapters).filter(name => this.adapters[name]?.isAvailable())
//     };
//   }

  async clearCache() {
    if (this.cache) {
      await this.cache.clear();
    }
  }

//   async healthCheck() {
//     const health = {
//       status: 'healthy',
//       backends: {},
//       timestamp: new Date().toISOString()
//     };

//     for (const [name, adapter] of Object.entries(this.adapters)) {
//       try {
//         health.backends[name] = {
//           available: adapter.isAvailable(),
//           status: 'healthy'
//         };
//       } catch (error) {
//         health.backends[name] = {
//           available: false,
//           status: 'unhealthy',
//           error: error.message
//         };
//       }
//     }

//     const hasHealthyBackend = Object.values(health.backends).some(b => b.available);
//     if (!hasHealthyBackend) {
//       health.status = 'unhealthy';
//     }

//     return health;
//   }
}

module.exports = AIService;
