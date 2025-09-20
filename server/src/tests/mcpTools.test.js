// Load environment variables
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const MCPToolRegistry = require('../services/mcp/MCPToolRegistry');
const LocationTools = require('../services/mcp/tools/LocationTools');
const PlacesTools = require('../services/mcp/tools/PlacesTools');
const WeatherTools = require('../services/mcp/tools/WeatherTools');
const TransportationTools = require('../services/mcp/tools/TransportationTools');
const BookingTools = require('../services/mcp/tools/BookingTools');
const CostTools = require('../services/mcp/tools/CostTools');
const PersonalizationTools = require('../services/mcp/tools/PersonalizationTools');

describe('MCP Tools Integration', () => {
  let toolRegistry;

  beforeAll(() => {
    console.log('🔧 Testing MCP Tools Integration');
    toolRegistry = new MCPToolRegistry();
  });

  describe('Tool Registry', () => {
    test('should initialize tool registry successfully', () => {
      expect(toolRegistry).toBeDefined();
      expect(toolRegistry.tools).toBeDefined();
      expect(toolRegistry.tools.size).toBeGreaterThan(0);
      
      console.log(`✅ Tool registry initialized with ${toolRegistry.tools.size} tools`);
    });

    test('should list all available tools', () => {
      const tools = toolRegistry.getAvailableTools();
      
      expect(Array.isArray(tools)).toBe(true);
      expect(tools.length).toBeGreaterThan(0);
      
      // Check tool structure
      const tool = tools[0];
      expect(tool.name).toBeDefined();
      expect(tool.description).toBeDefined();
      expect(tool.parameters).toBeDefined();
      
      console.log(`✅ Listed ${tools.length} available tools`);
      tools.forEach(tool => {
        console.log(`  - ${tool.name}: ${tool.description}`);
      });
    });

    test('should get tools by category', () => {
      const weatherTools = toolRegistry.getToolsByCategory('weather');
      const locationTools = toolRegistry.getToolsByCategory('location');
      const placesTools = toolRegistry.getToolsByCategory('places');
      
      expect(Array.isArray(weatherTools)).toBe(true);
      expect(Array.isArray(locationTools)).toBe(true);
      expect(Array.isArray(placesTools)).toBe(true);
      
      console.log(`✅ Found tools by category: Weather(${weatherTools.length}), Location(${locationTools.length}), Places(${placesTools.length})`);
    });
  });

  describe('Location Tools', () => {
    let locationTools;

    beforeAll(() => {
      locationTools = new LocationTools();
    });

    test('should geocode location successfully', async () => {
      const result = await locationTools.geocode_location({
        location: 'Varanasi, India'
      });
      
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data.coordinates).toBeDefined();
      expect(result.data.formatted_address).toBeDefined();
      
      console.log(`✅ Geocoded location: ${result.data.formatted_address}`);
    }, 10000);

    test('should reverse geocode coordinates', async () => {
      const result = await locationTools.reverse_geocode({
        lat: 25.3176,
        lng: 82.9739
      });
      
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data.coordinates).toBeDefined();
      
      console.log(`✅ Reverse geocoded coordinates: ${result.data.formatted_address}`);
    });

    test('should get location details', async () => {
      const result = await locationTools.get_location_details({
        location: 'Varanasi, India'
      });
      
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data.coordinates).toBeDefined();
      expect(result.data.country).toBeDefined();
      
      console.log(`✅ Retrieved location details for: ${result.data.location}`);
    }, 10000);
  });

  describe('Places Tools', () => {
    let placesTools;

    beforeAll(() => {
      placesTools = new PlacesTools();
    });

    test('should search places by interest', async () => {
      const result = await placesTools.search_places({
        query: 'heritage',
        location: 'Varanasi, India'
      });
      
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(Array.isArray(result.data.places)).toBe(true);
      
      console.log(`✅ Found ${result.data.places.length} heritage places`);
    }, 10000);

    test('should find nearby places', async () => {
      const result = await placesTools.find_nearby_places({
        lat: 25.3176,
        lng: 82.9739,
        interest: 'food'
      });
      
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(Array.isArray(result.data.places)).toBe(true);
      
      console.log(`✅ Found ${result.data.places.length} nearby food places`);
    }, 10000);

    test('should get place details', async () => {
      const result = await placesTools.get_place_details({
        place_id: 'fallback_heritage_1'
      });
      
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      
      console.log(`✅ Retrieved place details for: ${result.data.name || 'Place'}`);
    });
  });

  describe('Weather Tools', () => {
    let weatherTools;

    beforeAll(() => {
      weatherTools = new WeatherTools();
    });

    test('should get weather forecast', async () => {
      const result = await weatherTools.get_weather_forecast({
        lat: 25.3176,
        lng: 82.9739,
        dates: ['2025-12-01', '2025-12-02', '2025-12-03']
      });
      
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data.forecast).toBeDefined();
      expect(Array.isArray(result.data.forecast)).toBe(true);
      
      console.log(`✅ Retrieved weather forecast for ${result.data.forecast.length} days`);
    }, 10000);

    test('should get current weather', async () => {
      const result = await weatherTools.get_current_weather({
        lat: 25.3176,
        lng: 82.9739
      });
      
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data.current).toBeDefined();
      
      console.log(`✅ Retrieved current weather: ${result.data.current.condition}`);
    });

    test('should check weather alerts', async () => {
      const result = await weatherTools.check_weather_alerts({
        lat: 25.3176,
        lng: 82.9739,
        dates: ['2025-12-01', '2025-12-02']
      });
      
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(Array.isArray(result.data.alerts)).toBe(true);
      
      console.log(`✅ Checked weather alerts: ${result.data.alerts.length} alerts found`);
    }, 10000);
  });

  describe('Transportation Tools', () => {
    let transportationTools;

    beforeAll(() => {
      transportationTools = new TransportationTools();
    });

    test('should get directions between locations', async () => {
      const result = await transportationTools.get_directions({
        origin: 'Varanasi, India',
        destination: 'Delhi, India',
        mode: 'driving'
      });
      
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data.directions).toBeDefined();
      
      console.log(`✅ Retrieved directions: ${result.data.total_duration} duration`);
    }, 10000);

    test('should estimate travel time', async () => {
      const result = await transportationTools.estimate_travel_time({
        origin: { lat: 25.3176, lng: 82.9739 },
        destination: { lat: 28.7041, lng: 77.1025 },
        mode: 'driving'
      });
      
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data.estimated_time_minutes).toBeDefined();
      
      console.log(`✅ Estimated travel time: ${result.data.estimated_time_minutes} minutes`);
    });

    test('should find transport options', async () => {
      const result = await transportationTools.find_transport_options({
        location: 'Varanasi, India',
        destination: 'Delhi, India'
      });
      
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(Array.isArray(result.data.options)).toBe(true);
      
      console.log(`✅ Found ${result.data.options.length} transport options`);
    });
  });

  describe('Booking Tools', () => {
    let bookingTools;

    beforeAll(() => {
      bookingTools = new BookingTools();
    });

    test('should search accommodation', async () => {
      const result = await bookingTools.search_accommodation({
        location: 'Varanasi, India',
        check_in: '2025-12-01',
        check_out: '2025-12-03',
        class: 'mid'
      });
      
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(Array.isArray(result.data.accommodations)).toBe(true);
      
      console.log(`✅ Found ${result.data.accommodations.length} accommodation options`);
    }, 10000);

    test('should search transport', async () => {
      const result = await bookingTools.search_transport({
        origin: 'Varanasi, India',
        destination: 'Delhi, India',
        date: '2025-12-01',
        type: 'train'
      });
      
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(Array.isArray(result.data.transport_options)).toBe(true);
      
      console.log(`✅ Found ${result.data.transport_options.length} transport options`);
    }, 10000);

    test('should check availability', async () => {
      const result = await bookingTools.get_availability({
        inventory_id: 'EMT-ACC-002',
        dates: ['2025-12-01', '2025-12-02']
      });
      
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(Array.isArray(result.data.availability)).toBe(true);
      
      console.log(`✅ Checked availability for ${result.data.availability.length} dates`);
    });

    test('should get pricing', async () => {
      const result = await bookingTools.get_pricing({
        inventory_id: 'EMT-ACC-002',
        dates: ['2025-12-01', '2025-12-02']
      });
      
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data.pricing).toBeDefined();
      
      console.log(`✅ Retrieved pricing: ₹${result.data.base_price}`);
    });
  });

  describe('Cost Tools', () => {
    let costTools;

    beforeAll(() => {
      costTools = new CostTools();
    });

    test('should estimate activity cost', async () => {
      const result = await costTools.estimate_activity_cost({
        activity_type: 'heritage',
        location: 'Varanasi, India',
        priority: 'mid'
      });
      
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data.estimated_cost).toBeDefined();
      
      console.log(`✅ Estimated cost for heritage activity: ₹${result.data.estimated_cost}`);
    });

    test('should get currency rates', async () => {
      const result = await costTools.get_currency_rates({
        from_currency: 'USD',
        to_currency: 'INR'
      });
      
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data.exchange_rate).toBeDefined();
      
      console.log(`✅ Exchange rate: 1 ${result.data.from_currency} = ${result.data.exchange_rate} ${result.data.to_currency}`);
    });

    test('should calculate budget breakdown', async () => {
      const mockItinerary = {
        days: [
          {
            segments: [
              { type: 'visit', estimated_cost: 500 },
              { type: 'food', estimated_cost: 300 }
            ]
          }
        ]
      };
      
      const mockUserProfile = {
        user: { currency: 'INR' },
        travel_dates: ['2025-12-01', '2025-12-02'],
        booking_preferences: { accommodation_class: 'mid' }
      };
      
      const result = await costTools.calculate_budget_breakdown({
        itinerary: mockItinerary,
        user_profile: mockUserProfile
      });
      
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data.breakdown).toBeDefined();
      expect(result.data.analysis).toBeDefined();
      
      console.log(`✅ Calculated budget breakdown: ₹${result.data.analysis.total_estimated}`);
    });
  });

  describe('Personalization Tools', () => {
    let personalizationTools;

    beforeAll(() => {
      personalizationTools = new PersonalizationTools();
    });

    test('should analyze user preferences', async () => {
      const mockUserProfile = {
        user: { name: 'Test User' },
        interests: ['heritage', 'food'],
        priority: 'comfort',
        mobility: 'none',
        booking_preferences: {
          accommodation_class: 'mid',
          transport: 'train',
          refundable: true
        }
      };
      
      const result = await personalizationTools.analyze_user_preferences({
        user_profile: mockUserProfile
      });
      
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data.analysis).toBeDefined();
      
      console.log(`✅ Analyzed preferences for: ${result.data.user_profile.user.name}`);
    });

    test('should get local insights', async () => {
      const result = await personalizationTools.get_local_insights({
        location: 'Varanasi, India',
        interests: ['heritage', 'food']
      });
      
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(result.data.insights).toBeDefined();
      
      console.log(`✅ Retrieved local insights for: ${result.data.location}`);
    });

    test('should find hidden gems', async () => {
      const result = await personalizationTools.find_hidden_gems({
        location: 'Varanasi, India',
        interests: ['heritage', 'food'],
        budget_level: 'mid'
      });
      
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(Array.isArray(result.data.hidden_gems)).toBe(true);
      
      console.log(`✅ Found ${result.data.hidden_gems.length} hidden gems`);
    });
  });

  describe('Tool Error Handling', () => {
    test('should handle invalid tool calls', async () => {
      try {
        await toolRegistry.callTool('invalid_tool', {});
      } catch (error) {
        expect(error.message).toContain('not found');
        console.log('✅ Handled invalid tool call gracefully');
      }
    });

    test('should handle missing parameters', async () => {
      const locationTools = new LocationTools();
      
      try {
        await locationTools.geocode_location({});
      } catch (error) {
        expect(error.message).toContain('Missing required parameters');
        console.log('✅ Handled missing parameters gracefully');
      }
    });
  });

  describe('Tool Performance', () => {
    test('should complete tool calls within reasonable time', async () => {
      const startTime = Date.now();
      
      await toolRegistry.callTool('locationtools_geocode_location', {
        location: 'Varanasi, India'
      });
      
      const duration = Date.now() - startTime;
      expect(duration).toBeLessThan(5000); // Should complete within 5 seconds
      
      console.log(`✅ Tool call completed in ${duration}ms`);
    }, 10000);
  });
});
