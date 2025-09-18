# AI Trip Planner - Test Suite

This directory contains comprehensive tests for all components of the AI Trip Planner system. The tests are organized by functionality and can be run individually or as a complete suite.

## 🧪 Test Structure

### Individual Service Tests
- **`googleMaps.test.js`** - Google Maps API integration (geocoding, places, details)
- **`openWeather.test.js`** - OpenWeather API integration (forecast, current weather, alerts)
- **`firestore.test.js`** - Firestore database operations (CRUD, caching, queries)
- **`mcpTools.test.js`** - MCP tools integration (all 7 tool categories)
- **`mcpDecisionEngine.test.js`** - MCP decision engine and itinerary generation
- **`bookingPayment.test.js`** - Booking and payment services (EMT, payment processing)

### Integration Tests
- **`integration.test.js`** - End-to-end API workflow testing

### Test Runner
- **`runTests.js`** - Custom test runner with individual test execution

## 🚀 Running Tests

### Prerequisites
```bash
# Install dependencies
cd server
npm install

# Set up environment variables (optional - tests work with fallback data)
cp env.example .env
# Edit .env with your API keys if you want to test real integrations
```

### Quick Start

#### Run All Tests
```bash
npm run test:all
```

#### Run Individual Test Suites
```bash
# Google Maps API tests
npm run test:google

# OpenWeather API tests
npm run test:weather

# Firestore database tests
npm run test:firestore

# MCP tools tests
npm run test:mcp

# Booking and payment tests
npm run test:booking

# Integration tests
npm run test:integration
```

#### Interactive Test Runner
```bash
npm run test:individual
```

This will show you all available test suites and let you choose which ones to run.

### Using Jest Directly
```bash
# Run all tests
npm test

# Run specific test file
npx jest googleMaps.test.js

# Run with verbose output
npx jest --verbose

# Run with coverage
npx jest --coverage
```

## 📋 Test Categories

### 1. Google Maps API Tests (`googleMaps.test.js`)
**What it tests:**
- Geocoding service (location → coordinates)
- Places search (find nearby places by interest)
- Place details retrieval
- Error handling and fallback mechanisms
- API key validation
- Performance benchmarks

**Key test cases:**
- ✅ Geocode "Varanasi, India" successfully
- ✅ Find heritage places near coordinates
- ✅ Handle invalid locations gracefully
- ✅ Cache geocoding results
- ✅ Complete operations within 5 seconds

### 2. OpenWeather API Tests (`openWeather.test.js`)
**What it tests:**
- Weather forecast for multiple dates
- Current weather conditions
- Weather alerts and warnings
- Data validation (temperature, precipitation)
- API key validation
- Performance and caching

**Key test cases:**
- ✅ Get 3-day weather forecast
- ✅ Detect severe weather conditions
- ✅ Validate temperature ranges (-50°C to 60°C)
- ✅ Validate precipitation probability (0-100%)
- ✅ Handle API failures gracefully

### 3. Firestore Database Tests (`firestore.test.js`)
**What it tests:**
- User data operations (create, read, update, delete)
- Itinerary storage and retrieval
- Booking management
- Cache operations
- Query functionality
- Error handling

**Key test cases:**
- ✅ Create and retrieve user documents
- ✅ Store and query itineraries by trip ID
- ✅ Manage booking records
- ✅ Cache geocoding results with expiration
- ✅ Handle connection errors gracefully

### 4. MCP Tools Tests (`mcpTools.test.js`)
**What it tests:**
- All 7 MCP tool categories
- Tool registry functionality
- Individual tool execution
- Parameter validation
- Error handling
- Performance

**Tool categories tested:**
- **Location Tools**: Geocoding, reverse geocoding, location details
- **Places Tools**: Search, details, reviews, nearby places
- **Weather Tools**: Forecast, current weather, alerts
- **Transportation Tools**: Directions, travel time, transport options
- **Booking Tools**: Accommodation, transport, availability, pricing
- **Cost Tools**: Activity costs, currency rates, budget breakdown
- **Personalization Tools**: User analysis, local insights, hidden gems

### 5. MCP Decision Engine Tests (`mcpDecisionEngine.test.js`)
**What it tests:**
- LLM decision engine initialization
- Information gathering plan creation
- Plan execution with tool calls
- Final itinerary generation
- Error handling and fallback mechanisms
- Performance benchmarks

**Key test cases:**
- ✅ Create intelligent information gathering plan
- ✅ Execute plan steps with tool calls
- ✅ Generate complete itinerary end-to-end
- ✅ Handle AI service failures gracefully
- ✅ Complete generation within 30 seconds

### 6. Booking and Payment Tests (`bookingPayment.test.js`)
**What it tests:**
- EMT service inventory management
- Booking creation and management
- Payment verification and processing
- Refund processing
- Idempotency handling
- Error scenarios

**Key test cases:**
- ✅ Get accommodation, transport, and experience inventory
- ✅ Book items with payment verification
- ✅ Handle duplicate bookings with idempotency
- ✅ Cancel bookings and process refunds
- ✅ Verify payment tokens and amounts

### 7. Integration Tests (`integration.test.js`)
**What it tests:**
- Complete API workflows
- End-to-end user journeys
- Error handling across services
- Performance under load
- CORS and security headers

**Key test cases:**
- ✅ Generate itinerary → Book items → Process payment
- ✅ Handle invalid requests and malformed data
- ✅ Process concurrent requests efficiently
- ✅ Validate all API endpoints
- ✅ Test CORS and preflight requests

## 🔧 Test Configuration

### Environment Variables
Tests work with fallback data by default, but you can test real integrations by setting:

```bash
# Google Maps API
GOOGLE_MAPS_API_KEY=your_google_maps_api_key_here

# OpenWeather API
OPENWEATHER_API_KEY=your_openweather_api_key_here

# Firestore (optional)
FIRESTORE_PROJECT_ID=your_firestore_project_id_here

# AI Services (optional)
OPENAI_API_KEY=your_openai_api_key_here
```

### Jest Configuration
The tests use Jest with the following configuration:
- **Timeout**: 30 seconds for integration tests
- **Environment**: Node.js
- **Mocking**: Automatic mocking of external services
- **Coverage**: Available with `--coverage` flag

## 📊 Test Results

### Expected Output
When you run the tests, you should see output like:

```
🧪 AI Trip Planner - Test Runner
================================

🔍 Running: Google Maps API Integration
📝 Tests Google Maps geocoding, places search, and place details
────────────────────────────────────────────────────────────
✅ Geocoded "Varanasi, India" to: Varanasi, Uttar Pradesh, India
✅ Found 5 heritage places near Varanasi
✅ Retrieved place details for: Kashi Vishwanath Temple
✅ Google Maps API Integration - PASSED

📊 Test Results Summary
======================
✅ PASSED - Google Maps API Integration
✅ PASSED - OpenWeather API Integration
✅ PASSED - Firestore Database Integration
✅ PASSED - MCP Tools Integration
✅ PASSED - MCP Decision Engine
✅ PASSED - Booking and Payment Services
✅ PASSED - API Integration Tests

📈 Overall: 7/7 test suites passed
🎉 All tests passed! Your system is working correctly.
```

## 🐛 Troubleshooting

### Common Issues

1. **Tests failing due to missing API keys**
   - Tests use fallback data by default
   - Set environment variables to test real integrations
   - Check console output for "using fallback" messages

2. **Timeout errors**
   - Increase Jest timeout in test files
   - Check network connectivity
   - Verify API endpoints are accessible

3. **Mock service errors**
   - Ensure all dependencies are installed
   - Check Jest configuration
   - Verify mock implementations

4. **Database connection errors**
   - Firestore tests use mocks by default
   - Set up Firestore project for real database testing
   - Check authentication credentials

### Debug Mode
Run tests with verbose output to see detailed information:
```bash
npx jest --verbose --detectOpenHandles
```

### Individual Test Debugging
Run specific test files to isolate issues:
```bash
npx jest googleMaps.test.js --verbose
```

## 📈 Performance Benchmarks

The tests include performance benchmarks to ensure the system meets requirements:

- **Geocoding**: < 5 seconds
- **Places Search**: < 5 seconds  
- **Weather Forecast**: < 5 seconds
- **Itinerary Generation**: < 30 seconds
- **API Response**: < 5 seconds
- **Concurrent Requests**: Handle 5+ simultaneous requests

## 🔄 Continuous Integration

These tests are designed to work in CI/CD environments:

- No external dependencies required (uses mocks)
- Deterministic results
- Clear pass/fail indicators
- Performance benchmarks
- Comprehensive error reporting

## 📝 Adding New Tests

To add new tests:

1. Create a new test file following the naming convention
2. Import the service or component to test
3. Write test cases with clear descriptions
4. Include error handling and performance tests
5. Update the test runner if needed
6. Add npm script for easy execution

Example:
```javascript
describe('New Service Tests', () => {
  test('should perform basic operation', async () => {
    const result = await newService.operation();
    expect(result.success).toBe(true);
  });
});
```

## 🎯 Test Coverage Goals

- **Unit Tests**: 90%+ coverage for individual functions
- **Integration Tests**: 100% coverage for API endpoints
- **Error Scenarios**: All major error paths tested
- **Performance**: All operations within time limits
- **Edge Cases**: Invalid inputs, network failures, timeouts

---

**Happy Testing! 🚀**

For questions or issues, check the console output and error messages for detailed information about what's failing and why.
