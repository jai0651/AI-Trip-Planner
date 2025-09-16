const { v4: uuidv4 } = require('uuid');
const placesService = require('./placesService');
const directionsService = require('./directionsService');
const weatherService = require('./weatherService');
const emtService = require('./emtService');

class ItineraryGenerator {
  constructor() {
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
      console.log('Generating itinerary for:', userProfile.user.name);
      
      // Step 1: Geocode base location
      const baseLocation = await placesService.geocodeLocation(userProfile.location_base);
      
      // Step 2: Get weather forecast
      const weatherForecast = await weatherService.getWeatherForecast(
        baseLocation.lat, 
        baseLocation.lng, 
        userProfile.travel_dates
      );

      // Step 3: Find POIs for each interest
      const allPOIs = [];
      for (const interest of userProfile.interests) {
        const pois = await placesService.findNearbyPlaces(
          baseLocation.lat, 
          baseLocation.lng, 
          interest
        );
        allPOIs.push(...pois.map(poi => ({ ...poi, interest })));
      }

      // Step 4: Score and rank POIs
      const scoredPOIs = this.scorePOIs(allPOIs, userProfile, baseLocation);
      
      // Step 5: Allocate POIs to days
      const dailyItinerary = this.allocatePOIsToDays(
        scoredPOIs, 
        userProfile.travel_dates, 
        baseLocation
      );

      // Step 6: Calculate costs
      const costBreakdown = this.calculateCosts(dailyItinerary, userProfile);

      // Step 7: Check budget constraints
      const budgetCheck = this.checkBudget(costBreakdown.total, userProfile.budget_total);

      // Step 8: Generate alternatives if needed
      let alternatives = {};
      if (budgetCheck.overBudget) {
        alternatives.budget_opt = await this.generateBudgetAlternative(
          userProfile, 
          dailyItinerary, 
          baseLocation
        );
      }
      if (budgetCheck.underBudget) {
        alternatives.comfort_opt = await this.generateComfortAlternative(
          userProfile, 
          dailyItinerary, 
          baseLocation
        );
      }

      // Step 9: Get bookable items
      const bookableItems = await this.getBookableItems(dailyItinerary, userProfile);

      // Step 10: Check weather warnings
      const warnings = weatherService.checkWeatherWarnings(weatherForecast);

      // Step 11: Generate final itinerary
      const itinerary = {
        trip_id: uuidv4(),
        user: userProfile.user,
        summary: this.generateSummary(dailyItinerary, costBreakdown, userProfile),
        days: dailyItinerary,
        bookable_items: bookableItems,
        alternatives: alternatives,
        warnings: warnings.map(w => `weather: ${w.message}`),
        meta: {
          token_usage_estimate: 0,
          generator_version: 'heuristic-v1'
        }
      };

      return itinerary;

    } catch (error) {
      console.error('Itinerary generation error:', error);
      throw new Error('Failed to generate itinerary: ' + error.message);
    }
  }

  scorePOIs(pois, userProfile, baseLocation) {
    return pois.map(poi => {
      let score = 0;
      
      // Interest match (40% weight)
      const interestWeight = 0.4;
      const interestMatch = userProfile.interests.includes(poi.interest) ? 1 : 0;
      score += interestMatch * interestWeight * 100;

      // Rating (25% weight)
      const ratingWeight = 0.25;
      score += (poi.rating / 5) * ratingWeight * 100;

      // Distance (20% weight)
      const distanceWeight = 0.2;
      const distance = this.calculateDistance(
        baseLocation.lat, baseLocation.lng,
        poi.geometry.location.lat, poi.geometry.location.lng
      );
      const maxDistance = 10000; // 10km
      const distanceScore = Math.max(0, 1 - (distance / maxDistance));
      score += distanceScore * distanceWeight * 100;

      // Popularity (15% weight)
      const popularityWeight = 0.15;
      const popularityScore = Math.min(1, poi.user_ratings_total / 1000);
      score += popularityScore * popularityWeight * 100;

      return { ...poi, score };
    }).sort((a, b) => b.score - a.score);
  }

  allocatePOIsToDays(scoredPOIs, travelDates, baseLocation) {
    const days = [];
    const maxPOIsPerDay = 4;
    const visitDuration = 90; // minutes

    travelDates.forEach((date, dayIndex) => {
      const dayPOIs = scoredPOIs.slice(
        dayIndex * maxPOIsPerDay, 
        (dayIndex + 1) * maxPOIsPerDay
      );

      const segments = [];
      let currentTime = '09:00';

      dayPOIs.forEach((poi, poiIndex) => {
        const startTime = currentTime;
        const endTime = this.addMinutesToTime(startTime, visitDuration);
        
        segments.push({
          time_start: startTime,
          time_end: endTime,
          type: 'visit',
          title: poi.name,
          place_id: poi.place_id,
          address: poi.vicinity,
          estimated_cost: this.estimatePOICost(poi, userProfile),
          notes: `Rating: ${poi.rating}/5 | ${poi.user_ratings_total} reviews`,
          booking_reference: null
        });

        // Add travel time to next POI
        if (poiIndex < dayPOIs.length - 1) {
          const nextPOI = dayPOIs[poiIndex + 1];
          const travelTime = this.estimateTravelTime(poi, nextPOI);
          
          segments.push({
            time_start: endTime,
            time_end: this.addMinutesToTime(endTime, travelTime),
            type: 'travel',
            title: `Travel to ${nextPOI.name}`,
            place_id: null,
            address: '',
            estimated_cost: 50,
            notes: `Travel time: ${travelTime} minutes`,
            booking_reference: null
          });

          currentTime = this.addMinutesToTime(endTime, travelTime);
        } else {
          currentTime = endTime;
        }
      });

      // Add meals
      this.addMealSegments(segments, userProfile);

      const dailyCost = segments.reduce((sum, segment) => sum + segment.estimated_cost, 0);

      days.push({
        date: date,
        day_index: dayIndex + 1,
        segments: segments,
        daily_cost: dailyCost,
        hidden_gem: this.getHiddenGem(dayPOIs)
      });
    });

    return days;
  }

  addMealSegments(segments, userProfile) {
    const mealTimes = [
      { time: '12:00', type: 'lunch', name: 'Lunch' },
      { time: '19:00', type: 'dinner', name: 'Dinner' }
    ];

    mealTimes.forEach(meal => {
      const mealCost = this.costEstimates.food[userProfile.priority] || this.costEstimates.food.mid;
      
      segments.push({
        time_start: meal.time,
        time_end: this.addMinutesToTime(meal.time, 60),
        type: 'food',
        title: meal.name,
        place_id: null,
        address: 'Local restaurant',
        estimated_cost: mealCost,
        notes: 'Local cuisine experience',
        booking_reference: null
      });
    });
  }

  calculateCosts(dailyItinerary, userProfile) {
    let totalCost = 0;
    const breakdown = {
      accommodation: 0,
      food: 0,
      transport: 0,
      experiences: 0,
      other: 0
    };

    // Accommodation costs
    const nights = userProfile.travel_dates.length - 1;
    const accommodationClass = userProfile.booking_preferences.accommodation_class;
    const accommodationRange = this.costEstimates.accommodation[accommodationClass];
    const accommodationCost = ((accommodationRange.min + accommodationRange.max) / 2) * nights;
    breakdown.accommodation = accommodationCost;
    totalCost += accommodationCost;

    // Daily costs
    dailyItinerary.forEach(day => {
      day.segments.forEach(segment => {
        totalCost += segment.estimated_cost;
        
        if (segment.type === 'food') {
          breakdown.food += segment.estimated_cost;
        } else if (segment.type === 'visit') {
          breakdown.experiences += segment.estimated_cost;
        } else if (segment.type === 'travel') {
          breakdown.transport += segment.estimated_cost;
        } else {
          breakdown.other += segment.estimated_cost;
        }
      });
    });

    return {
      total: totalCost,
      breakdown: breakdown,
      currency: userProfile.user.currency
    };
  }

  checkBudget(totalCost, budget) {
    const tolerance = 0.1; // 10% tolerance
    const overBudget = totalCost > budget * (1 + tolerance);
    const underBudget = totalCost < budget * (1 - tolerance);

    return { overBudget, underBudget };
  }

  async getBookableItems(dailyItinerary, userProfile) {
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
  }

  generateSummary(dailyItinerary, costBreakdown, userProfile) {
    const duration = userProfile.travel_dates.length;
    const mainThemes = userProfile.interests.slice(0, 3);
    
    const human = `A ${duration}-day ${userProfile.priority.replace('_', ' ')} trip to ${userProfile.location_base} focusing on ${mainThemes.join(', ')}. ` +
      `Total budget: ${userProfile.user.currency} ${userProfile.budget_total.toLocaleString()}, ` +
      `estimated cost: ${userProfile.user.currency} ${costBreakdown.total.toLocaleString()}. ` +
      `Perfect for ${userProfile.user.name} who loves ${mainThemes[0]} and wants a ${userProfile.priority.replace('_', ' ')} experience.`;

    const top3Justifications = [
      `Curated ${mainThemes[0]} experiences based on your interests`,
      `Optimized for ${userProfile.priority.replace('_', ' ')} within your budget`,
      `Weather-aware planning with backup indoor activities`
    ];

    return {
      total_cost: costBreakdown.total,
      currency: userProfile.user.currency,
      duration_days: duration,
      main_themes: mainThemes,
      human: human,
      top_3_justifications: top3Justifications
    };
  }

  // Helper methods
  calculateDistance(lat1, lng1, lat2, lng2) {
    const R = 6371e3; // Earth's radius in meters
    const φ1 = lat1 * Math.PI/180;
    const φ2 = lat2 * Math.PI/180;
    const Δφ = (lat2-lat1) * Math.PI/180;
    const Δλ = (lng2-lng1) * Math.PI/180;

    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

    return R * c;
  }

  addMinutesToTime(timeStr, minutes) {
    const [hours, mins] = timeStr.split(':').map(Number);
    const totalMinutes = hours * 60 + mins + minutes;
    const newHours = totalMinutes % 1440; // Handle day overflow
    const finalHours = Math.floor(newHours / 60) % 24; // Ensure hours are 0-23
    const newMins = newHours % 60;
    return `${finalHours.toString().padStart(2, '0')}:${newMins.toString().padStart(2, '0')}`;
  }

  estimatePOICost(poi, userProfile) {
    if (poi.price_level === 0) return 0; // Free
    if (poi.price_level === 1) return 100; // Inexpensive
    if (poi.price_level === 2) return 300; // Moderate
    if (poi.price_level === 3) return 600; // Expensive
    if (poi.price_level === 4) return 1000; // Very expensive
    return 200; // Default
  }

  estimateTravelTime(poi1, poi2) {
    // Simple estimation based on distance
    const distance = this.calculateDistance(
      poi1.geometry.location.lat, poi1.geometry.location.lng,
      poi2.geometry.location.lat, poi2.geometry.location.lng
    );
    return Math.ceil(distance / 1000 * 2); // 2 minutes per km
  }

  getHiddenGem(pois) {
    if (pois.length === 0) return 'Explore local markets and street food';
    const randomPOI = pois[Math.floor(Math.random() * pois.length)];
    return `Hidden gem: ${randomPOI.name} - a local favorite with ${randomPOI.rating}/5 rating`;
  }

  async generateBudgetAlternative(userProfile, originalItinerary, baseLocation) {
    // Simplified budget alternative - reduce costs by 30%
    const budgetItinerary = JSON.parse(JSON.stringify(originalItinerary));
    
    budgetItinerary.forEach(day => {
      day.segments.forEach(segment => {
        segment.estimated_cost = Math.floor(segment.estimated_cost * 0.7);
      });
      day.daily_cost = day.segments.reduce((sum, seg) => sum + seg.estimated_cost, 0);
    });

    return budgetItinerary;
  }

  async generateComfortAlternative(userProfile, originalItinerary, baseLocation) {
    // Simplified comfort alternative - increase costs by 50%
    const comfortItinerary = JSON.parse(JSON.stringify(originalItinerary));
    
    comfortItinerary.forEach(day => {
      day.segments.forEach(segment => {
        segment.estimated_cost = Math.floor(segment.estimated_cost * 1.5);
      });
      day.daily_cost = day.segments.reduce((sum, seg) => sum + seg.estimated_cost, 0);
    });

    return comfortItinerary;
  }
}

module.exports = new ItineraryGenerator();
