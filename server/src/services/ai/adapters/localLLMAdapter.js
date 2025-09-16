const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

class LocalLLMAdapter {
  constructor(config = {}) {
    this.config = {
      modelPath: config.modelPath || process.env.LOCAL_LLM_PATH,
      gpuLayers: config.gpuLayers || 20,
      contextSize: config.contextSize || 4096,
      temperature: config.temperature || 0.7,
      timeout: config.timeout || 60000,
      ...config
    };

    this.isAvailableFlag = false;
    this.llamaProcess = null;
    this.initialize();
  }

  async initialize() {
    if (!this.config.modelPath || !fs.existsSync(this.config.modelPath)) {
      console.warn('[Local LLM] Model file not found, adapter disabled');
      return;
    }

    try {
      // Check if llama.cpp is available
      await this.checkLlamaCpp();
      this.isAvailableFlag = true;
      console.log('[Local LLM] Adapter initialized successfully');
    } catch (error) {
      console.warn('[Local LLM] Initialization failed:', error.message);
      this.isAvailableFlag = false;
    }
  }

  async checkLlamaCpp() {
    return new Promise((resolve, reject) => {
      const process = spawn('llama-cpp', ['--help'], { stdio: 'pipe' });
      
      process.on('close', (code) => {
        if (code === 0) {
          resolve();
        } else {
          reject(new Error('llama-cpp not found or not working'));
        }
      });

      process.on('error', (error) => {
        reject(new Error(`llama-cpp error: ${error.message}`));
      });

      // Timeout after 5 seconds
      setTimeout(() => {
        process.kill();
        reject(new Error('llama-cpp check timeout'));
      }, 5000);
    });
  }

  async generate(prompt, options = {}) {
    if (!this.isAvailable()) {
      throw new Error('Local LLM adapter not available');
    }

    try {
      const startTime = Date.now();
      
      // Prepare the prompt with system message
      const systemPrompt = this.getSystemPrompt(options.type);
      const fullPrompt = `${systemPrompt}\n\nUser: ${prompt}\n\nAssistant:`;
      
      // Generate response using llama.cpp
      const response = await this.runLlamaCpp(fullPrompt, options);
      
      const responseTime = Date.now() - startTime;
      console.log(`[Local LLM] Response generated in ${responseTime}ms`);

      return {
        content: response,
        usage: {
          prompt_tokens: this.estimateTokens(fullPrompt),
          completion_tokens: this.estimateTokens(response),
          total_tokens: this.estimateTokens(fullPrompt + response)
        },
        responseTime,
        backend: 'local',
        model: path.basename(this.config.modelPath)
      };

    } catch (error) {
      console.error('[Local LLM] Error generating response:', error);
      throw new Error(`Local LLM generation failed: ${error.message}`);
    }
  }

  async runLlamaCpp(prompt, options = {}) {
    return new Promise((resolve, reject) => {
      const args = [
        '--model', this.config.modelPath,
        '--prompt', prompt,
        '--temp', (options.temperature || this.config.temperature).toString(),
        '--ctx-size', this.config.contextSize.toString(),
        '--gpu-layers', this.config.gpuLayers.toString(),
        '--threads', '4',
        '--batch-size', '512',
        '--repeat-penalty', '1.1',
        '--no-display-prompt'
      ];

      const process = spawn('llama-cpp', args, { stdio: 'pipe' });
      let output = '';
      let errorOutput = '';

      process.stdout.on('data', (data) => {
        output += data.toString();
      });

      process.stderr.on('data', (data) => {
        errorOutput += data.toString();
      });

      process.on('close', (code) => {
        if (code === 0) {
          // Clean up the response
          const cleanedOutput = this.cleanResponse(output);
          resolve(cleanedOutput);
        } else {
          reject(new Error(`llama-cpp exited with code ${code}: ${errorOutput}`));
        }
      });

      process.on('error', (error) => {
        reject(new Error(`llama-cpp process error: ${error.message}`));
      });

      // Timeout
      setTimeout(() => {
        process.kill();
        reject(new Error('Local LLM generation timeout'));
      }, this.config.timeout);
    });
  }

  cleanResponse(response) {
    // Remove system prompts and clean up the response
    return response
      .replace(/^.*?Assistant:\s*/, '') // Remove everything before "Assistant:"
      .replace(/\n\nUser:.*$/, '') // Remove any trailing user input
      .trim();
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
      const response = await this.generate(testPrompt, { temperature: 0.1 });
      
      return {
        available: true,
        response: response.content.substring(0, 100) + '...',
        model: path.basename(this.config.modelPath)
      };
    } catch (error) {
      return {
        available: false,
        error: error.message
      };
    }
  }

  getCostEstimate(tokens) {
    // Local LLM has no API costs, only compute costs
    return {
      tokens,
      costPerToken: 0,
      totalCost: 0,
      currency: 'USD',
      note: 'Local processing - no API costs'
    };
  }

  async cleanup() {
    if (this.llamaProcess) {
      this.llamaProcess.kill();
      this.llamaProcess = null;
    }
  }
}

module.exports = LocalLLMAdapter;
