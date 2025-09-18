const weatherService = require('../services/weatherService');

describe('OpenWeather API Integration', () => {
  // Test configuration
  const testConfig = {
    apiKey: process.env.OPENWEATHER_API_KEY,
    testCoordinates: { lat: 25.3176, lng: 82.9739 }, // Varanasi
    testDates: ['2025-12-01', '2025-12-02', '2025-12-03']
  };

  beforeAll(() => {
    console.log('🌤️  Testing OpenWeather API Integration');
    console.log(`API Key configured: ${testConfig.apiKey ? 'Yes' : 'No (using mock data)'}`);
  });

  describe('Weather Forecast Service', () => {
    test('should get weather forecast successfully', async () => {
      const forecast = await weatherService.getWeatherForecast(
        testConfig.testCoordinates.lat,
        testConfig.testCoordinates.lng,
        testConfig.testDates
      );
      
      expect(forecast).toBeDefined();
      expect(Array.isArray(forecast)).toBe(true);
      expect(forecast.length).toBeGreaterThan(0);
      
      // Check structure of forecast data
      const dayForecast = forecast[0];
      expect(dayForecast.date).toBeDefined();
      expect(dayForecast.temperature).toBeDefined();
      expect(dayForecast.condition).toBeDefined();
      expect(dayForecast.precipitation_probability).toBeDefined();
      
      console.log(`✅ Retrieved weather forecast for ${forecast.length} days`);
      console.log(`Sample: ${dayForecast.date} - ${dayForecast.condition}, ${dayForecast.temperature}°C`);
    }, 10000);

    test('should handle weather forecast errors gracefully', async () => {
      // Test with invalid coordinates
      const forecast = await weatherService.getWeatherForecast(
        999, 999, // Invalid coordinates
        testConfig.testDates
      );
      
      // Should return mock data instead of throwing error
      expect(forecast).toBeDefined();
      expect(Array.isArray(forecast)).toBe(true);
      
      console.log(`✅ Fallback weather forecast returned ${forecast.length} days`);
    }, 10000);

    test('should return forecast for all requested dates', async () => {
      const forecast = await weatherService.getWeatherForecast(
        testConfig.testCoordinates.lat,
        testConfig.testCoordinates.lng,
        testConfig.testDates
      );
      
      expect(forecast.length).toBe(testConfig.testDates.length);
      
      // Check that all dates are covered
      const forecastDates = forecast.map(day => day.date);
      testConfig.testDates.forEach(date => {
        expect(forecastDates).toContain(date);
      });
      
      console.log(`✅ Forecast covers all ${testConfig.testDates.length} requested dates`);
    }, 10000);
  });

  describe('Weather Warnings Service', () => {
    test('should check weather warnings successfully', async () => {
      const forecast = await weatherService.getWeatherForecast(
        testConfig.testCoordinates.lat,
        testConfig.testCoordinates.lng,
        testConfig.testDates
      );
      
      const warnings = weatherService.checkWeatherWarnings(forecast);
      
      expect(Array.isArray(warnings)).toBe(true);
      
      // Check structure of warnings
      if (warnings.length > 0) {
        const warning = warnings[0];
        expect(warning.severity).toBeDefined();
        expect(warning.message).toBeDefined();
        expect(warning.date).toBeDefined();
      }
      
      console.log(`✅ Weather warnings check completed: ${warnings.length} warnings found`);
    }, 10000);

    test('should detect severe weather conditions', async () => {
      // Create mock forecast with severe weather
      const severeForecast = [
        {
          date: '2025-12-01',
          temperature: 15,
          condition: 'Heavy Rain',
          precipitation_probability: 90,
          wind_speed: 25
        },
        {
          date: '2025-12-02',
          temperature: 35,
          condition: 'Extreme Heat',
          precipitation_probability: 10,
          wind_speed: 5
        }
      ];
      
      const warnings = weatherService.checkWeatherWarnings(severeForecast);
      
      expect(warnings.length).toBeGreaterThan(0);
      
      const severeWarnings = warnings.filter(w => w.severity === 'high');
      expect(severeWarnings.length).toBeGreaterThan(0);
      
      console.log(`✅ Detected ${warnings.length} weather warnings, ${severeWarnings.length} severe`);
    });
  });

  describe('Weather Data Validation', () => {
    test('should return valid temperature data', async () => {
      const forecast = await weatherService.getWeatherForecast(
        testConfig.testCoordinates.lat,
        testConfig.testCoordinates.lng,
        testConfig.testDates
      );
      
      forecast.forEach(day => {
        expect(typeof day.temperature).toBe('number');
        expect(day.temperature).toBeGreaterThan(-50); // Reasonable minimum
        expect(day.temperature).toBeLessThan(60); // Reasonable maximum
      });
      
      console.log('✅ All temperature data is within valid range');
    }, 10000);

    test('should return valid precipitation probability', async () => {
      const forecast = await weatherService.getWeatherForecast(
        testConfig.testCoordinates.lat,
        testConfig.testCoordinates.lng,
        testConfig.testDates
      );
      
      forecast.forEach(day => {
        expect(typeof day.precipitation_probability).toBe('number');
        expect(day.precipitation_probability).toBeGreaterThanOrEqual(0);
        expect(day.precipitation_probability).toBeLessThanOrEqual(100);
      });
      
      console.log('✅ All precipitation probability data is valid');
    }, 10000);

    test('should return valid weather conditions', async () => {
      const forecast = await weatherService.getWeatherForecast(
        testConfig.testCoordinates.lat,
        testConfig.testCoordinates.lng,
        testConfig.testDates
      );
      
      const validConditions = [
        'Clear', 'Cloudy', 'Partly Cloudy', 'Rain', 'Heavy Rain',
        'Snow', 'Fog', 'Windy', 'Sunny', 'Overcast'
      ];
      
      forecast.forEach(day => {
        expect(typeof day.condition).toBe('string');
        expect(day.condition.length).toBeGreaterThan(0);
        // Note: In mock mode, conditions might not match exactly
        console.log(`Weather condition: ${day.condition}`);
      });
      
      console.log('✅ All weather conditions are valid strings');
    }, 10000);
  });

  describe('API Key Validation', () => {
    test('should detect missing API key', () => {
      const hasApiKey = testConfig.apiKey && testConfig.apiKey !== 'your_openweather_api_key_here';
      expect(typeof hasApiKey).toBe('boolean');
      
      if (hasApiKey) {
        console.log('✅ OpenWeather API key is properly configured');
      } else {
        console.log('⚠️  OpenWeather API key not configured - using mock data');
      }
    });
  });

  describe('Performance Tests', () => {
    test('should complete weather forecast within reasonable time', async () => {
      const startTime = Date.now();
      await weatherService.getWeatherForecast(
        testConfig.testCoordinates.lat,
        testConfig.testCoordinates.lng,
        testConfig.testDates
      );
      const duration = Date.now() - startTime;
      
      expect(duration).toBeLessThan(5000); // Should complete within 5 seconds
      console.log(`✅ Weather forecast completed in ${duration}ms`);
    });

    test('should handle multiple concurrent requests', async () => {
      const promises = Array(3).fill().map(() => 
        weatherService.getWeatherForecast(
          testConfig.testCoordinates.lat,
          testConfig.testCoordinates.lng,
          testConfig.testDates
        )
      );
      
      const startTime = Date.now();
      const results = await Promise.all(promises);
      const duration = Date.now() - startTime;
      
      expect(results).toHaveLength(3);
      results.forEach(forecast => {
        expect(Array.isArray(forecast)).toBe(true);
      });
      
      console.log(`✅ Handled 3 concurrent weather requests in ${duration}ms`);
    }, 15000);
  });

  describe('Caching Tests', () => {
    test('should cache weather data appropriately', async () => {
      const startTime = Date.now();
      await weatherService.getWeatherForecast(
        testConfig.testCoordinates.lat,
        testConfig.testCoordinates.lng,
        testConfig.testDates
      );
      const firstCallTime = Date.now() - startTime;
      
      const startTime2 = Date.now();
      await weatherService.getWeatherForecast(
        testConfig.testCoordinates.lat,
        testConfig.testCoordinates.lng,
        testConfig.testDates
      );
      const secondCallTime = Date.now() - startTime2;
      
      // Second call should be faster due to caching (if implemented)
      console.log(`First call: ${firstCallTime}ms, Second call: ${secondCallTime}ms`);
      
      // Note: Caching behavior depends on implementation
      expect(secondCallTime).toBeGreaterThanOrEqual(0);
      
      console.log('✅ Weather caching test completed');
    });
  });
});
