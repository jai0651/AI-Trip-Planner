const { v4: uuidv4 } = require('uuid');
const LLMDecisionEngine = require('./mcp/LLMDecisionEngine');

class MCPItineraryGenerator {
  constructor() {
    this.decisionEngine = new LLMDecisionEngine();
  }

  async generateItinerary(userProfile, roomId = 'default') {
    try {
      console.log(`[MCP Generator] Starting MCP-based itinerary generation for ${userProfile.user.name}`);
      
      // Use the LLM Decision Engine to intelligently gather information and generate itinerary
      const itinerary = await this.decisionEngine.generateItinerary(userProfile, roomId);
      
      // Post-process the itinerary to ensure it meets our standards
      const enhancedItinerary = await this.enhanceItinerary(itinerary, userProfile);
      
      console.log(`[MCP Generator] Successfully generated itinerary with ${enhancedItinerary.days?.length || 0} days`);
    return enhancedItinerary;

  } catch (error) {
    console.error('[MCP Generator] Error generating itinerary:', error);
    
    // Fallback to a simple itinerary if MCP approach fails
    console.log('[MCP Generator] Falling back to simple itinerary generation');
    return await this.generateFallbackItinerary(userProfile);
  }
}

  async generateFallbackItinerary(userProfile) {
    console.log('[MCP Generator] Generating fallback itinerary');
    
    const { v4: uuidv4 } = require('uuid');
    const tripId = uuidv4();
    
    // Create a simple fallback itinerary
    const itinerary = {
      trip_id: tripId,
      user: userProfile.user,
      location: userProfile.location_base,
      duration_days: userProfile.travel_dates.length,
      summary: {
        total_cost: userProfile.budget_total,
        currency: userProfile.user.currency,
        duration_days: userProfile.travel_dates.length,
        main_themes: userProfile.interests,
        human: "A basic itinerary generated as fallback when AI planning failed.",
        top_3_justifications: [
          "Fallback generation due to AI service issues",
          "Basic structure based on your preferences",
          "Ready for manual customization"
        ]
      },
      days: userProfile.travel_dates.map((date, index) => ({
        date: date,
        day_number: index + 1,
        activities: [
          {
            time: "09:00",
            name: `Day ${index + 1} Activity`,
            description: `Explore ${userProfile.location_base}`,
            duration: "2-3 hours",
            cost: { amount: 500, currency: userProfile.user.currency }
          },
          {
            time: "14:00",
            name: "Lunch",
            description: "Local cuisine experience",
            duration: "1 hour",
            cost: { amount: 300, currency: userProfile.user.currency }
          },
          {
            time: "16:00",
            name: "Evening Activity",
            description: "Cultural exploration",
            duration: "2 hours",
            cost: { amount: 400, currency: userProfile.user.currency }
          }
        ]
      })),
      bookable_items: [],
      alternatives: {},
      warnings: [
        "This is a fallback itinerary generated due to AI service issues",
        "Please review and customize activities based on your preferences",
        "Consider checking local attractions and opening hours"
      ],
      meta: {
        token_usage_estimate: 0,
        generator_version: 'mcp-fallback-v1',
        generated_at: new Date().toISOString(),
        fallback_reason: 'AI service unavailable'
      }
    };
    
    return itinerary;
  }

  async enhanceItinerary(itinerary, userProfile) {
    // Add any post-processing enhancements
    if (!itinerary.trip_id) {
      itinerary.trip_id = uuidv4();
    }

    // Ensure all required fields are present
    if (!itinerary.meta) {
      itinerary.meta = {
        token_usage_estimate: 0,
        generator_version: 'mcp-ai-v1'
      };
    }

    // Add bookable items if not present
    if (!itinerary.bookable_items) {
      itinerary.bookable_items = await this.getBookableItems(itinerary, userProfile);
    }

    // Add warnings if not present
    if (!itinerary.warnings) {
      itinerary.warnings = [];
    }

    return itinerary;
  }

  async getBookableItems(itinerary, userProfile) {
    // Simple bookable items generation
    // In a full implementation, this would use the booking tools
    const bookableItems = [];

    // Add accommodation
    bookableItems.push({
      type: 'accommodation',
      provider: 'EMT',
      inventory_id: 'EMT-ACC-002',
      price: 3500,
      currency: userProfile.user.currency,
      cancellable: true,
      book_after_payment: true
    });

    // Add transport
    bookableItems.push({
      type: 'transport',
      provider: 'EMT',
      inventory_id: 'EMT-TRANS-001',
      price: 800,
      currency: userProfile.user.currency,
      cancellable: true,
      book_after_payment: true
    });

    return bookableItems;
  }

}

module.exports = MCPItineraryGenerator;
