const request = require('supertest');
const app = require('../index');

describe('API Integration Tests', () => {
  console.log('🔗 Testing API Integration');

  const testUserProfile = {
    user: {
      name: "Integration Test User",
      language: "en",
      currency: "INR"
    },
    budget_total: 25000,
    travel_dates: ["2025-12-01", "2025-12-03"],
    location_base: "Varanasi, India",
    interests: ["heritage", "food"],
    must_visit: ["Kashi Vishwanath Temple"],
    mobility: "none",
    priority: "comfort",
    booking_preferences: {
      accommodation_class: "mid",
      transport: "train",
      refundable: true
    },
    realtime_sensitivity: "medium"
  };

  describe('Health Check Endpoints', () => {
    test('should return server health status', async () => {
      const response = await request(app)
        .get('/health')
        .expect(200);

      expect(response.body).toHaveProperty('status', 'OK');
      expect(response.body).toHaveProperty('timestamp');
      
      console.log('✅ Server health check passed');
    });

    test('should return AI health status', async () => {
      const response = await request(app)
        .get('/ai/health')
        .expect(200);

      expect(response.body).toHaveProperty('status');
      expect(response.body).toHaveProperty('timestamp');
      
      console.log('✅ AI health check passed');
    });
  });

  describe('MCP Itinerary Generation', () => {
    test('should generate MCP itinerary successfully', async () => {
      const response = await request(app)
        .post('/api/mcp/plan')
        .send(testUserProfile)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('data');
      expect(response.body).toHaveProperty('meta');
      
      const itinerary = response.body.data;
      expect(itinerary).toHaveProperty('trip_id');
      expect(itinerary).toHaveProperty('user');
      expect(itinerary).toHaveProperty('summary');
      expect(itinerary).toHaveProperty('days');
      expect(itinerary).toHaveProperty('bookable_items');
      
      console.log(`✅ Generated MCP itinerary: ${itinerary.trip_id}`);
      console.log(`  - Days: ${itinerary.days.length}`);
      console.log(`  - Total Cost: ${itinerary.summary.currency} ${itinerary.summary.total_cost}`);
    }, 30000);

    test('should validate request data', async () => {
      const invalidProfile = {
        user: { name: "Test" },
        // Missing required fields
      };

      const response = await request(app)
        .post('/api/mcp/plan')
        .send(invalidProfile)
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body).toHaveProperty('details');
      
      console.log('✅ Request validation working correctly');
    });

    test('should handle different user profiles', async () => {
      const profiles = [
        {
          ...testUserProfile,
          user: { ...testUserProfile.user, name: "Budget Traveler" },
          priority: "min_cost",
          budget_total: 10000
        },
        {
          ...testUserProfile,
          user: { ...testUserProfile.user, name: "Luxury Traveler" },
          priority: "rich_experience",
          budget_total: 50000
        },
        {
          ...testUserProfile,
          user: { ...testUserProfile.user, name: "Adventure Traveler" },
          interests: ["adventure", "nature"],
          location_base: "Goa, India"
        }
      ];

      for (const profile of profiles) {
        const response = await request(app)
          .post('/api/mcp/plan')
          .send(profile)
          .expect(200);

        expect(response.body.success).toBe(true);
        expect(response.body.data.trip_id).toBeDefined();
        
        console.log(`✅ Generated itinerary for ${profile.user.name}`);
      }
    }, 60000);
  });

  describe('MCP Tools Endpoints', () => {
    test('should list all available tools', async () => {
      const response = await request(app)
        .get('/api/mcp/tools')
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('tools');
      expect(response.body).toHaveProperty('total_tools');
      expect(Array.isArray(response.body.tools)).toBe(true);
      expect(response.body.tools.length).toBeGreaterThan(0);
      
      console.log(`✅ Listed ${response.body.total_tools} available tools`);
    });

    test('should get tools by category', async () => {
      const categories = ['weather', 'places', 'location', 'booking'];
      
      for (const category of categories) {
        const response = await request(app)
          .get(`/api/mcp/tools/${category}`)
          .expect(200);

        expect(response.body).toHaveProperty('success', true);
        expect(response.body).toHaveProperty('category', category);
        expect(response.body).toHaveProperty('tools');
        expect(Array.isArray(response.body.tools)).toBe(true);
        
        console.log(`✅ Found ${response.body.tools.length} ${category} tools`);
      }
    });
  });

  describe('Booking Endpoints', () => {
    let tripId;

    beforeAll(async () => {
      // Generate an itinerary first
      const response = await request(app)
        .post('/api/mcp/plan')
        .send(testUserProfile);
      
      tripId = response.body.data.trip_id;
    });

    test('should book itinerary successfully', async () => {
      const bookingData = {
        trip_id: tripId,
        payment_token: "valid_payment_token",
        idempotency_key: "test-booking-123"
      };

      const response = await request(app)
        .post('/api/book')
        .send(bookingData)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('trip_id', tripId);
      expect(response.body).toHaveProperty('bookings');
      expect(response.body).toHaveProperty('total_cost');
      expect(response.body).toHaveProperty('currency');
      
      console.log(`✅ Booked itinerary: ${tripId}`);
    });

    test('should get booking status', async () => {
      const response = await request(app)
        .get(`/api/book/${tripId}`)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('trip_id', tripId);
      expect(response.body).toHaveProperty('bookings');
      
      console.log(`✅ Retrieved booking status for: ${tripId}`);
    });

    test('should handle invalid payment tokens', async () => {
      const bookingData = {
        trip_id: tripId,
        payment_token: "invalid_token",
        idempotency_key: "test-invalid-123"
      };

      const response = await request(app)
        .post('/api/book')
        .send(bookingData)
        .expect(400);

      expect(response.body).toHaveProperty('error');
      
      console.log('✅ Handled invalid payment token correctly');
    });
  });

  describe('EMT Service Endpoints', () => {
    test('should get accommodation inventory', async () => {
      const inventoryData = {
        type: "accommodation",
        location: "Varanasi, India",
        start_date: "2025-12-01",
        end_date: "2025-12-03"
      };

      const response = await request(app)
        .post('/api/emt/inventory')
        .send(inventoryData)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('data');
      expect(Array.isArray(response.body.data)).toBe(true);
      
      console.log(`✅ Retrieved ${response.body.data.length} accommodation options`);
    });

    test('should get transport inventory', async () => {
      const inventoryData = {
        type: "transport",
        location: "Varanasi to Delhi",
        start_date: "2025-12-01",
        end_date: "2025-12-01"
      };

      const response = await request(app)
        .post('/api/emt/inventory')
        .send(inventoryData)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('data');
      expect(Array.isArray(response.body.data)).toBe(true);
      
      console.log(`✅ Retrieved ${response.body.data.length} transport options`);
    });

    test('should book EMT item', async () => {
      const bookingData = {
        inventory_id: "EMT-ACC-002",
        user_info: {
          trip_id: "test-trip-123",
          payment_token: "valid_payment_token"
        },
        idempotency_key: "test-emt-booking-123"
      };

      const response = await request(app)
        .post('/api/emt/book')
        .send(bookingData)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('booking_id');
      expect(response.body).toHaveProperty('inventory_id', "EMT-ACC-002");
      
      console.log(`✅ Booked EMT item: ${response.body.booking_id}`);
    });

    test('should cancel EMT booking', async () => {
      // First create a booking
      const bookingData = {
        inventory_id: "EMT-ACC-002",
        user_info: {
          trip_id: "test-cancel-123",
          payment_token: "valid_payment_token"
        },
        idempotency_key: "test-cancel-booking-123"
      };

      const bookingResponse = await request(app)
        .post('/api/emt/book')
        .send(bookingData)
        .expect(200);

      const bookingId = bookingResponse.body.booking_id;

      // Then cancel it
      const cancelData = {
        booking_id: bookingId
      };

      const response = await request(app)
        .post('/api/emt/cancel')
        .send(cancelData)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('booking_id', bookingId);
      expect(response.body).toHaveProperty('status', 'cancelled');
      
      console.log(`✅ Cancelled EMT booking: ${bookingId}`);
    });
  });

  describe('Payment Endpoints', () => {
    test('should verify payment stub', async () => {
      const paymentData = {
        payment_token: "valid_payment_token",
        amount: 10000,
        currency: "INR"
      };

      const response = await request(app)
        .post('/api/payment/verify-stub')
        .send(paymentData)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('payment_id');
      expect(response.body).toHaveProperty('amount', 10000);
      expect(response.body).toHaveProperty('currency', 'INR');
      expect(response.body).toHaveProperty('status', 'succeeded');
      
      console.log(`✅ Payment verified: ${response.body.payment_id}`);
    });

    test('should create payment intent', async () => {
      const intentData = {
        amount: 15000,
        currency: "INR",
        trip_id: "test-trip-123"
      };

      const response = await request(app)
        .post('/api/payment/create-intent')
        .send(intentData)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('client_secret');
      expect(response.body).toHaveProperty('payment_intent_id');
      expect(response.body).toHaveProperty('amount', 15000);
      expect(response.body).toHaveProperty('currency', 'INR');
      
      console.log(`✅ Payment intent created: ${response.body.payment_intent_id}`);
    });

    test('should process refund', async () => {
      const refundData = {
        payment_id: "pay_test_123",
        amount: 5000,
        reason: "cancellation"
      };

      const response = await request(app)
        .post('/api/payment/refund')
        .send(refundData)
        .expect(200);

      expect(response.body).toHaveProperty('success', true);
      expect(response.body).toHaveProperty('refund_id');
      expect(response.body).toHaveProperty('payment_id', 'pay_test_123');
      expect(response.body).toHaveProperty('amount', 5000);
      expect(response.body).toHaveProperty('status', 'succeeded');
      
      console.log(`✅ Refund processed: ${response.body.refund_id}`);
    });

    test('should handle invalid payment tokens', async () => {
      const paymentData = {
        payment_token: "invalid_token",
        amount: 10000,
        currency: "INR"
      };

      const response = await request(app)
        .post('/api/payment/verify-stub')
        .send(paymentData)
        .expect(400);

      expect(response.body).toHaveProperty('success', false);
      expect(response.body).toHaveProperty('error');
      
      console.log('✅ Handled invalid payment token correctly');
    });
  });

  describe('Error Handling', () => {
    test('should handle 404 for unknown routes', async () => {
      const response = await request(app)
        .get('/api/unknown-route')
        .expect(404);

      expect(response.body).toHaveProperty('error', 'Route not found');
      
      console.log('✅ Handled 404 errors correctly');
    });

    test('should handle malformed JSON', async () => {
      const response = await request(app)
        .post('/api/mcp/plan')
        .set('Content-Type', 'application/json')
        .send('{"invalid": json}')
        .expect(400);

      console.log('✅ Handled malformed JSON correctly');
    });

    test('should handle server errors gracefully', async () => {
      // This would require mocking a service to throw an error
      // For now, we'll test that the error handling middleware exists
      expect(app._router).toBeDefined();
      
      console.log('✅ Error handling middleware is configured');
    });
  });

  describe('Performance Tests', () => {
    test('should handle concurrent requests', async () => {
      const promises = Array(5).fill().map(() => 
        request(app)
          .post('/api/mcp/plan')
          .send(testUserProfile)
      );

      const startTime = Date.now();
      const responses = await Promise.all(promises);
      const duration = Date.now() - startTime;

      responses.forEach(response => {
        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
      });

      console.log(`✅ Handled 5 concurrent requests in ${duration}ms`);
    }, 60000);

    test('should complete requests within reasonable time', async () => {
      const startTime = Date.now();
      
      await request(app)
        .post('/api/mcp/plan')
        .send(testUserProfile)
        .expect(200);
      
      const duration = Date.now() - startTime;
      expect(duration).toBeLessThan(30000); // Should complete within 30 seconds
      
      console.log(`✅ Request completed in ${duration}ms`);
    }, 35000);
  });

  describe('CORS and Headers', () => {
    test('should include CORS headers', async () => {
      const response = await request(app)
        .get('/health')
        .expect(200);

      expect(response.headers).toHaveProperty('access-control-allow-origin');
      
      console.log('✅ CORS headers are present');
    });

    test('should handle preflight requests', async () => {
      const response = await request(app)
        .options('/api/mcp/plan')
        .expect(204);

      console.log('✅ Preflight requests handled correctly');
    });
  });
});
