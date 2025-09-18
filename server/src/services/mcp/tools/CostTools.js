const BaseTool = require('./BaseTool');

class CostTools extends BaseTool {
  constructor() {
    super();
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

  getAvailableMethods() {
    return [
      'estimate_activity_cost',
      'get_currency_rates',
      'calculate_budget_breakdown'
    ];
  }

  getMethodDescription(method) {
    const descriptions = {
      'estimate_activity_cost': 'Estimate cost for specific activities or experiences',
      'get_currency_rates': 'Get current exchange rates between currencies',
      'calculate_budget_breakdown': 'Calculate detailed budget breakdown for itinerary'
    };
    return descriptions[method] || 'Cost tool method';
  }

  getMethodParameters(method) {
    const parameters = {
      'estimate_activity_cost': {
        activity_type: { type: 'string', required: true, description: 'Type of activity (heritage, food, adventure, etc.)' },
        location: { type: 'string', required: false, description: 'Location of the activity' },
        priority: { type: 'string', required: false, description: 'User priority level (budget, comfort, rich_experience)' }
      },
      'get_currency_rates': {
        from_currency: { type: 'string', required: true, description: 'Source currency code' },
        to_currency: { type: 'string', required: true, description: 'Target currency code' }
      },
      'calculate_budget_breakdown': {
        itinerary: { type: 'object', required: true, description: 'Itinerary object with days and segments' },
        user_profile: { type: 'object', required: true, description: 'User profile with preferences' }
      }
    };
    return parameters[method] || {};
  }

  async estimate_activity_cost(parameters) {
    try {
      this.validateParameters(parameters, ['activity_type']);
      
      const { activity_type, location, priority = 'mid' } = parameters;
      
      let baseCost = 500; // Default cost
      
      // Adjust based on activity type
      if (activity_type === 'heritage') {
        baseCost = 200;
      } else if (activity_type === 'food') {
        baseCost = this.costEstimates.food[priority] || this.costEstimates.food.mid;
      } else if (activity_type === 'adventure') {
        baseCost = 800;
      } else if (activity_type === 'culture') {
        baseCost = 300;
      }
      
      // Adjust based on priority
      const multiplier = {
        'budget': 0.7,
        'mid': 1.0,
        'comfort': 1.3,
        'rich_experience': 1.8
      }[priority] || 1.0;
      
      const estimatedCost = Math.round(baseCost * multiplier);
      
      return this.formatResponse({
        activity_type: activity_type,
        location: location,
        priority: priority,
        estimated_cost: estimatedCost,
        currency: 'INR',
        cost_breakdown: {
          base_cost: baseCost,
          priority_multiplier: multiplier,
          final_cost: estimatedCost
        }
      }, true, `Estimated cost for ${activity_type} activity: ₹${estimatedCost}`);
      
    } catch (error) {
      return this.handleError(error, 'estimate_activity_cost');
    }
  }

  async get_currency_rates(parameters) {
    try {
      this.validateParameters(parameters, ['from_currency', 'to_currency']);
      
      const { from_currency, to_currency } = parameters;
      
      // Mock exchange rates (in production, use real API)
      const rates = {
        'USD': { 'INR': 83.5, 'EUR': 0.85, 'GBP': 0.78 },
        'INR': { 'USD': 0.012, 'EUR': 0.011, 'GBP': 0.009 },
        'EUR': { 'USD': 1.18, 'INR': 98.2, 'GBP': 0.92 },
        'GBP': { 'USD': 1.28, 'INR': 111.5, 'EUR': 1.09 }
      };
      
      const rate = rates[from_currency]?.[to_currency];
      
      if (!rate) {
        throw new Error(`Exchange rate not available for ${from_currency} to ${to_currency}`);
      }
      
      return this.formatResponse({
        from_currency: from_currency,
        to_currency: to_currency,
        exchange_rate: rate,
        last_updated: new Date().toISOString()
      }, true, `Exchange rate: 1 ${from_currency} = ${rate} ${to_currency}`);
      
    } catch (error) {
      return this.handleError(error, 'get_currency_rates');
    }
  }

  async calculate_budget_breakdown(parameters) {
    try {
      this.validateParameters(parameters, ['itinerary', 'user_profile']);
      
      const { itinerary, user_profile } = parameters;
      
      const breakdown = {
        accommodation: 0,
        food: 0,
        transport: 0,
        experiences: 0,
        other: 0
      };
      
      let totalCost = 0;
      
      // Calculate accommodation costs
      const nights = user_profile.travel_dates.length - 1;
      const accommodationClass = user_profile.booking_preferences.accommodation_class;
      const accommodationRange = this.costEstimates.accommodation[accommodationClass];
      const accommodationCost = ((accommodationRange.min + accommodationRange.max) / 2) * nights;
      breakdown.accommodation = accommodationCost;
      totalCost += accommodationCost;
      
      // Calculate daily costs from itinerary
      if (itinerary.days) {
        itinerary.days.forEach(day => {
          if (day.segments) {
            day.segments.forEach(segment => {
              totalCost += segment.estimated_cost || 0;
              
              if (segment.type === 'food') {
                breakdown.food += segment.estimated_cost || 0;
              } else if (segment.type === 'visit') {
                breakdown.experiences += segment.estimated_cost || 0;
              } else if (segment.type === 'travel') {
                breakdown.transport += segment.estimated_cost || 0;
              } else {
                breakdown.other += segment.estimated_cost || 0;
              }
            });
          }
        });
      }
      
      const budgetAnalysis = {
        total_estimated: totalCost,
        user_budget: user_profile.budget_total,
        remaining_budget: user_profile.budget_total - totalCost,
        budget_utilization: (totalCost / user_profile.budget_total) * 100,
        is_over_budget: totalCost > user_profile.budget_total,
        recommendations: this.generateBudgetRecommendations(totalCost, user_profile.budget_total, breakdown)
      };
      
      return this.formatResponse({
        breakdown: breakdown,
        analysis: budgetAnalysis,
        currency: user_profile.user.currency
      }, true, `Calculated budget breakdown: ₹${totalCost} total cost`);
      
    } catch (error) {
      return this.handleError(error, 'calculate_budget_breakdown');
    }
  }

  generateBudgetRecommendations(totalCost, budget, breakdown) {
    const recommendations = [];
    const utilization = (totalCost / budget) * 100;
    
    if (utilization > 100) {
      recommendations.push('Consider reducing accommodation costs');
      recommendations.push('Look for free or low-cost activities');
      recommendations.push('Choose budget-friendly dining options');
    } else if (utilization > 80) {
      recommendations.push('Budget is well-utilized, consider adding more experiences');
    } else if (utilization < 50) {
      recommendations.push('Consider upgrading accommodation or adding premium experiences');
      recommendations.push('You have room for more activities within budget');
    }
    
    if (breakdown.accommodation > budget * 0.6) {
      recommendations.push('Accommodation costs are high - consider mid-range options');
    }
    
    if (breakdown.food < budget * 0.1) {
      recommendations.push('Consider adding more food experiences to your itinerary');
    }
    
    return recommendations;
  }
}

module.exports = CostTools;
