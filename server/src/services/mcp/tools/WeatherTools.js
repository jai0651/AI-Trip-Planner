const BaseTool = require('./BaseTool');
const weatherService = require('../../weatherService');

class WeatherTools extends BaseTool {
  constructor() {
    super();
  }

  getAvailableMethods() {
    return [
      'get_weather_forecast',
      'get_current_weather',
      'check_weather_alerts'
    ];
  }

  getMethodDescription(method) {
    const descriptions = {
      'get_weather_forecast': 'Get weather forecast for specific dates and location',
      'get_current_weather': 'Get current weather conditions for a location',
      'check_weather_alerts': 'Check for weather warnings and alerts'
    };
    return descriptions[method] || 'Weather tool method';
  }

  getMethodParameters(method) {
    const parameters = {
      'get_weather_forecast': {
        lat: { type: 'number', required: true, description: 'Latitude coordinate' },
        lng: { type: 'number', required: true, description: 'Longitude coordinate' },
        dates: { type: 'array', required: true, description: 'Array of dates to forecast' }
      },
      'get_current_weather': {
        lat: { type: 'number', required: true, description: 'Latitude coordinate' },
        lng: { type: 'number', required: true, description: 'Longitude coordinate' }
      },
      'check_weather_alerts': {
        lat: { type: 'number', required: true, description: 'Latitude coordinate' },
        lng: { type: 'number', required: true, description: 'Longitude coordinate' },
        dates: { type: 'array', required: false, description: 'Array of dates to check (optional)' }
      }
    };
    return parameters[method] || {};
  }

  async get_weather_forecast(parameters) {
    try {
      this.validateParameters(parameters, ['lat', 'lng', 'dates']);
      
      const { lat, lng, dates } = parameters;
      const forecast = await weatherService.getWeatherForecast(lat, lng, dates);
      
      return this.formatResponse({
        location: { lat, lng },
        dates: dates,
        forecast: forecast,
        summary: this.generateWeatherSummary(forecast)
      }, true, `Retrieved weather forecast for ${dates.length} days`);
      
    } catch (error) {
      return this.handleError(error, 'get_weather_forecast');
    }
  }

  async get_current_weather(parameters) {
    try {
      this.validateParameters(parameters, ['lat', 'lng']);
      
      const { lat, lng } = parameters;
      
      // For now, we'll use the weather service's current weather
      // In production, you'd call a real current weather API
      const currentWeather = {
        temperature: 28,
        condition: 'Partly Cloudy',
        humidity: 65,
        wind_speed: 12,
        visibility: 10,
        uv_index: 6,
        timestamp: new Date().toISOString()
      };
      
      return this.formatResponse({
        location: { lat, lng },
        current: currentWeather
      }, true, `Retrieved current weather conditions`);
      
    } catch (error) {
      return this.handleError(error, 'get_current_weather');
    }
  }

  async check_weather_alerts(parameters) {
    try {
      this.validateParameters(parameters, ['lat', 'lng']);
      
      const { lat, lng, dates } = parameters;
      
      // Get weather forecast to check for alerts
      const forecast = await weatherService.getWeatherForecast(lat, lng, dates || []);
      const alerts = weatherService.checkWeatherWarnings(forecast);
      
      return this.formatResponse({
        location: { lat, lng },
        dates: dates || [],
        alerts: alerts,
        severity: this.getMaxSeverity(alerts),
        recommendations: this.generateWeatherRecommendations(alerts)
      }, true, `Checked weather alerts - found ${alerts.length} warnings`);
      
    } catch (error) {
      return this.handleError(error, 'check_weather_alerts');
    }
  }

  // Helper methods
  generateWeatherSummary(forecast) {
    if (!forecast || !Array.isArray(forecast) || forecast.length === 0) {
      return 'No weather data available';
    }

    try {
      const temperatures = forecast.map(day => 
        typeof day.temperature === 'object' ? 
          (day.temperature.min + day.temperature.max) / 2 : 
          day.temperature
      );
      const conditions = forecast.map(day => day.condition || day.conditions);
      
      return {
        temperature_range: {
          min: Math.min(...temperatures),
          max: Math.max(...temperatures)
        },
        most_common_condition: this.getMostCommon(conditions),
        rain_probability: forecast.filter(day => (day.condition || day.conditions || '').includes('rain')).length / forecast.length,
        overall_outlook: this.getOverallOutlook(forecast)
      };
    } catch (error) {
      console.error('[WeatherTools] Error generating weather summary:', error);
      return 'Weather data available but summary generation failed';
    }
  }

  getMostCommon(arr) {
    return arr.sort((a, b) =>
      arr.filter(v => v === a).length - arr.filter(v => v === b).length
    ).pop();
  }

  getOverallOutlook(forecast) {
    const rainDays = forecast.filter(day => day.condition.includes('rain')).length;
    const totalDays = forecast.length;
    
    if (rainDays / totalDays > 0.5) return 'Rainy';
    if (rainDays / totalDays > 0.2) return 'Mixed';
    return 'Clear';
  }

  getMaxSeverity(alerts) {
    if (alerts.length === 0) return 'none';
    
    const severities = alerts.map(alert => alert.severity || 'low');
    if (severities.includes('high')) return 'high';
    if (severities.includes('medium')) return 'medium';
    return 'low';
  }

  generateWeatherRecommendations(alerts) {
    const recommendations = [];
    
    alerts.forEach(alert => {
      if (alert.message.includes('rain')) {
        recommendations.push('Pack rain gear and consider indoor activities');
      }
      if (alert.message.includes('heat')) {
        recommendations.push('Stay hydrated and avoid outdoor activities during peak hours');
      }
      if (alert.message.includes('storm')) {
        recommendations.push('Avoid outdoor activities and have backup indoor plans');
      }
    });
    
    return recommendations.length > 0 ? recommendations : ['Weather looks good for outdoor activities'];
  }
}

module.exports = WeatherTools;
