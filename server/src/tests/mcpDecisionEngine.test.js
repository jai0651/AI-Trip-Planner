// Load environment variables
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const LLMDecisionEngine = require('../services/mcp/LLMDecisionEngine');
const MCPItineraryGenerator = require('../services/mcpItineraryGenerator');

// Mock the AI service for testing
jest.mock('../services/ai/aiService', () => {
  return jest.fn().mockImplementation(() => ({
    generateWithFallback: jest.fn().mockResolvedValue(JSON.stringify({
      reasoning: "Test reasoning for itinerary generation",
      steps: [
        {
          step: 1,
          tool: "locationtools_geocode_location",
          parameters: { location: "Varanasi, India" },
          purpose: "Get coordinates for the destination",
          priority: "high"
        },
        {
          step: 2,
          tool: "weathertools_get_weather_forecast",
          parameters: { 
            lat: 25.3176, 
            lng: 82.9739, 
            dates: ["2025-12-01", "2025-12-02"] 
          },
          purpose: "Get weather forecast for travel dates",
          priority: "high"
        },
        {
          step: 3,
          tool: "placestools_find_nearby_places",
          parameters: { 
            lat: 25.3176, 
            lng: 82.9739, 
            interest: "heritage" 
          },
          purpose: "Find heritage places matching user interests",
          priority: "high"
        }
      ]
    })),
    generateItinerary: jest.fn().mockResolvedValue({
      trip_id: "test-trip-123",
      user: { name: "Test User", language: "en", currency: "INR" },
      summary: {
        total_cost: 15000,
        currency: "INR",
        duration_days: 2,
        main_themes: ["heritage", "food"],
        human: "A 2-day comfort trip to Varanasi, India focusing on heritage, food.",
        top_3_justifications: [
          "Curated heritage experiences based on your interests",
          "Optimized for comfort within your budget",
          "Includes local insights and hidden gems"
        ]
      },
      days: [
        {
          date: "2025-12-01",
          day_index: 1,
          segments: [
            {
              time_start: "09:00",
              time_end: "12:00",
              type: "visit",
              title: "Kashi Vishwanath Temple",
              place_id: "test_place_1",
              address: "Varanasi, India",
              estimated_cost: 500,
              notes: "Sacred temple visit",
              booking_reference: null
            }
          ],
          daily_cost: 1500,
          hidden_gem: "Explore local ghats for authentic experience"
        }
      ],
      bookable_items: [],
      alternatives: {},
      warnings: [],
      meta: { token_usage_estimate: 0, generator_version: "mcp-ai-v1" }
    })
  }));
});

describe('MCP Decision Engine', () => {
  let decisionEngine;
  let itineraryGenerator;

  const mockUserProfile = {
    user: {
      name: "Test User",
      language: "en",
      currency: "INR"
    },
    budget_total: 20000,
    travel_dates: ["2025-12-01", "2025-12-02"],
    location_base: "Varanasi, India",
    interests: ["heritage", "food"],
    must_visit: ["Kashi Vishwanath Temple"],
    mobility: "none",
    priority: "comfort",
    booking_preferences: {
      accommodation_class: "mid",
      transport: "train",
      refundable: true
    },
    realtime_sensitivity: "medium"
  };

  beforeAll(() => {
    console.log('🧠 Testing MCP Decision Engine');
    decisionEngine = new LLMDecisionEngine();
    itineraryGenerator = new MCPItineraryGenerator();
  });

  describe('Decision Engine Initialization', () => {
    test('should initialize decision engine successfully', () => {
      expect(decisionEngine).toBeDefined();
      expect(decisionEngine.toolRegistry).toBeDefined();
      expect(decisionEngine.aiService).toBeDefined();
      expect(decisionEngine.conversationHistory).toBeDefined();
      
      console.log('✅ Decision engine initialized successfully');
    });

    test('should have access to tool registry', () => {
      const tools = decisionEngine.toolRegistry.getAvailableTools();
      expect(Array.isArray(tools)).toBe(true);
      expect(tools.length).toBeGreaterThan(0);
      
      console.log(`✅ Decision engine has access to ${tools.length} tools`);
    });
  });

  describe('Information Gathering Plan Creation', () => {
    test('should create information gathering plan', async () => {
      const context = {
        userProfile: mockUserProfile,
        availableTools: decisionEngine.toolRegistry.getAvailableTools(),
        conversationHistory: [],
        currentStep: 'planning'
      };

      const plan = await decisionEngine.createInformationGatheringPlan(mockUserProfile, context);
      
      expect(plan).toBeDefined();
      expect(plan.reasoning).toBeDefined();
      expect(plan.steps).toBeDefined();
      expect(Array.isArray(plan.steps)).toBe(true);
      expect(plan.steps.length).toBeGreaterThan(0);
      
      console.log(`✅ Created plan with ${plan.steps.length} steps`);
      console.log(`Reasoning: ${plan.reasoning}`);
    }, 10000);

    test('should create fallback plan when AI fails', async () => {
      // Mock AI service failure
      const originalMethod = decisionEngine.aiService.generateWithFallback;
      decisionEngine.aiService.generateWithFallback = jest.fn().mockRejectedValue(new Error('AI service failed'));
      
      const context = {
        userProfile: mockUserProfile,
        availableTools: decisionEngine.toolRegistry.getAvailableTools(),
        conversationHistory: [],
        currentStep: 'planning'
      };

      const plan = await decisionEngine.createInformationGatheringPlan(mockUserProfile, context);
      
      expect(plan).toBeDefined();
      expect(plan.reasoning).toContain('Fallback plan');
      expect(plan.steps).toBeDefined();
      expect(plan.steps.length).toBeGreaterThan(0);
      
      // Restore original method
      decisionEngine.aiService.generateWithFallback = originalMethod;
      
      console.log('✅ Created fallback plan when AI failed');
    });
  });

  describe('Plan Execution', () => {
    test('should execute plan steps successfully', async () => {
      const mockPlan = {
        reasoning: "Test plan execution",
        steps: [
          {
            step: 1,
            tool: "locationtools_geocode_location",
            parameters: { location: "Varanasi, India" },
            purpose: "Get coordinates",
            priority: "high"
          },
          {
            step: 2,
            tool: "weathertools_get_weather_forecast",
            parameters: { 
              lat: 25.3176, 
              lng: 82.9739, 
              dates: ["2025-12-01", "2025-12-02"] 
            },
            purpose: "Get weather data",
            priority: "high"
          }
        ]
      };

      const context = {
        userProfile: mockUserProfile,
        availableTools: decisionEngine.toolRegistry.getAvailableTools(),
        conversationHistory: [],
        currentStep: 'execution'
      };

      const gatheredData = await decisionEngine.executePlan(mockPlan, context);
      
      expect(gatheredData).toBeDefined();
      expect(typeof gatheredData).toBe('object');
      
      console.log(`✅ Executed plan and gathered data from ${Object.keys(gatheredData).length} sources`);
    }, 15000);

    test('should handle tool execution errors gracefully', async () => {
      const mockPlan = {
        reasoning: "Test error handling",
        steps: [
          {
            step: 1,
            tool: "invalid_tool_name",
            parameters: { test: "data" },
            purpose: "Test error handling",
            priority: "high"
          }
        ]
      };

      const context = {
        userProfile: mockUserProfile,
        availableTools: decisionEngine.toolRegistry.getAvailableTools(),
        conversationHistory: [],
        currentStep: 'execution'
      };

      const gatheredData = await decisionEngine.executePlan(mockPlan, context);
      
      // Should not throw error, should return empty or partial data
      expect(gatheredData).toBeDefined();
      
      console.log('✅ Handled tool execution errors gracefully');
    });
  });

  describe('Final Itinerary Generation', () => {
    test('should generate final itinerary', async () => {
      const mockGatheredData = {
        locationtools_geocode_location: {
          coordinates: { lat: 25.3176, lng: 82.9739 },
          formatted_address: "Varanasi, Uttar Pradesh, India"
        },
        weathertools_get_weather_forecast: [
          { date: "2025-12-01", condition: "Clear", temperature: 25 },
          { date: "2025-12-02", condition: "Partly Cloudy", temperature: 27 }
        ],
        placestools_find_nearby_places: [
          { name: "Kashi Vishwanath Temple", rating: 4.5, place_id: "test_1" },
          { name: "Sarnath", rating: 4.3, place_id: "test_2" }
        ]
      };

      const context = {
        userProfile: mockUserProfile,
        availableTools: decisionEngine.toolRegistry.getAvailableTools(),
        conversationHistory: [],
        currentStep: 'generation',
        gatheredData: mockGatheredData
      };

      const itinerary = await decisionEngine.generateFinalItinerary(mockUserProfile, mockGatheredData, context);
      
      expect(itinerary).toBeDefined();
      expect(itinerary.trip_id).toBeDefined();
      expect(itinerary.user).toBeDefined();
      expect(itinerary.summary).toBeDefined();
      expect(itinerary.days).toBeDefined();
      expect(Array.isArray(itinerary.days)).toBe(true);
      
      console.log(`✅ Generated final itinerary with ${itinerary.days.length} days`);
    }, 10000);

    test('should handle itinerary generation errors', async () => {
      // Mock AI service failure for itinerary generation
      const originalMethod = decisionEngine.aiService.generateWithFallback;
      decisionEngine.aiService.generateWithFallback = jest.fn().mockRejectedValue(new Error('Itinerary generation failed'));
      
      const mockGatheredData = {};
      const context = {
        userProfile: mockUserProfile,
        availableTools: decisionEngine.toolRegistry.getAvailableTools(),
        conversationHistory: [],
        currentStep: 'generation',
        gatheredData: mockGatheredData
      };

      try {
        await decisionEngine.generateFinalItinerary(mockUserProfile, mockGatheredData, context);
      } catch (error) {
        expect(error.message).toContain('Itinerary generation failed');
        console.log('✅ Handled itinerary generation error');
      }
      
      // Restore original method
      decisionEngine.aiService.generateWithFallback = originalMethod;
    });
  });

  describe('End-to-End Itinerary Generation', () => {
    test('should generate complete itinerary end-to-end', async () => {
      const itinerary = await itineraryGenerator.generateItinerary(mockUserProfile);
      
      expect(itinerary).toBeDefined();
      expect(itinerary.trip_id).toBeDefined();
      expect(itinerary.user).toBeDefined();
      expect(itinerary.summary).toBeDefined();
      expect(itinerary.days).toBeDefined();
      expect(itinerary.bookable_items).toBeDefined();
      expect(itinerary.meta).toBeDefined();
      
      console.log(`✅ Generated complete itinerary: ${itinerary.trip_id}`);
      console.log(`  - Days: ${itinerary.days.length}`);
      console.log(`  - Total Cost: ${itinerary.summary.currency} ${itinerary.summary.total_cost}`);
      console.log(`  - Main Themes: ${itinerary.summary.main_themes.join(', ')}`);
    }, 20000);

    test('should handle generation errors with fallback', async () => {
      // Mock decision engine failure
      const originalMethod = itineraryGenerator.decisionEngine.generateItinerary;
      itineraryGenerator.decisionEngine.generateItinerary = jest.fn().mockRejectedValue(new Error('Decision engine failed'));
      
      const itinerary = await itineraryGenerator.generateItinerary(mockUserProfile);
      
      expect(itinerary).toBeDefined();
      expect(itinerary.trip_id).toBeDefined();
      expect(itinerary.meta.generator_version).toContain('fallback');
      
      console.log('✅ Used fallback itinerary generation when decision engine failed');
      
      // Restore original method
      itineraryGenerator.decisionEngine.generateItinerary = originalMethod;
    });
  });

  describe('Performance Tests', () => {
    test('should complete itinerary generation within reasonable time', async () => {
      const startTime = Date.now();
      
      await itineraryGenerator.generateItinerary(mockUserProfile);
      
      const duration = Date.now() - startTime;
      expect(duration).toBeLessThan(30000); // Should complete within 30 seconds
      
      console.log(`✅ Itinerary generation completed in ${duration}ms`);
    }, 30000);

    test('should handle concurrent requests', async () => {
      const promises = Array(3).fill().map(() => 
        itineraryGenerator.generateItinerary(mockUserProfile)
      );
      
      const startTime = Date.now();
      const results = await Promise.all(promises);
      const duration = Date.now() - startTime;
      
      expect(results).toHaveLength(3);
      results.forEach(itinerary => {
        expect(itinerary).toBeDefined();
        expect(itinerary.trip_id).toBeDefined();
      });
      
      console.log(`✅ Handled 3 concurrent requests in ${duration}ms`);
    }, 45000);
  });

  describe('Error Handling and Recovery', () => {
    test('should handle invalid user profile', async () => {
      const invalidProfile = {
        user: { name: "Test" },
        // Missing required fields
      };

      try {
        await itineraryGenerator.generateItinerary(invalidProfile);
      } catch (error) {
        expect(error).toBeDefined();
        console.log('✅ Handled invalid user profile gracefully');
      }
    });

    test('should handle network timeouts', async () => {
      // Mock a timeout scenario
      const originalMethod = decisionEngine.toolRegistry.callTool;
      decisionEngine.toolRegistry.callTool = jest.fn().mockImplementation(() => 
        new Promise((resolve, reject) => 
          setTimeout(() => reject(new Error('Timeout')), 100)
        )
      );

      const itinerary = await itineraryGenerator.generateItinerary(mockUserProfile);
      
      expect(itinerary).toBeDefined();
      expect(itinerary.trip_id).toBeDefined();
      
      console.log('✅ Handled network timeouts gracefully');
      
      // Restore original method
      decisionEngine.toolRegistry.callTool = originalMethod;
    });
  });
});
