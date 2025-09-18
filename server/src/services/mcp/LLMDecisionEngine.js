const MCPToolRegistry = require('./MCPToolRegistry');
const AIService = require('../ai/aiService');

class LLMDecisionEngine {
  constructor() {
    this.toolRegistry = new MCPToolRegistry();
    this.aiService = new AIService();
    this.conversationHistory = [];
  }

  async generateItinerary(userProfile) {
    try {
      console.log(`[LLM Decision Engine] Starting intelligent itinerary generation for ${userProfile.user.name}`);
      
      // Initialize conversation context
      const context = {
        userProfile,
        availableTools: this.toolRegistry.getAvailableTools(),
        conversationHistory: this.conversationHistory,
        currentStep: 'planning'
      };

      // Let LLM decide what information it needs
      const plan = await this.createInformationGatheringPlan(userProfile, context);
      console.log(`[LLM Decision Engine] Created plan with ${plan.steps.length} steps`);

      // Execute the plan step by step
      const gatheredData = await this.executePlan(plan, context);
      console.log(`[LLM Decision Engine] Gathered data from ${Object.keys(gatheredData).length} sources`);

      // Generate final itinerary using all gathered information
      const itinerary = await this.generateFinalItinerary(userProfile, gatheredData, context);
      console.log(`[LLM Decision Engine] Generated itinerary with ${itinerary.days?.length || 0} days`);

      return itinerary;

    } catch (error) {
      console.error('[LLM Decision Engine] Error:', error);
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
      const response = await this.aiService.generateWithFallback(planningPrompt, {
        type: 'planning',
        userProfile,
        context
      });

      // Parse the JSON response
      const plan = JSON.parse(response);
      return plan;
    } catch (error) {
      console.error('[LLM Decision Engine] Error creating plan:', error);
      // Fallback to a basic plan
      return this.createFallbackPlan(userProfile);
    }
  }

  async executePlan(plan, context) {
    const gatheredData = {};
    
    for (const step of plan.steps) {
      try {
        console.log(`[LLM Decision Engine] Executing step ${step.step}: ${step.tool}`);
        
        const result = await this.toolRegistry.callTool(step.tool, step.parameters);
        
        if (result.success) {
          gatheredData[step.tool] = result.data;
          console.log(`[LLM Decision Engine] Step ${step.step} completed successfully`);
        } else {
          console.warn(`[LLM Decision Engine] Step ${step.step} failed: ${result.message}`);
        }
        
        // Add a small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 100));
        
      } catch (error) {
        console.error(`[LLM Decision Engine] Step ${step.step} error:`, error.message);
        // Continue with other steps even if one fails
      }
    }
    
    return gatheredData;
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

      // Parse and validate the response
      const itinerary = JSON.parse(response);
      
      // Add trip_id if not present
      if (!itinerary.trip_id) {
        const { v4: uuidv4 } = require('uuid');
        itinerary.trip_id = uuidv4();
      }
      
      return itinerary;
    } catch (error) {
      console.error('[LLM Decision Engine] Error generating final itinerary:', error);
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
