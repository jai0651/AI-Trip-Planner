const BaseTool = require('./BaseTool');

class PersonalizationTools extends BaseTool {
  constructor() {
    super();
  }

  getAvailableMethods() {
    return [
      'analyze_user_preferences',
      'get_local_insights',
      'find_hidden_gems'
    ];
  }

  getMethodDescription(method) {
    const descriptions = {
      'analyze_user_preferences': 'Analyze user preferences and suggest personalized recommendations',
      'get_local_insights': 'Get local cultural insights and recommendations',
      'find_hidden_gems': 'Find off-the-beaten-path places and experiences'
    };
    return descriptions[method] || 'Personalization tool method';
  }

  getMethodParameters(method) {
    const parameters = {
      'analyze_user_preferences': {
        user_profile: { type: 'object', required: true, description: 'User profile object' },
        previous_trips: { type: 'array', required: false, description: 'Array of previous trip data' }
      },
      'get_local_insights': {
        location: { type: 'string', required: true, description: 'Location to get insights for' },
        interests: { type: 'array', required: false, description: 'User interests' }
      },
      'find_hidden_gems': {
        location: { type: 'string', required: true, description: 'Location to search in' },
        interests: { type: 'array', required: false, description: 'User interests' },
        budget_level: { type: 'string', required: false, description: 'Budget level (budget, mid, premium)' }
      }
    };
    return parameters[method] || {};
  }

  async analyze_user_preferences(parameters) {
    try {
      this.validateParameters(parameters, ['user_profile']);
      
      const { user_profile, previous_trips = [] } = parameters;
      
      const analysis = {
        travel_style: this.analyzeTravelStyle(user_profile),
        budget_preferences: this.analyzeBudgetPreferences(user_profile),
        activity_preferences: this.analyzeActivityPreferences(user_profile),
        accommodation_preferences: this.analyzeAccommodationPreferences(user_profile),
        transport_preferences: this.analyzeTransportPreferences(user_profile),
        recommendations: this.generatePersonalizedRecommendations(user_profile, previous_trips)
      };
      
      return this.formatResponse({
        user_profile: user_profile,
        analysis: analysis,
        confidence_score: this.calculateConfidenceScore(user_profile, previous_trips)
      }, true, `Analyzed preferences for ${user_profile.user.name}`);
      
    } catch (error) {
      return this.handleError(error, 'analyze_user_preferences');
    }
  }

  async get_local_insights(parameters) {
    try {
      this.validateParameters(parameters, ['location']);
      
      const { location, interests = [] } = parameters;
      
      const insights = {
        cultural_tips: this.getCulturalTips(location),
        local_customs: this.getLocalCustoms(location),
        best_times: this.getBestTimes(location),
        local_food: this.getLocalFoodRecommendations(location),
        transportation_tips: this.getTransportationTips(location),
        safety_tips: this.getSafetyTips(location),
        language_tips: this.getLanguageTips(location),
        money_tips: this.getMoneyTips(location)
      };
      
      return this.formatResponse({
        location: location,
        interests: interests,
        insights: insights
      }, true, `Retrieved local insights for ${location}`);
      
    } catch (error) {
      return this.handleError(error, 'get_local_insights');
    }
  }

  async find_hidden_gems(parameters) {
    try {
      this.validateParameters(parameters, ['location']);
      
      const { location, interests = [], budget_level = 'mid' } = parameters;
      
      const hiddenGems = this.generateHiddenGems(location, interests, budget_level);
      
      return this.formatResponse({
        location: location,
        interests: interests,
        budget_level: budget_level,
        hidden_gems: hiddenGems,
        total_found: hiddenGems.length
      }, true, `Found ${hiddenGems.length} hidden gems in ${location}`);
      
    } catch (error) {
      return this.handleError(error, 'find_hidden_gems');
    }
  }

  // Helper methods
  analyzeTravelStyle(userProfile) {
    const style = {
      pace: userProfile.priority === 'min_cost' ? 'fast' : 
            userProfile.priority === 'comfort' ? 'moderate' : 'leisurely',
      group_size: 'solo', // Default, could be inferred from profile
      adventure_level: userProfile.interests.includes('adventure') ? 'high' : 'low',
      cultural_interest: userProfile.interests.includes('heritage') || userProfile.interests.includes('culture') ? 'high' : 'medium'
    };
    return style;
  }

  analyzeBudgetPreferences(userProfile) {
    return {
      budget_level: userProfile.priority,
      accommodation_class: userProfile.booking_preferences.accommodation_class,
      transport_preference: userProfile.booking_preferences.transport,
      refundable_preference: userProfile.booking_preferences.refundable,
      budget_utilization: 'moderate' // Could be calculated from previous trips
    };
  }

  analyzeActivityPreferences(userProfile) {
    return {
      primary_interests: userProfile.interests,
      must_visit: userProfile.must_visit || [],
      mobility_considerations: userProfile.mobility,
      realtime_sensitivity: userProfile.realtime_sensitivity
    };
  }

  analyzeAccommodationPreferences(userProfile) {
    return {
      class_preference: userProfile.booking_preferences.accommodation_class,
      refundable_preference: userProfile.booking_preferences.refundable,
      location_preference: 'central' // Could be inferred
    };
  }

  analyzeTransportPreferences(userProfile) {
    return {
      preferred_mode: userProfile.booking_preferences.transport,
      budget_conscious: userProfile.priority === 'min_cost',
      flexibility: userProfile.realtime_sensitivity === 'low'
    };
  }

  generatePersonalizedRecommendations(userProfile, previousTrips) {
    const recommendations = [];
    
    if (userProfile.interests.includes('heritage')) {
      recommendations.push('Consider visiting local museums and historical sites early in the morning to avoid crowds');
    }
    
    if (userProfile.interests.includes('food')) {
      recommendations.push('Try local street food markets for authentic culinary experiences');
    }
    
    if (userProfile.priority === 'rich_experience') {
      recommendations.push('Consider booking guided tours for deeper cultural insights');
    }
    
    if (userProfile.mobility === 'wheelchair') {
      recommendations.push('Research accessibility features at planned locations');
    }
    
    return recommendations;
  }

  calculateConfidenceScore(userProfile, previousTrips) {
    let score = 0.5; // Base score
    
    if (userProfile.interests.length > 2) score += 0.1;
    if (userProfile.must_visit && userProfile.must_visit.length > 0) score += 0.1;
    if (previousTrips.length > 0) score += 0.2;
    if (userProfile.booking_preferences) score += 0.1;
    
    return Math.min(1.0, score);
  }

  getCulturalTips(location) {
    const tips = {
      'varanasi': [
        'Dress modestly when visiting temples',
        'Remove shoes before entering religious sites',
        'Respect local customs and traditions'
      ],
      'delhi': [
        'Bargain at local markets',
        'Try street food but be cautious of hygiene',
        'Use metro for efficient transportation'
      ],
      'mumbai': [
        'Be prepared for crowds and traffic',
        'Try local street food like vada pav',
        'Visit during festivals for cultural experiences'
      ]
    };
    
    return tips[location.toLowerCase()] || [
      'Respect local customs and traditions',
      'Learn basic local phrases',
      'Be mindful of cultural sensitivities'
    ];
  }

  getLocalCustoms(location) {
    return {
      'varanasi': {
        greeting: 'Namaste with folded hands',
        dress_code: 'Modest clothing, cover shoulders and knees',
        dining: 'Eat with right hand, remove shoes before entering'
      },
      'delhi': {
        greeting: 'Namaste or handshake',
        dress_code: 'Comfortable clothing, modest for religious sites',
        dining: 'Mix of traditional and modern dining customs'
      }
    }[location.toLowerCase()] || {
      greeting: 'Respectful greeting',
      dress_code: 'Appropriate for the location',
      dining: 'Follow local dining customs'
    };
  }

  getBestTimes(location) {
    return {
      'varanasi': {
        best_months: 'October to March',
        best_time_of_day: 'Early morning for ghats, evening for aarti',
        avoid: 'Monsoon season (June-September)'
      },
      'delhi': {
        best_months: 'October to March',
        best_time_of_day: 'Early morning and evening',
        avoid: 'Peak summer (April-June)'
      }
    }[location.toLowerCase()] || {
      best_months: 'Check local weather patterns',
      best_time_of_day: 'Early morning and evening',
      avoid: 'Extreme weather seasons'
    };
  }

  getLocalFoodRecommendations(location) {
    const foodRecs = {
      'varanasi': [
        'Try lassi at Blue Lassi',
        'Sample street food at Kashi Chaat Bhandar',
        'Experience traditional thali at local restaurants'
      ],
      'delhi': [
        'Visit Chandni Chowk for street food',
        'Try parathas at Paranthe Wali Gali',
        'Sample kebabs at Karim\'s'
      ]
    };
    
    return foodRecs[location.toLowerCase()] || [
      'Try local street food',
      'Visit local markets',
      'Ask locals for recommendations'
    ];
  }

  getTransportationTips(location) {
    return {
      'varanasi': [
        'Use cycle rickshaws for short distances',
        'Walk in the old city areas',
        'Avoid driving in narrow lanes'
      ],
      'delhi': [
        'Use metro for long distances',
        'Auto-rickshaws for short trips',
        'Pre-book airport transfers'
      ]
    }[location.toLowerCase()] || [
      'Use public transportation when possible',
      'Walk to explore local areas',
      'Pre-book long-distance travel'
    ];
  }

  getSafetyTips(location) {
    return [
      'Keep important documents safe',
      'Be aware of your surroundings',
      'Use reputable transportation services',
      'Keep emergency contacts handy'
    ];
  }

  getLanguageTips(location) {
    return {
      'varanasi': {
        primary_language: 'Hindi',
        useful_phrases: ['Namaste', 'Dhanyawad (Thank you)', 'Kitna paisa (How much)'],
        english_availability: 'Limited in old areas'
      },
      'delhi': {
        primary_language: 'Hindi',
        useful_phrases: ['Namaste', 'Dhanyawad', 'Kya haal hai (How are you)'],
        english_availability: 'Good in tourist areas'
      }
    }[location.toLowerCase()] || {
      primary_language: 'Local language',
      useful_phrases: ['Hello', 'Thank you', 'How much'],
      english_availability: 'Varies by location'
    };
  }

  getMoneyTips(location) {
    return [
      'Carry small denominations for local purchases',
      'Use ATMs in safe locations',
      'Keep some cash for emergencies',
      'Inform your bank about travel plans'
    ];
  }

  generateHiddenGems(location, interests, budgetLevel) {
    const gems = [];
    
    if (interests.includes('heritage')) {
      gems.push({
        name: 'Hidden Temple Complex',
        type: 'heritage',
        description: 'Lesser-known temple with beautiful architecture',
        cost: budgetLevel === 'budget' ? 50 : 200,
        time_needed: '1-2 hours',
        local_tip: 'Visit during early morning for peaceful experience'
      });
    }
    
    if (interests.includes('food')) {
      gems.push({
        name: 'Local Family Restaurant',
        type: 'food',
        description: 'Family-run restaurant serving authentic local cuisine',
        cost: budgetLevel === 'budget' ? 150 : 400,
        time_needed: '1 hour',
        local_tip: 'Ask for the chef\'s special recommendations'
      });
    }
    
    if (interests.includes('culture')) {
      gems.push({
        name: 'Artisan Workshop',
        type: 'culture',
        description: 'Traditional craft workshop where you can learn local techniques',
        cost: budgetLevel === 'budget' ? 300 : 800,
        time_needed: '2-3 hours',
        local_tip: 'Book in advance as it\'s popular with locals'
      });
    }
    
    return gems;
  }
}

module.exports = PersonalizationTools;
