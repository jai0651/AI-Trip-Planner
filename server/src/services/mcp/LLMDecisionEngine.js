const MCPToolRegistry = require('./MCPToolRegistry');
const AIService = require('../ai/aiService');
const chatService = require('../chatService');
const logger = require('../../utils/logger');

class LLMDecisionEngine {
  constructor() {
    this.toolRegistry = new MCPToolRegistry();
    this.aiService = new AIService();
    this.conversationHistory = [];
  }

  async generateItinerary(userProfile, roomId = 'default') {
    try {
      logger.llmDecision(`Starting intelligent itinerary generation for ${userProfile.user.name}`);
      
      // Send initial update
      chatService.sendMCPUpdate(roomId, {
        message: `Starting intelligent itinerary generation for ${userProfile.user.name}`,
        step: 'initialization',
        progress: 0
      });
      
      // Initialize conversation context
      const context = {
        userProfile,
        availableTools: this.toolRegistry.getAvailableTools(),
        conversationHistory: this.conversationHistory,
        currentStep: 'planning',
        roomId
      };

      // Let LLM decide what information it needs
      chatService.sendMCPUpdate(roomId, {
        message: 'Analyzing requirements and creating information gathering plan...',
        step: 'planning',
        progress: 10
      });
      
      const plan = await this.createInformationGatheringPlan(userProfile, context);
      logger.llmDecision(`Created plan with ${plan.steps.length} steps`);
      
      chatService.sendMCPUpdate(roomId, {
        message: `Created plan with ${plan.steps.length} steps to gather information`,
        step: 'plan_created',
        progress: 20,
        plan: {
          steps: plan.steps.map(step => ({
            tool: step.tool,
            purpose: step.purpose,
            priority: step.priority
          }))
        }
      });

      // Execute the plan step by step
      chatService.sendMCPUpdate(roomId, {
        message: 'Executing plan to gather information from various sources...',
        step: 'execution',
        progress: 30
      });
      
      const gatheredData = await this.executePlan(plan, context);
      logger.llmDecision(`Gathered data from ${Object.keys(gatheredData).length} sources`);
      
      chatService.sendMCPUpdate(roomId, {
        message: `Gathered information from ${Object.keys(gatheredData).length} sources`,
        step: 'data_gathered',
        progress: 70,
        data_sources: Object.keys(gatheredData)
      });

      // Generate final itinerary using all gathered information
      chatService.sendMCPUpdate(roomId, {
        message: 'Generating personalized itinerary using gathered information...',
        step: 'generation',
        progress: 80
      });
      
      const itinerary = await this.generateFinalItinerary(userProfile, gatheredData, context);
      logger.llmDecision(`Generated itinerary with ${itinerary.days?.length || 0} days`);
      
      chatService.sendSuccess(roomId, {
        message: `Successfully generated ${itinerary.days?.length || 0}-day itinerary for ${userProfile.user.name}`,
        step: 'completed',
        progress: 100,
        itinerary: itinerary  // Send the complete itinerary object
      });

      return itinerary;

    } catch (error) {
      logger.error('[LLM Decision Engine] Error:', { error: error.message, stack: error.stack });
      throw error;
    }
  }

  async createInformationGatheringPlan(userProfile, context) {
    const planningPrompt = `You are an AI travel planner. Based on the user's request, decide what information you need to gather to create a personalized itinerary.

USER REQUEST:
- Name: ${userProfile.user.name}
- Destination: ${userProfile.location_base}
- Budget: ${userProfile.user.currency} ${userProfile.budget_total}
- Interests: ${userProfile.interests.join(', ')}
- Travel Dates: ${userProfile.travel_dates.join(' to ')}
- Travel Style: ${userProfile.priority}
- Mobility: ${userProfile.mobility}
- Must Visit: ${userProfile.must_visit?.join(', ') || 'None specified'}

AVAILABLE TOOLS:
${context.availableTools.map(tool => `- ${tool.name}: ${tool.description}`).join('\n')}

Create a step-by-step plan for gathering the necessary information. For each step, specify:
1. Which tool to use
2. What parameters to pass
3. Why this information is needed
4. How it will help create a better itinerary

IMPORTANT: Always start with geocoding tools (locationtools_geocode_location) as the first step, as other tools depend on coordinates. Prioritize tools in this order:
1. Geocoding (locationtools_geocode_location) - FIRST
2. Weather (weathertools_get_weather_forecast) - SECOND
3. Places (placestools_search_places) - THIRD
4. Other tools (booking, transportation, cost, personalization) - AFTER

Return your plan as JSON in this format:
{
  "reasoning": "Why you chose these steps",
  "steps": [
    {
      "step": 1,
      "tool": "tool_name",
      "parameters": {"param": "value"},
      "purpose": "Why this information is needed",
      "priority": "high|medium|low"
    }
  ]
}`;

    try {
      const response = await this.aiService.generatePlanWithAIBackendFallback(planningPrompt, {
        type: 'planning',
        userProfile,
        context
      });

      // Parse the JSON response - handle both string and object responses
      const responseContent = typeof response === 'string' ? response : response.content || JSON.stringify(response);
      const plan = JSON.parse(responseContent);
      return plan;
    } catch (error) {
      logger.error('Error creating plan:', { error: error.message, stack: error.stack });
      // Fallback to a basic plan
      return this.createFallbackPlan(userProfile);
    }
  }

  async executePlan(plan, context) {
    const gatheredData = {};
    const roomId = context.roomId || 'default';
    const totalSteps = plan.steps.length;
    
    for (let i = 0; i < plan.steps.length; i++) {
      const step = plan.steps[i];
      const progress = 30 + (i / totalSteps) * 40; // 30-70% progress
      
      try {
        logger.llmDecision(`Executing step ${step.step}: ${step.tool}`);
        
        // Update parameters with data from previous steps
        const updatedParameters = this.updateParametersWithContext(step.parameters, gatheredData, context);
        
        // Send tool execution start update
        chatService.sendToolExecution(roomId, step.tool, updatedParameters, {
          status: 'starting',
          purpose: step.purpose,
          step: step.step,
          progress: Math.round(progress)
        });
        
        const result = await this.toolRegistry.callTool(step.tool, updatedParameters);
        
        if (result.success) {
          gatheredData[step.tool] = result.data;
          logger.llmDecision(`Step ${step.step} completed successfully`);
          
          // Send successful tool execution update
          chatService.sendToolExecution(roomId, step.tool, step.parameters, {
            status: 'completed',
            result: result.data,
            step: step.step,
            progress: Math.round(progress)
          });
        } else {
          logger.warn(`Step ${step.step} failed: ${result.message}`);
          
          // Send failed tool execution update
          chatService.sendToolExecution(roomId, step.tool, step.parameters, {
            status: 'failed',
            error: result.message,
            step: step.step,
            progress: Math.round(progress)
          });
        }
        
        // Add a small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 100));
        
      } catch (error) {
        logger.error(`Step ${step.step} error:`, { error: error.message, step: step.step, tool: step.tool });
        
        // Send error tool execution update
        chatService.sendToolExecution(roomId, step.tool, step.parameters, {
          status: 'error',
          error: error.message,
          step: step.step,
          progress: Math.round(progress)
        });
        
        // Continue with other steps even if one fails
      }
    }
    
    return gatheredData;
  }

  updateParametersWithContext(parameters, gatheredData, context = {}) {
    const updated = { ...parameters };
    
    // Get geocoding result for coordinate mapping
    const geocodingResult = Object.values(gatheredData).find(data => 
      data && data.coordinates && data.coordinates.lat && data.coordinates.lng
    );
    
    // Map weather tool parameters
    if (parameters.location && !parameters.lat && !parameters.lng) {
      if (geocodingResult) {
        updated.lat = geocodingResult.coordinates.lat;
        updated.lng = geocodingResult.coordinates.lng;
        logger.debug(`Mapped weather coordinates from geocoding: ${updated.lat}, ${updated.lng}`);
      } else {
        // Provide fallback coordinates for common locations if geocoding not available yet
        const fallbackCoords = this.getFallbackCoordinates(parameters.location);
        if (fallbackCoords) {
          updated.lat = fallbackCoords.lat;
          updated.lng = fallbackCoords.lng;
          logger.debug(`Using fallback coordinates for ${parameters.location}: ${updated.lat}, ${updated.lng}`);
        }
      }
    }
    
    // Map weather tool date parameters
    if (parameters.start_date && parameters.end_date && !parameters.dates) {
      updated.dates = [parameters.start_date, parameters.end_date];
      logger.debug(`Mapped weather dates: ${updated.dates.join(', ')}`);
    }
    
    // Map places tool parameters
    if (parameters.location && !parameters.lat && !parameters.lng) {
      if (geocodingResult) {
        updated.lat = geocodingResult.coordinates.lat;
        updated.lng = geocodingResult.coordinates.lng;
        logger.debug(`Mapped places coordinates from geocoding: ${updated.lat}, ${updated.lng}`);
      } else {
        // Provide fallback coordinates for common locations if geocoding not available yet
        const fallbackCoords = this.getFallbackCoordinates(parameters.location);
        if (fallbackCoords) {
          updated.lat = fallbackCoords.lat;
          updated.lng = fallbackCoords.lng;
          logger.debug(`Using fallback coordinates for places ${parameters.location}: ${updated.lat}, ${updated.lng}`);
        }
      }
    }
    
    // Map places tool query parameter
    if (parameters.interests && !parameters.query) {
      updated.query = parameters.interests;
      logger.debug(`Mapped places query: ${updated.query}`);
    }
    
    // Map booking tool parameters
    if (parameters.destination && !parameters.location) {
      updated.location = parameters.destination;
      logger.debug(`Mapped booking location: ${updated.location}`);
    }
    
    // Map transport tool parameters
    if (parameters.travel_dates && !parameters.date) {
      updated.date = parameters.travel_dates;
      logger.debug(`Mapped transport date: ${updated.date}`);
    }
    
    // Map booking transport parameters
    if (parameters.dates && !parameters.date) {
      updated.date = parameters.dates;
      logger.debug(`Mapped booking transport date: ${updated.date}`);
    }
    
    // Map booking transport destination
    if (parameters.origin && !parameters.destination) {
      updated.destination = parameters.origin; // For local transport, origin = destination
      logger.debug(`Mapped booking transport destination: ${updated.destination}`);
    }
    
    // Map transportation matrix parameters
    if (parameters.locations && !parameters.origins && !parameters.destinations) {
      // For travel matrix, use locations as both origins and destinations
      updated.origins = parameters.locations;
      updated.destinations = parameters.locations;
      logger.debug(`Mapped travel matrix locations: ${parameters.locations.length} points`);
    }
    
    // Map cost tool parameters
    if (parameters.activities && !parameters.activity_type) {
      updated.activity_type = parameters.activities;
      logger.debug(`Mapped cost activity type: ${updated.activity_type}`);
    }
    
    // Map budget breakdown parameters
    if (parameters.total_budget && !parameters.itinerary) {
      // Create a basic itinerary structure for budget breakdown
      updated.itinerary = {
        days: [],
        summary: { total_cost: parameters.total_budget }
      };
      updated.user_profile = context.userProfile;
      logger.debug(`Mapped budget breakdown parameters`);
    }
    
    // Map personalization tool parameters
    if (parameters.user_name && !parameters.user_profile) {
      updated.user_profile = context.userProfile;
      logger.debug(`Mapped personalization user profile`);
    }
    
    // Map interests array for personalization tools
    if (parameters.interests && typeof parameters.interests === 'string') {
      updated.interests = [parameters.interests];
      logger.debug(`Mapped interests array: ${updated.interests}`);
    }
    
    return updated;
  }

  getFallbackCoordinates(location) {
    // Common fallback coordinates for major cities
    const fallbackCoords = {
      'Varanasi, India': { lat: 25.3176, lng: 82.9739 },
      'Varanasi': { lat: 25.3176, lng: 82.9739 },
      'Delhi, India': { lat: 28.6139, lng: 77.2090 },
      'Delhi': { lat: 28.6139, lng: 77.2090 },
      'Mumbai, India': { lat: 19.0760, lng: 72.8777 },
      'Mumbai': { lat: 19.0760, lng: 72.8777 },
      'Goa, India': { lat: 15.2993, lng: 74.1240 },
      'Goa': { lat: 15.2993, lng: 74.1240 },
      'Bangalore, India': { lat: 12.9716, lng: 77.5946 },
      'Bangalore': { lat: 12.9716, lng: 77.5946 },
      'Chennai, India': { lat: 13.0827, lng: 80.2707 },
      'Chennai': { lat: 13.0827, lng: 80.2707 },
      'Kolkata, India': { lat: 22.5726, lng: 88.3639 },
      'Kolkata': { lat: 22.5726, lng: 88.3639 },
      'Hyderabad, India': { lat: 17.3850, lng: 78.4867 },
      'Hyderabad': { lat: 17.3850, lng: 78.4867 },
      'Pune, India': { lat: 18.5204, lng: 73.8567 },
      'Pune': { lat: 18.5204, lng: 73.8567 },
      'Jaipur, India': { lat: 26.9124, lng: 75.7873 },
      'Jaipur': { lat: 26.9124, lng: 75.7873 },
      'Agra, India': { lat: 27.1767, lng: 78.0081 },
      'Agra': { lat: 27.1767, lng: 78.0081 },
      'Udaipur, India': { lat: 24.5854, lng: 73.7125 },
      'Udaipur': { lat: 24.5854, lng: 73.7125 }
    };

    // Try exact match first
    if (fallbackCoords[location]) {
      return fallbackCoords[location];
    }

    // Try partial match (case insensitive)
    const locationLower = location.toLowerCase();
    for (const [key, coords] of Object.entries(fallbackCoords)) {
      if (key.toLowerCase().includes(locationLower) || locationLower.includes(key.toLowerCase())) {
        return coords;
      }
    }

    return null;
  }

  async generateFinalItinerary(userProfile, gatheredData, context) {
    const itineraryPrompt = `You are an expert AI travel planner. Create a personalized itinerary using all the gathered information.

USER PROFILE:
${JSON.stringify(userProfile, null, 2)}

GATHERED DATA:
${JSON.stringify(gatheredData, null, 2)}

Create a comprehensive, personalized itinerary that:
1. Uses the specific places and information gathered
2. Considers weather conditions and alerts
3. Fits within the budget
4. Matches the user's interests and preferences
5. Includes realistic timing and travel between locations
6. Provides local insights and recommendations

Return the itinerary as JSON matching this exact schema:
{
  "trip_id": "uuid",
  "user": {"name": "string", "language": "string", "currency": "string"},
  "summary": {
    "total_cost": 0.0,
    "currency": "string",
    "duration_days": 0,
    "main_themes": ["string"],
    "human": "120-word summary text",
    "top_3_justifications": ["string", "string", "string"]
  },
  "days": [
    {
      "date": "YYYY-MM-DD",
      "day_index": 1,
      "segments": [
        {
          "time_start": "HH:MM",
          "time_end": "HH:MM",
          "type": "visit|travel|food|rest|booked_activity",
          "title": "string",
          "place_id": "string",
          "address": "string",
          "estimated_cost": 0,
          "notes": "string",
          "booking_reference": null
        }
      ],
      "daily_cost": 0.0,
      "hidden_gem": "string"
    }
  ],
  "bookable_items": [],
  "alternatives": {},
  "warnings": ["string"],
  "meta": {"token_usage_estimate": 0, "generator_version": "mcp-ai-v1"}
}`;

    try {
      const response = await this.aiService.generateWithFallback(itineraryPrompt, {
        type: 'itinerary',
        userProfile,
        context: { ...context, gatheredData }
      });

      // Parse and validate the response - handle both string and object responses
      const responseContent = typeof response === 'string' ? response : response.content || JSON.stringify(response);
      
      // Clean up the response content to fix JSON parsing issues
      let cleanedContent = responseContent.trim();
      
      // Try to extract JSON from the response if it's wrapped in markdown or other text
      const jsonMatch = cleanedContent.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        cleanedContent = jsonMatch[0];
      }
      
      // Fix common JSON issues
      cleanedContent = cleanedContent
        .replace(/\n/g, ' ')  // Replace newlines with spaces
        .replace(/\s+/g, ' ')  // Replace multiple spaces with single space
        .replace(/,(\s*[}\]])/g, '$1')  // Remove trailing commas
        .replace(/([^\\])\\([^"\\\/bfnrt])/g, '$1\\\\$2')  // Fix unescaped backslashes
        .replace(/([^\\])\\([^"\\\/bfnrt])/g, '$1\\\\$2')  // Fix unescaped backslashes (second pass)
        .replace(/([^\\])\\([^"\\\/bfnrt])/g, '$1\\\\$2');  // Fix unescaped backslashes (third pass)
      
      try {
        const itinerary = JSON.parse(cleanedContent);
        return itinerary;
      } catch (parseError) {
        logger.error('JSON parse error:', { error: parseError.message, position: parseError.message.match(/position (\d+)/)?.[1] });
        logger.debug('Problematic JSON:', { json: cleanedContent.substring(parseError.message.match(/position (\d+)/)?.[1] - 50 || 0, parseError.message.match(/position (\d+)/)?.[1] + 50 || 100) });
        
        // Try to fix the specific error
        if (parseError.message.includes('Expected \',\' or \']\' after array element')) {
          // Try to fix array issues
          cleanedContent = cleanedContent.replace(/(\d+)\s+(\d+)/g, '$1, $2'); // Add missing commas between numbers
          cleanedContent = cleanedContent.replace(/([a-zA-Z_][a-zA-Z0-9_]*)\s+([a-zA-Z_][a-zA-Z0-9_]*)/g, '"$1", "$2"'); // Quote unquoted strings
        }
        
        const itinerary = JSON.parse(cleanedContent);
        
        // Add trip_id if not present
        if (!itinerary.trip_id) {
          const { v4: uuidv4 } = require('uuid');
          itinerary.trip_id = uuidv4();
        }
        
        return itinerary;
      }
    } catch (error) {
      logger.error('Error generating final itinerary:', { error: error.message, stack: error.stack });
      throw error;
    }
  }

  createFallbackPlan(userProfile) {
    // Basic fallback plan when AI planning fails
    return {
      reasoning: "Fallback plan for basic itinerary generation",
      steps: [
        {
          step: 1,
          tool: "locationtools_geocode_location",
          parameters: { location: userProfile.location_base },
          purpose: "Get coordinates for the destination",
          priority: "high"
        },
        {
          step: 2,
          tool: "weathertools_get_weather_forecast",
          parameters: { 
            lat: 0, // Will be updated after step 1
            lng: 0, // Will be updated after step 1
            dates: userProfile.travel_dates 
          },
          purpose: "Get weather forecast for travel dates",
          priority: "high"
        },
        {
          step: 3,
          tool: "placestools_find_nearby_places",
          parameters: { 
            lat: 0, // Will be updated after step 1
            lng: 0, // Will be updated after step 1
            interest: userProfile.interests[0] || "heritage"
          },
          purpose: "Find places matching user interests",
          priority: "high"
        }
      ]
    };
  }
}

module.exports = LLMDecisionEngine;
