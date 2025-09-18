const placesService = require('../services/placesService');

describe('Google Maps API Integration', () => {
  // Test configuration
  const testConfig = {
    apiKey: process.env.GOOGLE_MAPS_API_KEY,
    testLocation: 'Varanasi, India',
    testCoordinates: { lat: 25.3176, lng: 82.9739 },
    testPlaceId: 'ChIJd8BlQ2BZqjkRAFQEcDlJRAI'
  };

  beforeAll(() => {
    console.log('🗺️  Testing Google Maps API Integration');
    console.log(`API Key configured: ${testConfig.apiKey ? 'Yes' : 'No (using fallback)'}`);
  });

  describe('Geocoding Service', () => {
    test('should geocode location successfully', async () => {
      const result = await placesService.geocodeLocation(testConfig.testLocation);
      
      expect(result).toBeDefined();
      expect(result.lat).toBeDefined();
      expect(result.lng).toBeDefined();
      expect(result.formatted_address).toBeDefined();
      expect(result.place_id).toBeDefined();
      
      console.log(`✅ Geocoded "${testConfig.testLocation}" to: ${result.formatted_address}`);
    }, 10000);

    test('should handle geocoding errors gracefully', async () => {
      const invalidLocation = 'NonExistentCity12345';
      const result = await placesService.geocodeLocation(invalidLocation);
      
      // Should return fallback data instead of throwing error
      expect(result).toBeDefined();
      expect(result.lat).toBeDefined();
      expect(result.lng).toBeDefined();
      
      console.log(`✅ Fallback geocoding for invalid location: ${result.formatted_address}`);
    }, 10000);

    test('should cache geocoding results', async () => {
      const startTime = Date.now();
      await placesService.geocodeLocation(testConfig.testLocation);
      const firstCallTime = Date.now() - startTime;
      
      const startTime2 = Date.now();
      await placesService.geocodeLocation(testConfig.testLocation);
      const secondCallTime = Date.now() - startTime2;
      
      // Second call should be faster due to caching
      expect(secondCallTime).toBeLessThan(firstCallTime);
      
      console.log(`✅ Caching working: First call ${firstCallTime}ms, Second call ${secondCallTime}ms`);
    });
  });

  describe('Places Search Service', () => {
    test('should find nearby places by interest', async () => {
      const result = await placesService.findNearbyPlaces(
        testConfig.testCoordinates.lat,
        testConfig.testCoordinates.lng,
        'heritage'
      );
      
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThan(0);
      
      // Check structure of returned places
      const place = result[0];
      expect(place.place_id).toBeDefined();
      expect(place.name).toBeDefined();
      expect(place.rating).toBeDefined();
      expect(place.geometry).toBeDefined();
      
      console.log(`✅ Found ${result.length} heritage places near Varanasi`);
    }, 10000);

    test('should find food places', async () => {
      const result = await placesService.findNearbyPlaces(
        testConfig.testCoordinates.lat,
        testConfig.testCoordinates.lng,
        'food'
      );
      
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThan(0);
      
      console.log(`✅ Found ${result.length} food places near Varanasi`);
    }, 10000);

    test('should handle places search errors gracefully', async () => {
      const result = await placesService.findNearbyPlaces(
        999, 999, // Invalid coordinates
        'heritage'
      );
      
      // Should return fallback data
      expect(Array.isArray(result)).toBe(true);
      
      console.log(`✅ Fallback places search returned ${result.length} places`);
    }, 10000);
  });

  describe('Place Details Service', () => {
    test('should get place details successfully', async () => {
      // First get a place ID from search
      const places = await placesService.findNearbyPlaces(
        testConfig.testCoordinates.lat,
        testConfig.testCoordinates.lng,
        'heritage'
      );
      
      if (places.length > 0) {
        const placeId = places[0].place_id;
        const details = await placesService.getPlaceDetails(placeId);
        
        expect(details).toBeDefined();
        expect(details.place_id).toBe(placeId);
        expect(details.name).toBeDefined();
        
        console.log(`✅ Retrieved details for: ${details.name}`);
      } else {
        console.log('⚠️  No places found to test details service');
      }
    }, 10000);

    test('should handle invalid place ID gracefully', async () => {
      const details = await placesService.getPlaceDetails('invalid_place_id');
      
      // Should return fallback data or handle error gracefully
      expect(details).toBeDefined();
      
      console.log('✅ Handled invalid place ID gracefully');
    }, 10000);
  });

  describe('API Key Validation', () => {
    test('should detect missing API key', () => {
      const hasApiKey = testConfig.apiKey && testConfig.apiKey !== 'your_google_maps_api_key_here';
      expect(typeof hasApiKey).toBe('boolean');
      
      if (hasApiKey) {
        console.log('✅ Google Maps API key is properly configured');
      } else {
        console.log('⚠️  Google Maps API key not configured - using fallback data');
      }
    });
  });

  describe('Performance Tests', () => {
    test('should complete geocoding within reasonable time', async () => {
      const startTime = Date.now();
      await placesService.geocodeLocation(testConfig.testLocation);
      const duration = Date.now() - startTime;
      
      expect(duration).toBeLessThan(5000); // Should complete within 5 seconds
      console.log(`✅ Geocoding completed in ${duration}ms`);
    });

    test('should complete places search within reasonable time', async () => {
      const startTime = Date.now();
      await placesService.findNearbyPlaces(
        testConfig.testCoordinates.lat,
        testConfig.testCoordinates.lng,
        'heritage'
      );
      const duration = Date.now() - startTime;
      
      expect(duration).toBeLessThan(5000); // Should complete within 5 seconds
      console.log(`✅ Places search completed in ${duration}ms`);
    });
  });
});
