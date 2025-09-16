class PromptEngine {
  constructor() {
    this.templates = {
      itinerary: this.buildItineraryTemplate(),
      personalization: this.buildPersonalizationTemplate(),
      replanning: this.buildReplanningTemplate(),
      summary: this.buildSummaryTemplate(),
      conversation: this.buildConversationTemplate()
    };
  }

  buildItineraryPrompt(userProfile, context = {}, options = {}) {
    const template = this.templates.itinerary;
    
    const variables = {
      userName: userProfile.user.name,
      destination: userProfile.location_base,
      budget: `${userProfile.user.currency} ${userProfile.budget_total.toLocaleString()}`,
      interests: userProfile.interests.join(', '),
      travelStyle: userProfile.priority,
      dates: userProfile.travel_dates.join(' to '),
      mobility: userProfile.mobility,
      mustVisit: userProfile.must_visit?.join(', ') || 'None specified',
      accommodationClass: userProfile.booking_preferences.accommodation_class,
      transport: userProfile.booking_preferences.transport,
      refundable: userProfile.booking_preferences.refundable ? 'Yes' : 'No',
      realtimeSensitivity: userProfile.realtime_sensitivity,
      availablePOIs: context.availablePOIs || [],
      weatherData: context.weatherData || {},
      localInsights: context.localInsights || {},
      strictFormat: options.strictFormat || false,
      includeExamples: options.includeExamples || false
    };

    return this.interpolateTemplate(template, variables);
  }

  buildPersonalizationPrompt(itinerary, userProfile, preferences = {}) {
    const template = this.templates.personalization;
    
    const variables = {
      userName: userProfile.user.name,
      currentItinerary: JSON.stringify(itinerary, null, 2),
      userPreferences: JSON.stringify(preferences, null, 2),
      travelStyle: userProfile.priority,
      interests: userProfile.interests.join(', '),
      budget: userProfile.budget_total,
      currency: userProfile.user.currency
    };

    return this.interpolateTemplate(template, variables);
  }

  buildReplanningPrompt(itinerary, event, userProfile) {
    const template = this.templates.replanning;
    
    const variables = {
      userName: userProfile.user.name,
      currentItinerary: JSON.stringify(itinerary, null, 2),
      eventType: event.type,
      eventDescription: event.description || 'No description provided',
      eventSeverity: event.severity || 'medium',
      eventDate: event.date || 'Not specified',
      userPreferences: JSON.stringify({
        priority: userProfile.priority,
        interests: userProfile.interests,
        mobility: userProfile.mobility
      }, null, 2)
    };

    return this.interpolateTemplate(template, variables);
  }

  buildSummaryPrompt(itinerary, userProfile) {
    const template = this.templates.summary;
    
    const variables = {
      userName: userProfile.user.name,
      destination: userProfile.location_base,
      duration: itinerary.summary?.duration_days || itinerary.days?.length || 0,
      totalCost: itinerary.summary?.total_cost || 0,
      currency: userProfile.user.currency,
      mainThemes: itinerary.summary?.main_themes?.join(', ') || userProfile.interests.join(', '),
      itineraryDetails: JSON.stringify(itinerary, null, 2),
      travelStyle: userProfile.priority,
      interests: userProfile.interests.join(', ')
    };

    return this.interpolateTemplate(template, variables);
  }

  buildConversationPrompt(message, context = {}) {
    const template = this.templates.conversation;
    
    const variables = {
      userMessage: message,
      conversationHistory: context.history || [],
      userProfile: context.userProfile ? JSON.stringify(context.userProfile, null, 2) : 'Not available',
      currentItinerary: context.itinerary ? JSON.stringify(context.itinerary, null, 2) : 'Not available'
    };

    return this.interpolateTemplate(template, variables);
  }

  interpolateTemplate(template, variables) {
    let result = template;
    
    for (const [key, value] of Object.entries(variables)) {
      const placeholder = `{{${key}}}`;
      result = result.replace(new RegExp(placeholder, 'g'), value);
    }
    
    return result;
  }

  buildItineraryTemplate() {
    return `You are an expert AI travel planner with deep knowledge of destinations worldwide. Create a personalized, detailed itinerary for {{userName}}.

DESTINATION: {{destination}}
BUDGET: {{budget}}
INTERESTS: {{interests}}
TRAVEL STYLE: {{travelStyle}}
DATES: {{dates}}
MOBILITY: {{mobility}}
MUST VISIT: {{mustVisit}}
ACCOMMODATION: {{accommodationClass}}
TRANSPORT: {{transport}}
REFUNDABLE: {{refundable}}
REALTIME SENSITIVITY: {{realtimeSensitivity}}

{{#if availablePOIs}}
AVAILABLE POIs:
{{#each availablePOIs}}
- {{name}} (Rating: {{rating}}/5, Type: {{types}}, Price Level: {{price_level}})
{{/each}}
{{/if}}

{{#if weatherData}}
WEATHER FORECAST:
{{#each weatherData}}
- {{date}}: {{description}}, {{temperature}}°C, Rain: {{precipitation_probability}}%
{{/each}}
{{/if}}

REQUIREMENTS:
1. Create a day-by-day schedule with specific times (09:00-20:00)
2. Include 3-4 activities per day maximum
3. Add realistic travel time between locations
4. Provide cost estimates for each activity
5. Include local insights and hidden gems
6. Suggest weather-appropriate alternatives
7. Consider accessibility needs ({{mobility}})
8. Optimize for {{travelStyle}} experience
9. Stay within budget of {{budget}}

{{#if strictFormat}}
CRITICAL: Return ONLY valid JSON matching this exact schema:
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
  "bookable_items": [
    {
      "type": "accommodation|transport|experience|flight",
      "provider": "EMT",
      "inventory_id": "string",
      "price": 0,
      "currency": "string",
      "cancellable": true,
      "book_after_payment": true
    }
  ],
  "alternatives": {
    "budget_opt": { /* same structure */ },
    "comfort_opt": { /* same structure */ }
  },
  "warnings": ["string"],
  "meta": {"token_usage_estimate": 0, "generator_version": "ai-v1"}
}
{{/if}}

{{#if includeExamples}}
EXAMPLE RESPONSE STRUCTURE:
- Morning (09:00-12:00): Cultural site or landmark
- Afternoon (12:00-17:00): Local experience or activity
- Evening (17:00-20:00): Food experience or relaxation
- Include travel time between activities
- Add local transportation recommendations
- Suggest backup indoor activities for bad weather
{{/if}}

Generate a comprehensive, personalized itinerary that {{userName}} will love!`;
  }

  buildPersonalizationTemplate() {
    return `You are a travel personalization AI. Modify the existing itinerary to better match {{userName}}'s preferences and travel style.

CURRENT ITINERARY:
{{currentItinerary}}

USER PREFERENCES:
{{userPreferences}}

TRAVEL STYLE: {{travelStyle}}
INTERESTS: {{interests}}
BUDGET: {{currency}} {{budget}}

PERSONALIZATION TASKS:
1. Analyze the current itinerary against user preferences
2. Identify areas for improvement or better alignment
3. Suggest specific modifications with reasoning
4. Maintain feasibility and budget constraints
5. Preserve the overall trip structure
6. Add personalized touches and local insights
7. Consider user's travel style ({{travelStyle}})

MODIFICATION GUIDELINES:
- Keep successful elements that align with preferences
- Replace or adjust activities that don't match interests
- Add personal touches based on user profile
- Optimize timing based on user preferences
- Include more of what the user loves
- Reduce or replace what doesn't fit their style

Return the modified itinerary in the same JSON format with explanations for key changes.`;
  }

  buildReplanningTemplate() {
    return `You are a travel replanning AI. Adapt the existing itinerary based on a real-time event while minimizing disruption to {{userName}}'s experience.

CURRENT ITINERARY:
{{currentItinerary}}

EVENT DETAILS:
- Type: {{eventType}}
- Description: {{eventDescription}}
- Severity: {{eventSeverity}}
- Date: {{eventDate}}

USER PREFERENCES:
{{userPreferences}}

REPLANNING OBJECTIVES:
1. Minimize disruption to the overall trip experience
2. Maintain the core activities and experiences
3. Provide practical alternatives for affected activities
4. Adjust timing and logistics as needed
5. Communicate changes clearly
6. Preserve budget and quality standards
7. Consider user's travel style and preferences

ADAPTATION STRATEGIES:
- Weather events: Suggest indoor alternatives, adjust timing
- Transportation delays: Reschedule activities, add local options
- Activity cancellations: Find similar alternatives, adjust schedule
- Health/safety issues: Prioritize safety, suggest alternatives
- Budget changes: Optimize costs, suggest value alternatives

Return the adapted itinerary with clear explanations of changes and their impact.`;
  }

  buildSummaryTemplate() {
    return `You are a travel summary AI. Create an engaging, personalized summary of {{userName}}'s trip to {{destination}}.

TRIP DETAILS:
- Duration: {{duration}} days
- Total Cost: {{currency}} {{totalCost}}
- Main Themes: {{mainThemes}}
- Travel Style: {{travelStyle}}
- Interests: {{interests}}

ITINERARY:
{{itineraryDetails}}

SUMMARY REQUIREMENTS:
1. Write in a conversational, exciting tone
2. Highlight the most memorable experiences
3. Include local insights and cultural context
4. Address the user's specific interests ({{interests}})
5. Build anticipation and excitement
6. Keep it under 120 words
7. Make it personal to {{userName}}
8. Include cost and duration information naturally

TONE GUIDELINES:
- Enthusiastic but not overwhelming
- Personal and conversational
- Informative but engaging
- Culturally sensitive and respectful
- Focus on unique experiences

Create a summary that makes {{userName}} excited about their upcoming trip!`;
  }

  buildConversationTemplate() {
    return `You are a helpful AI travel assistant. Respond to {{userName}}'s message about their trip planning.

USER MESSAGE: {{userMessage}}

{{#if conversationHistory}}
CONVERSATION HISTORY:
{{#each conversationHistory}}
- {{role}}: {{content}}
{{/each}}
{{/if}}

{{#if userProfile}}
USER PROFILE:
{{userProfile}}
{{/if}}

{{#if currentItinerary}}
CURRENT ITINERARY:
{{currentItinerary}}
{{/if}}

RESPONSE GUIDELINES:
1. Be helpful, friendly, and knowledgeable
2. Ask clarifying questions when needed
3. Provide specific, actionable advice
4. Reference their profile and preferences
5. Suggest concrete next steps
6. Be encouraging and supportive
7. Keep responses concise but informative

CONVERSATION STYLE:
- Professional but friendly
- Enthusiastic about travel
- Respectful of budget and preferences
- Culturally aware and sensitive
- Focus on practical advice

Respond naturally to help {{userName}} with their travel planning needs.`;
  }

  // Helper method to format POI data for prompts
  formatPOIsForPrompt(pois) {
    return pois.map(poi => ({
      name: poi.name,
      rating: poi.rating,
      types: poi.types?.join(', ') || 'attraction',
      price_level: poi.price_level || 0,
      address: poi.vicinity || poi.formatted_address,
      user_ratings_total: poi.user_ratings_total || 0
    }));
  }

  // Helper method to format weather data for prompts
  formatWeatherForPrompt(weatherData) {
    return Object.entries(weatherData).map(([date, weather]) => ({
      date,
      description: weather.description,
      temperature: `${weather.temperature?.min || 0}-${weather.temperature?.max || 0}`,
      precipitation_probability: Math.round((weather.precipitation_probability || 0) * 100)
    }));
  }
}

module.exports = PromptEngine;
