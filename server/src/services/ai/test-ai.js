const AIService = require('./aiService');
const aiConfig = require('../../config/aiConfig');

async function testAIService() {
  console.log('🧪 Testing AI Service Integration\n');

  // Test configuration
  console.log('📋 AI Configuration:');
  const healthStatus = aiConfig.getHealthStatus();
  console.log(JSON.stringify(healthStatus, null, 2));
  console.log('');

  if (!healthStatus.status === 'healthy') {
    console.error('❌ AI configuration is not healthy. Please check your environment variables.');
    return;
  }

  // Initialize AI service
  const aiService = new AIService();

  // Test user profile
  const testUserProfile = {
    user: {
      name: 'Test User',
      language: 'en',
      currency: 'INR'
    },
    budget_total: 25000,
    travel_dates: ['2025-11-05', '2025-11-08'],
    location_base: 'Jaipur, India',
    interests: ['heritage', 'food'],
    must_visit: ['Amber Fort'],
    mobility: 'none',
    priority: 'rich_experience',
    booking_preferences: {
      accommodation_class: 'mid',
      transport: 'train',
      refundable: true
    },
    realtime_sensitivity: 'medium'
  };

  // Test context
  const testContext = {
    availablePOIs: [
      {
        name: 'Amber Fort',
        rating: 4.5,
        types: ['tourist_attraction', 'historical_site'],
        price_level: 2,
        vicinity: 'Jaipur, India'
      },
      {
        name: 'City Palace',
        rating: 4.3,
        types: ['museum', 'palace'],
        price_level: 3,
        vicinity: 'Jaipur, India'
      }
    ],
    weatherData: {
      '2025-11-05': {
        description: 'Sunny',
        temperature: { min: 20, max: 30 },
        precipitation_probability: 0.1
      },
      '2025-11-06': {
        description: 'Partly cloudy',
        temperature: { min: 18, max: 28 },
        precipitation_probability: 0.2
      }
    }
  };

  try {
    // Test 1: Health Check
    console.log('🔍 Test 1: Health Check');
    const health = await aiService.healthCheck();
    console.log('Health Status:', health.status);
    console.log('Available Backends:', health.backends);
    console.log('');

    // Test 2: Itinerary Generation
    console.log('🎯 Test 2: Itinerary Generation');
    const startTime = Date.now();
    
    const itinerary = await aiService.generateItinerary(testUserProfile, testContext);
    
    const generationTime = Date.now() - startTime;
    console.log(`✅ Itinerary generated in ${generationTime}ms`);
    console.log(`Trip ID: ${itinerary.trip_id}`);
    console.log(`Duration: ${itinerary.summary?.duration_days} days`);
    console.log(`Total Cost: ${itinerary.summary?.currency} ${itinerary.summary?.total_cost}`);
    console.log(`Days: ${itinerary.days?.length || 0}`);
    console.log('');

    // Test 3: Personalization
    console.log('🎨 Test 3: Personalization');
    const personalizedItinerary = await aiService.personalizeItinerary(
      itinerary, 
      testUserProfile, 
      { prefer_mornings: true, budget_flexible: false }
    );
    console.log('✅ Personalization completed');
    console.log('');

    // Test 4: Summary Generation
    console.log('📝 Test 4: Summary Generation');
    const summary = await aiService.generateSummary(itinerary, testUserProfile);
    console.log('✅ Summary generated');
    console.log(`Summary: ${summary.human?.substring(0, 100)}...`);
    console.log('');

    // Test 5: Replanning
    console.log('🔄 Test 5: Replanning');
    const event = {
      type: 'weather',
      description: 'Heavy rain forecast for afternoon',
      severity: 'medium',
      date: '2025-11-06'
    };
    
    const replannedItinerary = await aiService.replanItinerary(itinerary, event, testUserProfile);
    console.log('✅ Replanning completed');
    console.log(`Warnings: ${replannedItinerary.warnings?.length || 0}`);
    console.log('');

    // Test 6: Performance Metrics
    console.log('📊 Test 6: Performance Metrics');
    const metrics = aiService.getMetrics();
    console.log('Metrics:', JSON.stringify(metrics, null, 2));
    console.log('');

    // Test 7: Cost Estimates
    console.log('💰 Test 7: Cost Estimates');
    const costEstimates = aiConfig.getCostEstimates(1000);
    console.log('Cost Estimates for 1000 tokens:');
    Object.entries(costEstimates).forEach(([backend, estimate]) => {
      console.log(`  ${backend}: $${estimate.totalCost.toFixed(4)} (${estimate.currency})`);
    });
    console.log('');

    console.log('🎉 All AI tests completed successfully!');

  } catch (error) {
    console.error('❌ AI test failed:', error.message);
    console.error('Stack trace:', error.stack);
  }
}

// Run tests if this file is executed directly
if (require.main === module) {
  testAIService().catch(console.error);
}

module.exports = testAIService;
