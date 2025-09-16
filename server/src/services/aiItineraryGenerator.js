const { v4: uuidv4 } = require('uuid');
const AIService = require('./ai/aiService');
const placesService = require('./placesService');
const directionsService = require('./directionsService');
const weatherService = require('./weatherService');
const emtService = require('./emtService');
const aiConfig = require('../config/aiConfig');

class AIItineraryGenerator {
  constructor() {
    this.aiService = new AIService();
    this.costEstimates = {
      accommodation: {
        budget: { min: 800, max: 1500 },
        mid: { min: 2000, max: 4000 },
        premium: { min: 5000, max: 10000 }
      },
      food: {
        budget: 300,
        mid: 600,
        comfort: 1000,
        rich_experience: 1500
      },
      transport: {
        budget: 200,
        mid: 500,
        premium: 1000
      },
      experiences: {
        budget: 200,
        mid: 800,
        premium: 2000
      }
    };
  }

  async generateItinerary(userProfile) {
    try {
      console.log(`[AI Generator] Generating AI-powered itinerary for ${userProfile.user.name}`);
      
      // Step 1: Gather context data
      const context = await this.gatherContext(userProfile);
      
      // Step 2: Use AI to generate itinerary
      const aiItinerary = await this.aiService.generateItinerary(userProfile, context);
      
      // Step 3: Post-process and enhance the AI response
      const enhancedItinerary = await this.enhanceItinerary(aiItinerary, userProfile, context);
      
      // Step 4: Add bookable items
      enhancedItinerary.bookable_items = await this.getBookableItems(enhancedItinerary, userProfile);
      
      // Step 5: Final validation and cleanup
      const finalItinerary = this.finalizeItinerary(enhancedItinerary, userProfile);
      
      console.log(`[AI Generator] Itinerary generated successfully with ${finalItinerary.days?.length || 0} days`);
      return finalItinerary;

    } catch (error) {
      console.error('[AI Generator] Error generating itinerary:', error);
      
      // Fallback to heuristic approach if AI fails
      console.log('[AI Generator] Falling back to heuristic approach');
      return await this.generateHeuristicItinerary(userProfile);
    }
  }

  async gatherContext(userProfile) {
    const context = {};

    try {
      // Geocode base location
      const baseLocation = await placesService.geocodeLocation(userProfile.location_base);
      context.baseLocation = baseLocation;

      // Get weather forecast
      const weatherForecast = await weatherService.getWeatherForecast(
        baseLocation.lat, 
        baseLocation.lng, 
        userProfile.travel_dates
      );
      context.weatherData = weatherForecast;

      // Find POIs for each interest
      const allPOIs = [];
      for (const interest of userProfile.interests) {
        const pois = await placesService.findNearbyPlaces(
          baseLocation.lat, 
          baseLocation.lng, 
          interest
        );
        allPOIs.push(...pois.map(poi => ({ ...poi, interest })));
      }
      context.availablePOIs = allPOIs;

      // Get local insights (could be enhanced with more data sources)
      context.localInsights = await this.getLocalInsights(userProfile.location_base);

    } catch (error) {
      console.warn('[AI Generator] Error gathering context:', error.message);
      // Continue with partial context
    }

    return context;
  }

  async enhanceItinerary(aiItinerary, userProfile, context) {
    try {
      // Add missing fields that AI might not have provided
      if (!aiItinerary.trip_id) {
        aiItinerary.trip_id = uuidv4();
      }

      // Ensure proper structure
      if (!aiItinerary.user) {
        aiItinerary.user = userProfile.user;
      }

      // Add weather warnings
      if (context.weatherData) {
        const warnings = weatherService.checkWeatherWarnings(context.weatherData);
        aiItinerary.warnings = warnings.map(w => `weather: ${w.message}`);
      }

      // Add meta information
      aiItinerary.meta = {
        ...aiItinerary.meta,
        generator_version: 'ai-v1',
        ai_backend: 'ai-powered',
        generated_at: new Date().toISOString()
      };

      // Validate and fix any issues
      aiItinerary = this.validateAndFixItinerary(aiItinerary, userProfile);

      return aiItinerary;

    } catch (error) {
      console.warn('[AI Generator] Error enhancing itinerary:', error.message);
      return aiItinerary;
    }
  }

  validateAndFixItinerary(itinerary, userProfile) {
    // Ensure all required fields exist
    if (!itinerary.summary) {
      itinerary.summary = this.generateFallbackSummary(itinerary, userProfile);
    }

    if (!itinerary.days || !Array.isArray(itinerary.days)) {
      itinerary.days = [];
    }

    // Fix any missing fields in days
    itinerary.days.forEach((day, index) => {
      if (!day.date) {
        day.date = userProfile.travel_dates[index] || userProfile.travel_dates[0];
      }
      if (!day.day_index) {
        day.day_index = index + 1;
      }
      if (!day.segments) {
        day.segments = [];
      }
      if (typeof day.daily_cost !== 'number') {
        day.daily_cost = day.segments.reduce((sum, seg) => sum + (seg.estimated_cost || 0), 0);
      }
    });

    // Ensure summary has all required fields
    const summary = itinerary.summary;
    if (!summary.total_cost) {
      summary.total_cost = itinerary.days.reduce((sum, day) => sum + (day.daily_cost || 0), 0);
    }
    if (!summary.currency) {
      summary.currency = userProfile.user.currency;
    }
    if (!summary.duration_days) {
      summary.duration_days = itinerary.days.length;
    }
    if (!summary.main_themes) {
      summary.main_themes = userProfile.interests.slice(0, 3);
    }
    if (!summary.human) {
      summary.human = this.generateHumanSummary(itinerary, userProfile);
    }
    if (!summary.top_3_justifications) {
      summary.top_3_justifications = [
        'AI-powered personalized recommendations',
        'Optimized for your travel style and interests',
        'Weather-aware planning with local insights'
      ];
    }

    return itinerary;
  }

  generateFallbackSummary(itinerary, userProfile) {
    return {
      total_cost: 0,
      currency: userProfile.user.currency,
      duration_days: itinerary.days?.length || 0,
      main_themes: userProfile.interests.slice(0, 3),
      human: `A ${itinerary.days?.length || 0}-day AI-powered trip to ${userProfile.location_base} focusing on ${userProfile.interests.join(', ')}.`,
      top_3_justifications: [
        'AI-powered personalized recommendations',
        'Optimized for your travel style',
        'Weather-aware planning'
      ]
    };
  }

  generateHumanSummary(itinerary, userProfile) {
    const duration = itinerary.days?.length || 0;
    const themes = userProfile.interests.slice(0, 3);
    const cost = itinerary.summary?.total_cost || 0;
    
    return `A ${duration}-day AI-powered ${userProfile.priority.replace('_', ' ')} trip to ${userProfile.location_base} focusing on ${themes.join(', ')}. ` +
      `Total budget: ${userProfile.user.currency} ${userProfile.budget_total.toLocaleString()}, ` +
      `estimated cost: ${userProfile.user.currency} ${cost.toLocaleString()}. ` +
      `Perfect for ${userProfile.user.name} who loves ${themes[0]} and wants a ${userProfile.priority.replace('_', ' ')} experience.`;
  }

  async getLocalInsights(location) {
    // This could be enhanced with more data sources
    // For now, return basic insights
    return {
      best_time_to_visit: 'Morning and evening are ideal',
      local_tips: 'Try local street food and visit during festivals',
      cultural_notes: 'Respect local customs and dress modestly',
      transportation_tips: 'Use local transport for authentic experience'
    };
  }

  async getBookableItems(itinerary, userProfile) {
    try {
      const bookableItems = [];

      // Get accommodation
      const accommodation = await emtService.getInventory(
        'accommodation',
        userProfile.location_base,
        userProfile.travel_dates[0],
        userProfile.travel_dates[userProfile.travel_dates.length - 1]
      );

      if (accommodation.success && accommodation.data.length > 0) {
        const suitableAccommodation = accommodation.data.find(
          item => item.class === userProfile.booking_preferences.accommodation_class
        ) || accommodation.data[0];

        bookableItems.push({
          type: 'accommodation',
          provider: 'EMT',
          inventory_id: suitableAccommodation.inventory_id,
          price: suitableAccommodation.price,
          currency: 'INR',
          cancellable: suitableAccommodation.cancellable,
          book_after_payment: true
        });
      }

      // Get transport
      const transport = await emtService.getInventory(
        'transport',
        userProfile.location_base,
        userProfile.travel_dates[0],
        userProfile.travel_dates[userProfile.travel_dates.length - 1]
      );

      if (transport.success && transport.data.length > 0) {
        const suitableTransport = transport.data.find(
          item => item.type === userProfile.booking_preferences.transport
        ) || transport.data[0];

        bookableItems.push({
          type: 'transport',
          provider: 'EMT',
          inventory_id: suitableTransport.inventory_id,
          price: suitableTransport.price,
          currency: 'INR',
          cancellable: suitableTransport.cancellable,
          book_after_payment: true
        });
      }

      return bookableItems;

    } catch (error) {
      console.warn('[AI Generator] Error getting bookable items:', error.message);
      return [];
    }
  }

  finalizeItinerary(itinerary, userProfile) {
    // Ensure all required fields are present and properly formatted
    const finalItinerary = {
      trip_id: itinerary.trip_id || uuidv4(),
      user: itinerary.user || userProfile.user,
      summary: itinerary.summary || this.generateFallbackSummary(itinerary, userProfile),
      days: itinerary.days || [],
      bookable_items: itinerary.bookable_items || [],
      alternatives: itinerary.alternatives || {},
      warnings: itinerary.warnings || [],
      meta: {
        ...itinerary.meta,
        generator_version: 'ai-v1',
        ai_backend: 'ai-powered',
        generated_at: new Date().toISOString()
      }
    };

    return finalItinerary;
  }

  // Fallback to heuristic approach if AI fails
  async generateHeuristicItinerary(userProfile) {
    console.log('[AI Generator] Using heuristic fallback');
    
    // Import and use the original heuristic generator
    const HeuristicGenerator = require('./itineraryGenerator');
    const generator = new HeuristicGenerator();
    
    const itinerary = await generator.generateItinerary(userProfile);
    
    // Mark as fallback
    itinerary.meta = {
      ...itinerary.meta,
      generator_version: 'heuristic-fallback',
      ai_backend: 'heuristic',
      fallback_reason: 'AI service unavailable'
    };
    
    return itinerary;
  }

  // AI-powered replanning
  async replanItinerary(itinerary, event, userProfile) {
    try {
      console.log(`[AI Generator] AI-powered replanning for event: ${event.type}`);
      
      const replannedItinerary = await this.aiService.replanItinerary(itinerary, event, userProfile);
      
      // Enhance the replanned itinerary
      const enhancedItinerary = await this.enhanceItinerary(replannedItinerary, userProfile, {});
      
      return enhancedItinerary;

    } catch (error) {
      console.error('[AI Generator] Error in AI replanning:', error);
      
      // Fallback to simple heuristic replanning
      return this.heuristicReplan(itinerary, event, userProfile);
    }
  }

  heuristicReplan(itinerary, event, userProfile) {
    // Simple heuristic replanning
    const replannedItinerary = JSON.parse(JSON.stringify(itinerary));
    
    replannedItinerary.warnings = [
      ...(replannedItinerary.warnings || []),
      `Event: ${event.type} - ${event.description || 'No description'} (Heuristic replanning)`
    ];
    
    replannedItinerary.meta = {
      ...replannedItinerary.meta,
      generator_version: 'heuristic-replan',
      ai_backend: 'heuristic',
      replan_reason: event.type
    };
    
    return replannedItinerary;
  }
}

module.exports = AIItineraryGenerator;
