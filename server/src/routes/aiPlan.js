const express = require('express');
const { userProfileSchema } = require('../schemas/validation');
const AIItineraryGenerator = require('../services/aiItineraryGenerator');
const aiConfig = require('../config/aiConfig');

const router = express.Router();

// POST /api/ai/plan - Generate AI-powered itinerary
router.post('/', async (req, res) => {
  try {
    // Validate request body
    const validationResult = userProfileSchema.safeParse(req.body);
    if (!validationResult.success) {
      return res.status(400).json({
        error: 'Invalid request data',
        details: validationResult.error.errors
      });
    }

    const userProfile = validationResult.data;
    
    // Check AI service health
    const healthStatus = aiConfig.getHealthStatus();
    if (healthStatus.status !== 'healthy') {
      return res.status(503).json({
        error: 'AI service unavailable',
        details: healthStatus.errors,
        fallback_available: true
      });
    }

    // Generate AI-powered itinerary
    const generator = new AIItineraryGenerator();
    const itinerary = await generator.generateItinerary(userProfile);
    
    res.json({
      success: true,
      data: itinerary,
      ai_metadata: {
        backend: itinerary.meta?.ai_backend || 'unknown',
        generator_version: itinerary.meta?.generator_version || 'unknown',
        generated_at: itinerary.meta?.generated_at
      }
    });

  } catch (error) {
    console.error('AI Plan generation error:', error);
    res.status(500).json({
      error: 'Failed to generate AI itinerary',
      message: error.message,
      fallback_available: true
    });
  }
});

// POST /api/ai/plan/replan - AI-powered replanning
router.post('/replan', async (req, res) => {
  try {
    const { trip_id, event_type, event_data } = req.body;

    if (!trip_id || !event_type) {
      return res.status(400).json({
        error: 'Missing required fields: trip_id, event_type'
      });
    }

    // For demo purposes, we'll use a mock itinerary
    // In production, you would fetch the original itinerary from database
    const mockItinerary = {
      trip_id: trip_id,
      user: { name: "Demo User", language: "en", currency: "INR" },
      summary: {
        total_cost: 15000,
        currency: "INR",
        duration_days: 3,
        main_themes: ["heritage", "food"],
        human: "AI-powered itinerary with real-time adaptation",
        top_3_justifications: [
          "AI-optimized for your preferences",
          "Real-time event adaptation",
          "Personalized local insights"
        ]
      },
      days: [
        {
          date: "2025-10-01",
          day_index: 1,
          segments: [
            {
              time_start: "10:00",
              time_end: "12:00",
              type: "visit",
              title: "AI-Recommended Activity",
              place_id: "ai_place_1",
              address: "AI-Selected Location",
              estimated_cost: 500,
              notes: "AI-optimized based on your preferences and real-time conditions",
              booking_reference: null
            }
          ],
          daily_cost: 500,
          hidden_gem: "AI-discovered hidden gem based on local insights"
        }
      ],
      bookable_items: [],
      alternatives: {},
      warnings: [`AI Event: ${event_type} - ${event_data?.description || 'No description'}`],
      meta: {
        token_usage_estimate: 0,
        generator_version: 'ai-v1-replan'
      }
    };

    const mockUserProfile = {
      user: { name: "Demo User", language: "en", currency: "INR" },
      interests: ["heritage", "food"],
      priority: "rich_experience",
      mobility: "none"
    };

    // Use AI service for replanning
    const generator = new AIItineraryGenerator();
    const replannedItinerary = await generator.replanItinerary(
      mockItinerary, 
      { type: event_type, ...event_data }, 
      mockUserProfile
    );

    res.json({
      success: true,
      data: replannedItinerary,
      ai_metadata: {
        backend: replannedItinerary.meta?.ai_backend || 'unknown',
        generator_version: replannedItinerary.meta?.generator_version || 'unknown',
        replan_reason: event_type
      }
    });

  } catch (error) {
    console.error('AI Replan error:', error);
    res.status(500).json({
      error: 'Failed to replan itinerary',
      message: error.message
    });
  }
});

// GET /api/ai/health - AI service health check
router.get('/health', async (req, res) => {
  try {
    const healthStatus = aiConfig.getHealthStatus();
    const availableBackends = aiConfig.getAvailableBackends();
    
    res.json({
      success: true,
      health: healthStatus,
      available_backends: availableBackends,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Health check failed',
      message: error.message
    });
  }
});

// GET /api/ai/backends - List available AI backends
router.get('/backends', async (req, res) => {
  try {
    const backends = aiConfig.getAvailableBackends();
    const costEstimates = aiConfig.getCostEstimates(1000); // Example for 1000 tokens
    
    res.json({
      success: true,
      backends: backends.map(backend => ({
        name: backend.name,
        priority: backend.priority,
        cost_estimate: costEstimates[backend.name] || null
      })),
      default_backend: aiConfig.getDefaultBackend(),
      fallback_backend: aiConfig.getFallbackBackend()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to get backend information',
      message: error.message
    });
  }
});

// POST /api/ai/switch-backend - Switch AI backend at runtime
router.post('/switch-backend', async (req, res) => {
  try {
    const { backend } = req.body;
    
    if (!backend) {
      return res.status(400).json({
        error: 'Backend name is required'
      });
    }

    if (!aiConfig.isBackendAvailable(backend)) {
      return res.status(400).json({
        error: `Backend ${backend} is not available`
      });
    }

    aiConfig.switchBackend(backend);
    
    res.json({
      success: true,
      message: `Switched to ${backend} backend`,
      current_backend: backend
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'Failed to switch backend',
      message: error.message
    });
  }
});

// POST /api/ai/test - Test AI service
router.post('/test', async (req, res) => {
  try {
    const testAI = require('../services/ai/test-ai');
    await testAI();
    
    res.json({
      success: true,
      message: 'AI service test completed successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: 'AI service test failed',
      message: error.message
    });
  }
});

module.exports = router;
