# AI Trip Planner (Prototype)

A full-stack prototype of an AI-powered trip planner that creates personalized travel itineraries using Google Maps/Places APIs, weather data, and mock booking services.

## 🚀 Features

- **Personalized Itinerary Generation**: AI-powered trip planning based on user preferences, budget, and interests
- **Google Maps Integration**: Interactive maps with POI markers and route visualization
- **Real-time Weather Integration**: Weather-aware planning with alternative suggestions
- **Mock Booking System**: Simulated accommodation, transport, and experience booking
- **Payment Simulation**: Mock payment processing with Razorpay/Stripe integration points
- **Realtime Event Simulation**: Test replanning with weather alerts, delays, and cancellations
- **Responsive Design**: Modern UI built with React and Tailwind CSS

## 🏗️ Architecture

```
ai-trip-planner/
├── server/                 # Node.js + Express backend
│   ├── src/
│   │   ├── routes/        # API endpoints
│   │   ├── services/      # Business logic services
│   │   ├── schemas/       # Data validation
│   │   └── tests/         # Unit tests
│   └── package.json
├── client/                # React + Vite frontend
│   ├── src/
│   │   ├── pages/         # React pages
│   │   ├── components/    # Reusable components
│   │   └── services/      # API client
│   └── package.json
└── README.md
```

## 🛠️ Tech Stack

### Backend
- **Node.js** with Express.js
- **JavaScript** (ES6+)
- **Zod** for data validation
- **Axios** for HTTP requests
- **Jest** for testing

### Frontend
- **React 18** with Vite
- **Tailwind CSS** for styling
- **React Router** for navigation
- **Google Maps JavaScript API** for maps
- **Axios** for API calls

### External APIs
- **Google Maps/Places API** for POI data and directions
- **OpenWeatherMap API** for weather data (mock implementation)
- **Mock EMT Service** for booking simulation

## 📋 Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- Google Maps API key
- OpenWeatherMap API key (optional, uses mock data)

## 🚀 Quick Start

### 1. Clone and Setup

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

### 2. Environment Configuration

#### Backend (.env)
```bash
# Copy the example file
cp server/env.example server/.env

# Edit server/.env with your API keys
GOOGLE_MAPS_API_KEY=your_google_maps_api_key_here
OPENWEATHER_API_KEY=your_openweather_api_key_here
PORT=4000
FRONTEND_URL=http://localhost:3000
```

#### Frontend (.env)
```bash
# Copy the example file
cp client/env.example client/.env

# Edit client/.env with your API keys
VITE_GOOGLE_MAPS_API_KEY=your_google_maps_api_key_here
VITE_API_BASE_URL=http://localhost:4000
```

### 3. Run the Application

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

### 4. Run Tests
```bash
cd server
npm test
```

## 📖 API Documentation

### Core Endpoints

#### POST /api/plan
Generate a personalized itinerary

**Request Body:**
```json
{
  "user": {
    "name": "Asha",
    "language": "en",
    "currency": "INR"
  },
  "budget_total": 25000,
  "travel_dates": ["2025-11-05", "2025-11-08"],
  "location_base": "Varanasi, India",
  "interests": ["heritage", "food"],
  "must_visit": ["Kashi Vishwanath Temple"],
  "mobility": "none",
  "priority": "rich_experience",
  "booking_preferences": {
    "accommodation_class": "mid",
    "transport": "train",
    "refundable": true
  },
  "realtime_sensitivity": "medium"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "trip_id": "uuid",
    "user": { "name": "", "language": "", "currency": "" },
    "summary": {
      "total_cost": 0.0,
      "currency": "INR",
      "duration_days": 0,
      "main_themes": [],
      "human": "120-word summary text",
      "top_3_justifications": ["reason1", "reason2", "reason3"]
    },
    "days": [
      {
        "date": "2025-10-01",
        "day_index": 1,
        "segments": [
          {
            "time_start": "09:00",
            "time_end": "11:30",
            "type": "visit",
            "title": "Qutub Minar",
            "place_id": "place_id",
            "address": "string",
            "estimated_cost": 200,
            "notes": "short note",
            "booking_reference": null
          }
        ],
        "daily_cost": 0.0,
        "hidden_gem": "short description"
      }
    ],
    "bookable_items": [
      {
        "type": "accommodation",
        "provider": "EMT",
        "inventory_id": "EMT-12345",
        "price": 3000,
        "currency": "INR",
        "cancellable": true,
        "book_after_payment": true
      }
    ],
    "alternatives": {
      "budget_opt": { /* same structure */ },
      "comfort_opt": { /* same structure */ }
    },
    "warnings": ["weather: heavy rain forecast"],
    "meta": { "token_usage_estimate": 0, "generator_version": "heuristic-v1" }
  }
}
```

#### POST /api/plan/replan
Replan itinerary based on real-time events

**Request Body:**
```json
{
  "trip_id": "uuid",
  "event_type": "weather|delay|cancellation",
  "event_data": {
    "date": "2025-10-02",
    "severity": "high",
    "description": "Heavy rain expected"
  }
}
```

#### POST /api/book
Book itinerary items

**Request Body:**
```json
{
  "trip_id": "uuid",
  "payment_token": "valid_payment_token",
  "idempotency_key": "unique_key"
}
```

### Mock EMT Service

#### POST /api/emt/inventory
Get available inventory

#### POST /api/emt/book
Book an item

#### POST /api/emt/cancel
Cancel a booking

### Payment Service

#### POST /api/payment/verify-stub
Verify payment (mock implementation)

#### POST /api/payment/create-intent
Create payment intent

## 🔧 API Testing with cURL

### Health Check Endpoints

#### Server Health Check
```bash
curl -X GET http://localhost:4000/health
```

#### AI Service Health Check
```bash
curl -X GET http://localhost:4000/ai/health
```

### Core Itinerary Endpoints

#### Generate Itinerary
```bash
curl -X POST http://localhost:4000/api/plan \
  -H "Content-Type: application/json" \
  -d '{
    "user": {
      "name": "Asha",
      "language": "en",
      "currency": "INR"
    },
    "budget_total": 25000,
    "travel_dates": ["2025-11-05", "2025-11-08"],
    "location_base": "Varanasi, India",
    "interests": ["heritage", "food"],
    "must_visit": ["Kashi Vishwanath Temple"],
    "mobility": "none",
    "priority": "rich_experience",
    "booking_preferences": {
      "accommodation_class": "mid",
      "transport": "train",
      "refundable": true
    },
    "realtime_sensitivity": "medium"
  }'
```

#### Replan Itinerary
```bash
curl -X POST http://localhost:4000/api/plan/replan \
  -H "Content-Type: application/json" \
  -d '{
    "trip_id": "trip-123",
    "event_type": "weather",
    "event_data": {
      "date": "2025-10-02",
      "severity": "high",
      "description": "Heavy rain expected"
    }
  }'
```

### AI-Powered Endpoints

#### Generate AI Itinerary
```bash
curl -X POST http://localhost:4000/api/ai/plan \
  -H "Content-Type: application/json" \
  -d '{
    "user": {
      "name": "John",
      "language": "en",
      "currency": "USD"
    },
    "budget_total": 5000,
    "travel_dates": ["2025-12-01", "2025-12-05"],
    "location_base": "New York, USA",
    "interests": ["culture", "food", "nightlife"],
    "must_visit": ["Central Park", "Times Square"],
    "mobility": "none",
    "priority": "comfort",
    "booking_preferences": {
      "accommodation_class": "luxury",
      "transport": "taxi",
      "refundable": true
    },
    "realtime_sensitivity": "low"
  }'
```

#### AI Replan Itinerary
```bash
curl -X POST http://localhost:4000/api/ai/replan \
  -H "Content-Type: application/json" \
  -d '{
    "trip_id": "ai-trip-456",
    "event_type": "delay",
    "event_data": {
      "date": "2025-12-02",
      "severity": "medium",
      "description": "Flight delayed by 3 hours"
    }
  }'
```

#### Get AI Service Status
```bash
curl -X GET http://localhost:4000/api/ai/health
```

#### List Available AI Backends
```bash
curl -X GET http://localhost:4000/api/ai/backends
```

#### Switch AI Backend
```bash
curl -X POST http://localhost:4000/api/ai/switch-backend \
  -H "Content-Type: application/json" \
  -d '{
    "backend": "openai"
  }'
```

#### Test AI Service
```bash
curl -X POST http://localhost:4000/api/ai/test
```

### Booking Endpoints

#### Book Itinerary
```bash
curl -X POST http://localhost:4000/api/book \
  -H "Content-Type: application/json" \
  -d '{
    "trip_id": "trip-123",
    "payment_token": "valid_payment_token",
    "idempotency_key": "booking-123-456"
  }'
```

#### Get Booking Status
```bash
curl -X GET http://localhost:4000/api/book/trip-123
```

### EMT Service Endpoints

#### Get Inventory
```bash
curl -X POST http://localhost:4000/api/emt/inventory \
  -H "Content-Type: application/json" \
  -d '{
    "type": "accommodation",
    "location": "Varanasi, India",
    "start_date": "2025-11-05",
    "end_date": "2025-11-08"
  }'
```

#### Book Item
```bash
curl -X POST http://localhost:4000/api/emt/book \
  -H "Content-Type: application/json" \
  -d '{
    "inventory_id": "EMT-ACC-002",
    "user_info": {
      "trip_id": "trip-123",
      "payment_token": "valid_payment_token"
    },
    "idempotency_key": "emt-booking-123"
  }'
```

#### Cancel Booking
```bash
curl -X POST http://localhost:4000/api/emt/cancel \
  -H "Content-Type: application/json" \
  -d '{
    "booking_id": "booking-123"
  }'
```

#### Get Booking Status
```bash
curl -X GET http://localhost:4000/api/emt/status/booking-123
```

### Payment Endpoints

#### Verify Payment (Stub)
```bash
curl -X POST http://localhost:4000/api/payment/verify-stub \
  -H "Content-Type: application/json" \
  -d '{
    "payment_token": "valid_payment_token",
    "amount": 10000,
    "currency": "INR"
  }'
```

#### Create Payment Intent
```bash
curl -X POST http://localhost:4000/api/payment/create-intent \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 15000,
    "currency": "INR",
    "trip_id": "trip-123"
  }'
```

#### Process Refund
```bash
curl -X POST http://localhost:4000/api/payment/refund \
  -H "Content-Type: application/json" \
  -d '{
    "payment_id": "pay_123456789",
    "amount": 5000,
    "reason": "cancellation"
  }'
```

### Quick Test Script

You can also test all endpoints with this bash script:

```bash
#!/bin/bash
echo "Testing AI Trip Planner API..."

# Health checks
echo "1. Testing health endpoints..."
curl -s http://localhost:4000/health | jq
curl -s http://localhost:4000/ai/health | jq

# Generate itinerary
echo "2. Testing itinerary generation..."
curl -s -X POST http://localhost:4000/api/plan \
  -H "Content-Type: application/json" \
  -d '{
    "user": {"name": "Test User", "language": "en", "currency": "INR"},
    "budget_total": 20000,
    "travel_dates": ["2025-12-01", "2025-12-03"],
    "location_base": "Delhi, India",
    "interests": ["heritage", "food"],
    "must_visit": ["Red Fort"],
    "mobility": "none",
    "priority": "rich_experience",
    "booking_preferences": {
      "accommodation_class": "mid",
      "transport": "train",
      "refundable": true
    },
    "realtime_sensitivity": "medium"
  }' | jq

echo "API testing completed!"
```

## 🎯 Demo Flow

1. **Fill Form**: Enter trip details, budget, interests, and preferences
2. **Generate Itinerary**: Click "Generate My Itinerary" to create personalized plan
3. **View Map**: See POIs and routes on interactive Google Map
4. **Review Costs**: Check detailed cost breakdown
5. **Book Items**: Click "Book All" to simulate payment and booking
6. **Simulate Events**: Use realtime simulator to test replanning

## 🧪 Testing

### Unit Tests
```bash
cd server
npm test
```

### Test Coverage
- Itinerary generator scoring logic
- Budget validation
- Weather warning detection
- Cost calculation
- POI allocation

## 🔧 Configuration

### Google Maps API Setup
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Enable Maps JavaScript API and Places API
3. Create API key and restrict it to your domain
4. Add the key to your environment variables

### OpenWeatherMap API (Optional)
1. Sign up at [OpenWeatherMap](https://openweathermap.org/api)
2. Get your API key
3. Add it to your environment variables

## 🚀 Production Deployment

### Backend Deployment
1. Set up environment variables in production
2. Configure CORS for your frontend domain
3. Set up proper logging and monitoring
4. Replace mock services with real APIs

### Frontend Deployment
1. Build the production bundle: `npm run build`
2. Deploy to your hosting service (Vercel, Netlify, etc.)
3. Configure environment variables
4. Update API base URL

### Integration Points
- **Razorpay Integration**: Replace mock payment with Razorpay SDK
- **Stripe Integration**: Replace mock payment with Stripe SDK
- **Real EMT Service**: Replace mock EMT service with actual booking APIs
- **Database**: Replace in-memory storage with Firestore or PostgreSQL

## 📝 Sample Data

### Quick Start Presets
- **Jaipur Heritage**: 4 days, ₹20,000, heritage & food focus
- **Varanasi Spiritual**: 3 days, ₹15,000, spiritual & cultural
- **Goa Adventure**: 5 days, ₹30,000, adventure & nightlife

### Example Itinerary
The system generates detailed day-by-day itineraries with:
- Time slots for each activity
- Cost estimates
- Travel time between locations
- Weather-aware suggestions
- Hidden gem recommendations

## 🐛 Troubleshooting

### Common Issues

1. **Google Maps not loading**
   - Check API key configuration
   - Ensure Maps JavaScript API is enabled
   - Verify domain restrictions

2. **API calls failing**
   - Check server is running on port 4000
   - Verify CORS configuration
   - Check network connectivity

3. **Payment simulation not working**
   - Use "valid_payment_token" as payment token
   - Check browser console for errors

### Debug Mode
Enable debug logging by setting `NODE_ENV=development` in your environment variables.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- Google Maps Platform for location services
- OpenWeatherMap for weather data
- React and Vite teams for the excellent frontend tooling
- Tailwind CSS for the utility-first CSS framework

---

**Note**: This is a prototype for demonstration purposes. For production use, implement proper security measures, error handling, and integrate with real payment and booking services.
