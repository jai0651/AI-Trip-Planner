const axios = require('axios');

class WeatherService {
  constructor() {
    this.apiKey = process.env.OPENWEATHER_API_KEY;
    this.baseUrl = 'https://api.openweathermap.org/data/2.5';
    this.cache = new Map();
    this.cacheTimeout = 10 * 60 * 1000; // 10 minutes
  }

  async getWeatherForecast(lat, lng, dates) {
    const cacheKey = `weather:${lat},${lng}:${dates.join(',')}`;
    const cached = this.getCached(cacheKey);
    if (cached) return cached;

    try {
   
      const url = `${this.baseUrl}/onecall`;
      const params = {
        lat,
        lon: lng,
        exclude: 'minutely,hourly,alerts,current',
        units: 'metric',
        appid: this.apiKey
      };
      const response = await axios.get(url, { params });
      const daily = response.data && response.data.daily ? response.data.daily : [];

      // Map OpenWeather's daily forecast to requested dates
      // OpenWeather daily[0] is today, daily[1] is tomorrow, etc.
      // Each daily[i].dt is a unix timestamp (UTC, seconds)
      const forecast = [];
      const dateToIndex = {};
      daily.forEach((day, idx) => {
        const dateStr = new Date(day.dt * 1000).toISOString().slice(0, 10);
        dateToIndex[dateStr] = idx;
      });

      for (const date of dates) {
        // Try to find the matching forecast for the date
        let idx = dateToIndex[date];
        if (typeof idx === 'undefined') {
          // If not found, fallback to closest available
          idx = 0;
        }
        const day = daily[idx];
        if (day) {
          forecast.push({
            date: date,
            temperature: {
              min: day.temp.min,
              max: day.temp.max
            },
            humidity: day.humidity,
            precipitation_probability: day.pop, // probability of precipitation (0-1)
            description: day.weather && day.weather[0] ? day.weather[0].description : '',
            wind_speed: day.wind_speed,
            condition: day.weather && day.weather[0] ? day.weather[0].main.toLowerCase() : ''
          });
        } else {
          // fallback to mock if not enough data
          forecast.push({
            date: date,
            temperature: { min: 20, max: 30 },
            humidity: 60,
            precipitation_probability: 0,
            description: 'No data',
            wind_speed: 0,
            condition: 'unknown'
          });
        }
      }
      
      this.setCached(cacheKey, forecast);
      return forecast;
    } catch (error) {
      console.error('Weather forecast error:', error.message);
      // Return mock data as fallback
      return this.generateMockForecast(dates);
    }
  }

  generateMockForecast(dates) {
    const forecast = [];
    
    dates.forEach((date, index) => {
      // Simulate weather patterns
      const isWeekend = new Date(date).getDay() === 0 || new Date(date).getDay() === 6;
      const baseRainChance = isWeekend ? 0.3 : 0.2;
      const rainChance = baseRainChance + (Math.random() * 0.4);
      
      forecast.push({
        date: date,
        temperature: {
          min: 15 + Math.random() * 10,
          max: 25 + Math.random() * 15
        },
        humidity: 40 + Math.random() * 40,
        precipitation_probability: rainChance,
        description: rainChance > 0.6 ? 'Heavy rain expected' : 
                    rainChance > 0.3 ? 'Light rain possible' : 'Clear skies',
        wind_speed: 5 + Math.random() * 15,
        conditions: rainChance > 0.6 ? 'rain' : 
                   rainChance > 0.3 ? 'clouds' : 'clear'
      });
    });

    return forecast;
  }

  async getCurrentWeather(lat, lng) {
    const cacheKey = `current:${lat},${lng}`;
    const cached = this.getCached(cacheKey);
    if (cached) return cached;

    try {
      // Mock current weather
      const currentWeather = {
        temperature: 20 + Math.random() * 15,
        humidity: 50 + Math.random() * 30,
        description: 'Partly cloudy',
        wind_speed: 8 + Math.random() * 10,
        conditions: 'clouds'
      };

      this.setCached(cacheKey, currentWeather);
      return currentWeather;
    } catch (error) {
      console.error('Current weather error:', error.message);
      return {
        temperature: 22,
        humidity: 60,
        description: 'Clear',
        wind_speed: 5,
        conditions: 'clear'
      };
    }
  }

  checkWeatherWarnings(forecast) {
    const warnings = [];
    
    Object.entries(forecast).forEach(([date, weather]) => {
      if (weather.precipitation_probability > 0.6) {
        warnings.push({
          type: 'weather',
          date: date,
          severity: weather.precipitation_probability > 0.8 ? 'high' : 'medium',
          message: `Heavy rain forecast for ${date} (${Math.round(weather.precipitation_probability * 100)}% chance)`,
          suggested_alternatives: [
            'Visit indoor museums and galleries',
            'Explore covered markets and shopping centers',
            'Enjoy spa and wellness activities',
            'Take a cooking class or food tour'
          ]
        });
      }
    });

    return warnings;
  }

  getCached(key) {
    const cached = this.cache.get(key);
    if (cached && Date.now() - cached.timestamp < this.cacheTimeout) {
      return cached.data;
    }
    this.cache.delete(key);
    return null;
  }

  setCached(key, data) {
    this.cache.set(key, {
      data,
      timestamp: Date.now()
    });
  }
}

module.exports = new WeatherService();
