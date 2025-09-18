# AI Trip Planner - Setup Guide

## 🚀 Quick Start

### 1. Prerequisites
- Node.js (v16 or higher)
- npm or yarn
- Google Maps API key (optional - has fallback data)

### 2. Installation

```bash
# Clone the repository
git clone <repository-url>
cd ai-trip-planner

# Install backend dependencies
cd server
npm install

# Install frontend dependencies
cd ../client
npm install
```

### 3. Environment Configuration

#### Backend (.env)
```bash
# Copy the example file
cp server/env.example server/.env

# Edit server/.env with your API keys
GOOGLE_MAPS_API_KEY=your_google_maps_api_key_here
OPENWEATHER_API_KEY=your_openweather_api_key_here
PORT=4000
FRONTEND_URL=http://localhost:3000

# AI Configuration (Optional)
AI_BACKEND=openai
OPENAI_API_KEY=your_openai_api_key_here
```

#### Frontend (.env)
```bash
# Copy the example file
cp client/env.example client/.env

# Edit client/.env with your API keys
VITE_GOOGLE_MAPS_API_KEY=your_google_maps_api_key_here
VITE_API_BASE_URL=http://localhost:4000
```

### 4. Run the Application

#### Start Backend Server
```bash
cd server
npm run dev
```
Server will run on http://localhost:4000

#### Start Frontend (in a new terminal)
```bash
cd client
npm run dev
```
Frontend will run on http://localhost:3000

## 🏗️ Architecture

### MCP-Based Intelligent System
The application uses a Model Context Protocol (MCP) architecture where the LLM intelligently decides what information to gather and which tools to use.

#### Available MCP Tools:
- **Location Tools**: Geocoding, reverse geocoding, location details
- **Places Tools**: Search places, get details, find nearby, reviews
- **Weather Tools**: Forecast, current weather, alerts
- **Transportation Tools**: Directions, travel time, transport options
- **Booking Tools**: Accommodation, transport, availability, pricing
- **Cost Tools**: Activity costs, currency rates, budget breakdown
- **Personalization Tools**: User analysis, local insights, hidden gems

## 🔧 API Endpoints

### MCP-Powered Endpoints (Recommended)

#### Generate Intelligent Itinerary
```bash
curl -X POST http://localhost:4000/api/mcp/plan \
  -H "Content-Type: application/json" \
  -d '{
    "user": {
      "name": "John",
      "language": "en",
      "currency": "USD"
    },
    "budget_total": 3000,
    "travel_dates": ["2025-12-15", "2025-12-18"],
    "location_base": "Tokyo, Japan",
    "interests": ["culture", "food", "technology"],
    "mobility": "none",
    "priority": "comfort",
    "booking_preferences": {
      "accommodation_class": "mid",
      "transport": "train",
      "refundable": true
    },
    "realtime_sensitivity": "high"
  }'
```

#### Get Available Tools
```bash
curl -X GET http://localhost:4000/api/mcp/tools
```

### Other Endpoints
- **Booking**: `/api/book` - Book itinerary items
- **EMT Service**: `/api/emt` - Mock booking service
- **Payment**: `/api/payment` - Payment processing

## 🎯 Features

### Intelligent Itinerary Generation
- **LLM-Driven**: AI decides what information to gather
- **Dynamic Tool Usage**: Only calls tools when needed
- **Contextual Planning**: Adapts to user preferences and constraints
- **Real-time Data**: Uses live weather, pricing, and availability

### Fallback System
- **No API Keys Required**: Works with fallback data
- **Graceful Degradation**: Continues working if external APIs fail
- **Demo Ready**: Perfect for demonstrations and testing

### Personalization
- **User Analysis**: Analyzes preferences and travel style
- **Local Insights**: Provides cultural tips and recommendations
- **Hidden Gems**: Finds off-the-beaten-path experiences
- **Budget Optimization**: Smart cost analysis and recommendations

## 🧪 Testing

### Unit Tests
```bash
cd server
npm test
```

### API Testing
Use the curl commands in the README.md file to test all endpoints.

## 🚀 Production Deployment

### Environment Variables
Set up production environment variables:
- Google Maps API key
- Weather API key (optional)
- AI service keys (optional)
- Database connection (if using persistent storage)

### Scaling Considerations
- The MCP architecture is designed to be stateless
- Each request can be processed independently
- Consider using Redis for caching tool responses
- Implement rate limiting for external API calls

## 🔧 Configuration

### Google Maps API Setup
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Enable Maps JavaScript API and Places API
3. Create API key and restrict it to your domain
4. Add the key to your environment variables

### AI Service Configuration (Optional)
The system works without AI services using fallback data, but for enhanced personalization:
1. Set up OpenAI API key
2. Configure AI backend in environment variables
3. The system will automatically use AI when available

## 🐛 Troubleshooting

### Common Issues

1. **Geocoding Errors**
   - Check if Google Maps API key is configured
   - System will use fallback data if API key is missing

2. **API Calls Failing**
   - Check server is running on port 4000
   - Verify CORS configuration
   - Check network connectivity

3. **MCP Tools Not Working**
   - Check console logs for tool execution errors
   - Verify all required parameters are provided
   - System will continue with available tools if some fail

### Debug Mode
Enable debug logging by setting `NODE_ENV=development` in your environment variables.

## 📝 Development

### Adding New MCP Tools
1. Create a new tool class extending `BaseTool`
2. Implement required methods: `getAvailableMethods()`, `getMethodDescription()`, `getMethodParameters()`
3. Add your tool to `MCPToolRegistry.js`
4. The LLM will automatically discover and use your new tool

### Customizing AI Behavior
- Modify prompts in `LLMDecisionEngine.js`
- Adjust tool selection logic
- Add new context gathering strategies

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.
