const express = require('express');
const { userProfileSchema } = require('../schemas/validation');
const itineraryGenerator = require('../services/itineraryGenerator');

const router = express.Router();

// POST /api/plan - Generate itinerary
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
    
    // Generate itinerary
    const itinerary = await itineraryGenerator.generateItinerary(userProfile);
    
    res.json({
      success: true,
      data: itinerary
    });

  } catch (error) {
    console.error('Plan generation error:', error);
    res.status(500).json({
      error: 'Failed to generate itinerary',
      message: error.message
    });
  }
});

// POST /api/plan/replan - Replan based on events
router.post('/replan', async (req, res) => {
  try {
    const { trip_id, event_type, event_data } = req.body;

    if (!trip_id || !event_type) {
      return res.status(400).json({
        error: 'Missing required fields: trip_id, event_type'
      });
    }

    // For demo purposes, we'll generate a new itinerary with modifications
    // In production, you would fetch the original itinerary and modify it
    const modifiedItinerary = {
      trip_id: trip_id,
      user: { name: "Demo User", language: "en", currency: "INR" },
      summary: {
        total_cost: 15000,
        currency: "INR",
        duration_days: 3,
        main_themes: ["heritage", "food"],
        human: "Modified itinerary due to " + event_type + ". Adjusted schedule to accommodate changes.",
        top_3_justifications: [
          "Updated based on real-time event",
          "Maintained core experiences",
          "Optimized for new constraints"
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
              title: "Updated Activity",
              place_id: "updated_place_1",
              address: "Updated Location",
              estimated_cost: 500,
              notes: "Modified due to " + event_type,
              booking_reference: null
            }
          ],
          daily_cost: 500,
          hidden_gem: "Updated hidden gem suggestion"
        }
      ],
      bookable_items: [],
      alternatives: {},
      warnings: [`Event: ${event_type} - ${event_data?.description || 'No description'}`],
      meta: {
        token_usage_estimate: 0,
        generator_version: 'heuristic-v1-replan'
      }
    };

    res.json({
      success: true,
      data: modifiedItinerary
    });

  } catch (error) {
    console.error('Replan error:', error);
    res.status(500).json({
      error: 'Failed to replan itinerary',
      message: error.message
    });
  }
});

module.exports = router;
