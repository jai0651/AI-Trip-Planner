# MCP Tools for AI Trip Planner

## 🎯 Overview
This directory contains MCP (Model Context Protocol) tools that the LLM can call dynamically to gather information and perform actions for itinerary generation.

## 🛠️ Available Tools

### 1. **Location Tools**
- `geocode_location` - Convert location names to coordinates
- `reverse_geocode` - Convert coordinates to location names
- `get_location_details` - Get detailed location information

### 2. **Places Tools**
- `search_places` - Search for places by interest/type
- `get_place_details` - Get detailed information about a specific place
- `find_nearby_places` - Find places near coordinates
- `get_place_reviews` - Get reviews and ratings

### 3. **Weather Tools**
- `get_weather_forecast` - Get weather forecast for dates
- `get_current_weather` - Get current weather conditions
- `check_weather_alerts` - Check for weather warnings

### 4. **Transportation Tools**
- `get_directions` - Get directions between locations
- `estimate_travel_time` - Estimate travel time
- `find_transport_options` - Find available transport options

### 5. **Booking Tools**
- `search_accommodation` - Search for hotels/accommodation
- `search_transport` - Search for flights/trains/buses
- `get_availability` - Check availability for dates
- `get_pricing` - Get current pricing information

### 6. **Cost Tools**
- `estimate_activity_cost` - Estimate cost for activities
- `get_currency_rates` - Get current exchange rates
- `calculate_budget_breakdown` - Calculate detailed cost breakdown

### 7. **Personalization Tools**
- `analyze_user_preferences` - Analyze user preferences from profile
- `get_local_insights` - Get local cultural insights
- `find_hidden_gems` - Find off-the-beaten-path places

## 🔄 How It Works

1. **LLM Receives Request**: User asks for itinerary
2. **LLM Plans**: "I need to know the weather, find heritage sites, and check accommodation options"
3. **LLM Calls Tools**: Makes specific tool calls based on what it needs
4. **LLM Synthesizes**: Combines all information to create personalized itinerary
5. **LLM Iterates**: Can make additional tool calls if needed

## 📝 Example Flow

```
User: "Plan a 3-day heritage trip to Varanasi for ₹20,000"

LLM Decision Process:
1. "I need to geocode Varanasi" → calls geocode_location
2. "I need weather forecast" → calls get_weather_forecast  
3. "I need heritage places" → calls search_places(interest: "heritage")
4. "I need accommodation options" → calls search_accommodation
5. "I need to check budget" → calls calculate_budget_breakdown
6. "I need more specific details" → calls get_place_details for top places
7. "I need directions between places" → calls get_directions
8. "I can now create the itinerary" → generates final result
```

## 🎨 Benefits

- **Intelligent**: LLM decides what information it needs
- **Flexible**: Can adapt to different types of requests
- **Efficient**: Only calls tools when needed
- **Extensible**: Easy to add new tools
- **Contextual**: Can make follow-up calls based on initial results
- **Personalized**: Can gather specific information for user preferences
