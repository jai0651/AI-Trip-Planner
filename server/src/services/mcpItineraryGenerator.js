const { v4: uuidv4 } = require('uuid');
const LLMDecisionEngine = require('./mcp/LLMDecisionEngine');

class MCPItineraryGenerator {
  constructor() {
    this.decisionEngine = new LLMDecisionEngine();
  }

  async generateItinerary(userProfile) {
    try {
      console.log(`[MCP Generator] Starting MCP-based itinerary generation for ${userProfile.user.name}`);
      
      // Use the LLM Decision Engine to intelligently gather information and generate itinerary
      const itinerary = await this.decisionEngine.generateItinerary(userProfile);
      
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

  async generateFallbackItinerary(userProfile) {
    // Simple fallback itinerary when MCP approach fails
    const days = [];
    const duration = userProfile.travel_dates.length;

    for (let i = 0; i < duration; i++) {
      const date = userProfile.travel_dates[i];
      const dayIndex = i + 1;

      const segments = [
        {
          time_start: '09:00',
          time_end: '12:00',
          type: 'visit',
          title: `${userProfile.interests[0] || 'Heritage'} Site Visit`,
          place_id: `fallback_${i}_1`,
          address: 'City Center',
          estimated_cost: 500,
          notes: 'Explore local attractions',
          booking_reference: null
        },
        {
          time_start: '12:00',
          time_end: '13:00',
          type: 'food',
          title: 'Lunch',
          place_id: null,
          address: 'Local Restaurant',
          estimated_cost: 300,
          notes: 'Local cuisine experience',
          booking_reference: null
        },
        {
          time_start: '14:00',
          time_end: '17:00',
          type: 'visit',
          title: 'Cultural Experience',
          place_id: `fallback_${i}_2`,
          address: 'Cultural District',
          estimated_cost: 400,
          notes: 'Immerse in local culture',
          booking_reference: null
        },
        {
          time_start: '19:00',
          time_end: '20:00',
          type: 'food',
          title: 'Dinner',
          place_id: null,
          address: 'Local Restaurant',
          estimated_cost: 500,
          notes: 'Traditional dinner',
          booking_reference: null
        }
      ];

      days.push({
        date: date,
        day_index: dayIndex,
        segments: segments,
        daily_cost: segments.reduce((sum, seg) => sum + seg.estimated_cost, 0),
        hidden_gem: 'Explore local markets and street food'
      });
    }

    const totalCost = days.reduce((sum, day) => sum + day.daily_cost, 0);

    return {
      trip_id: uuidv4(),
      user: userProfile.user,
      summary: {
        total_cost: totalCost,
        currency: userProfile.user.currency,
        duration_days: duration,
        main_themes: userProfile.interests.slice(0, 3),
        human: `A ${duration}-day ${userProfile.priority.replace('_', ' ')} trip to ${userProfile.location_base} focusing on ${userProfile.interests.join(', ')}. Total estimated cost: ${userProfile.user.currency} ${totalCost.toLocaleString()}.`,
        top_3_justifications: [
          'Curated experiences based on your interests',
          'Optimized for your travel style and budget',
          'Includes local insights and hidden gems'
        ]
      },
      days: days,
      bookable_items: await this.getBookableItems({ days }, userProfile),
      alternatives: {},
      warnings: ['Generated using fallback method - consider upgrading for more personalized experience'],
      meta: {
        token_usage_estimate: 0,
        generator_version: 'mcp-fallback-v1'
      }
    };
  }
}

module.exports = MCPItineraryGenerator;
