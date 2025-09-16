const itineraryGenerator = require('../services/itineraryGenerator');

describe('ItineraryGenerator', () => {
  const mockUserProfile = {
    user: {
      name: 'Test User',
      language: 'en',
      currency: 'INR'
    },
    budget_total: 20000,
    travel_dates: ['2025-10-01', '2025-10-03'],
    location_base: 'Jaipur, India',
    interests: ['heritage', 'food'],
    mobility: 'none',
    priority: 'comfort',
    booking_preferences: {
      accommodation_class: 'mid',
      transport: 'train',
      refundable: true
    },
    realtime_sensitivity: 'medium'
  };

  describe('scorePOIs', () => {
    test('should score POIs based on interest match', () => {
      const pois = [
        { 
          name: 'Heritage Site', 
          interest: 'heritage', 
          rating: 4.5, 
          user_ratings_total: 1000,
          geometry: { location: { lat: 26.9124, lng: 75.7873 } }
        },
        { 
          name: 'Food Place', 
          interest: 'food', 
          rating: 4.2, 
          user_ratings_total: 500,
          geometry: { location: { lat: 26.9124, lng: 75.7873 } }
        },
        { 
          name: 'Other Place', 
          interest: 'shopping', 
          rating: 4.8, 
          user_ratings_total: 2000,
          geometry: { location: { lat: 26.9124, lng: 75.7873 } }
        }
      ];

      const baseLocation = { lat: 26.9124, lng: 75.7873 };
      const scoredPOIs = itineraryGenerator.scorePOIs(pois, mockUserProfile, baseLocation);

      // Heritage and food POIs should have higher scores due to interest match
      expect(scoredPOIs[0].score).toBeGreaterThan(scoredPOIs[2].score);
      expect(scoredPOIs[1].score).toBeGreaterThan(scoredPOIs[2].score);
    });

    test('should rank POIs by score in descending order', () => {
      const pois = [
        { 
          name: 'Low Rated', 
          interest: 'heritage', 
          rating: 3.0, 
          user_ratings_total: 100,
          geometry: { location: { lat: 26.9124, lng: 75.7873 } }
        },
        { 
          name: 'High Rated', 
          interest: 'heritage', 
          rating: 4.8, 
          user_ratings_total: 2000,
          geometry: { location: { lat: 26.9124, lng: 75.7873 } }
        }
      ];

      const baseLocation = { lat: 26.9124, lng: 75.7873 };
      const scoredPOIs = itineraryGenerator.scorePOIs(pois, mockUserProfile, baseLocation);

      expect(scoredPOIs[0].score).toBeGreaterThan(scoredPOIs[1].score);
    });
  });

  describe('checkBudget', () => {
    test('should detect over budget scenario', () => {
      const result = itineraryGenerator.checkBudget(25000, 20000);
      expect(result.overBudget).toBe(true);
      expect(result.underBudget).toBe(false);
    });

    test('should detect under budget scenario', () => {
      const result = itineraryGenerator.checkBudget(15000, 20000);
      expect(result.overBudget).toBe(false);
      expect(result.underBudget).toBe(true);
    });

    test('should detect within budget scenario', () => {
      const result = itineraryGenerator.checkBudget(19000, 20000);
      expect(result.overBudget).toBe(false);
      expect(result.underBudget).toBe(false);
    });
  });

  describe('calculateCosts', () => {
    test('should calculate total costs correctly', () => {
      const dailyItinerary = [
        {
          segments: [
            { estimated_cost: 500, type: 'visit' },
            { estimated_cost: 300, type: 'food' },
            { estimated_cost: 100, type: 'travel' }
          ]
        },
        {
          segments: [
            { estimated_cost: 400, type: 'visit' },
            { estimated_cost: 200, type: 'food' }
          ]
        }
      ];

      const costBreakdown = itineraryGenerator.calculateCosts(dailyItinerary, mockUserProfile);

      expect(costBreakdown.total).toBeGreaterThan(0);
      expect(costBreakdown.breakdown.food).toBe(500); // 300 + 200
      expect(costBreakdown.breakdown.experiences).toBe(900); // 500 + 400
      expect(costBreakdown.breakdown.transport).toBe(100);
    });
  });

  describe('addMinutesToTime', () => {
    test('should add minutes to time correctly', () => {
      expect(itineraryGenerator.addMinutesToTime('09:00', 90)).toBe('10:30');
      expect(itineraryGenerator.addMinutesToTime('23:30', 60)).toBe('00:30');
      expect(itineraryGenerator.addMinutesToTime('12:45', 15)).toBe('13:00');
    });
  });

  describe('calculateDistance', () => {
    test('should calculate distance between two points', () => {
      const distance = itineraryGenerator.calculateDistance(
        26.9124, 75.7873, // Jaipur
        28.6139, 77.2090  // Delhi
      );
      
      expect(distance).toBeGreaterThan(0);
      expect(distance).toBeLessThan(1000000); // Less than 1000km
    });
  });

  describe('generateSummary', () => {
    test('should generate human-readable summary', () => {
      const dailyItinerary = [
        { segments: [{ estimated_cost: 500 }] }
      ];
      
      const costBreakdown = {
        total: 10000,
        breakdown: { accommodation: 5000, food: 2000, experiences: 2000, transport: 1000 }
      };

      const summary = itineraryGenerator.generateSummary(dailyItinerary, costBreakdown, mockUserProfile);

      expect(summary.total_cost).toBe(10000);
      expect(summary.currency).toBe('INR');
      expect(summary.duration_days).toBe(2);
      expect(summary.main_themes).toEqual(['heritage', 'food']);
      expect(summary.human).toContain('Test User');
      expect(summary.top_3_justifications).toHaveLength(3);
    });
  });
});
