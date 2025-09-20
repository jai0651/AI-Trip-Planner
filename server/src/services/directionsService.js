const axios = require('axios');

class DirectionsService {
  constructor() {
    this.apiKey = process.env.GOOGLE_MAPS_API_KEY;
    this.baseUrl = 'https://routes.googleapis.com';
    this.cache = new Map();
    this.cacheTimeout = 5 * 60 * 1000; // 5 minutes
  }

  async getDirections(origin, destination, mode = 'driving') {
    const cacheKey = `directions:${origin.lat},${origin.lng}:${destination.lat},${destination.lng}:${mode}`;
    const cached = this.getCached(cacheKey);
    if (cached) return cached;

    try {
      const response = await this.getRoutesAPI(origin, destination, mode);
      if (response) {
        this.setCached(cacheKey, response);
        return response;
      }
      throw new Error('No route found');
    } catch (error) {
      console.error('Routes API error:', error.message);
      console.warn('Routes API failed, using fallback');
      return this.getFallbackDirections(origin, destination, mode);
    }
  }

  async getRoutesAPI(origin, destination, mode) {
    // Map mode to Routes API travel mode
    const travelModeMap = {
      'driving': 'DRIVE',
      'walking': 'WALK',
      'bicycling': 'BICYCLE',
      'transit': 'TRANSIT'
    };

    const requestBody = {
      origin: {
        location: {
          latLng: {
            latitude: origin.lat,
            longitude: origin.lng
          }
        }
      },
      destination: {
        location: {
          latLng: {
            latitude: destination.lat,
            longitude: destination.lng
          }
        }
      },
      travelMode: travelModeMap[mode] || 'DRIVE',
      routingPreference: 'TRAFFIC_AWARE_OPTIMAL',
      computeAlternativeRoutes: false,
      routeModifiers: {
        avoidTolls: false,
        avoidHighways: false,
        avoidFerries: false
      }
    };

    const response = await axios.post(`${this.baseUrl}/directions/v2:computeRoutes`, requestBody, {
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': this.apiKey,
        'X-Goog-FieldMask': 'routes.duration,routes.distanceMeters,routes.polyline.encodedPolyline,routes.legs.steps.distanceMeters,routes.legs.steps.staticDuration,routes.legs.steps.polyline.encodedPolyline,routes.legs.steps.navigationInstruction,routes.legs.startLocation,routes.legs.endLocation'
      }
    });

    if (response.data && response.data.routes && response.data.routes.length > 0) {
      const route = response.data.routes[0];
      const leg = route.legs[0];
      
      // Convert Routes API response to match expected format
      const directionsData = {
        distance: {
          text: this.formatDistance(route.distanceMeters),
          value: route.distanceMeters
        },
        duration: {
          text: this.formatDuration(route.duration),
          value: this.parseDuration(route.duration)
        },
        start_address: this.formatLocation(leg.startLocation),
        end_address: this.formatLocation(leg.endLocation),
        steps: leg.steps.map(step => ({
          instruction: step.navigationInstruction?.instructions || 'Continue',
          distance: {
            text: this.formatDistance(step.distanceMeters),
            value: step.distanceMeters
          },
          duration: {
            text: this.formatDuration(step.staticDuration),
            value: this.parseDuration(step.staticDuration)
          },
          start_location: {
            lat: step.startLocation.latLng.latitude,
            lng: step.startLocation.latLng.longitude
          },
          end_location: {
            lat: step.endLocation.latLng.latitude,
            lng: step.endLocation.latLng.longitude
          }
        })),
        overview_polyline: route.polyline.encodedPolyline
      };

      return directionsData;
    }
    
    return null;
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

  formatDistance(meters) {
    if (meters < 1000) {
      return `${meters} m`;
    } else {
      return `${(meters / 1000).toFixed(1)} km`;
    }
  }

  formatDuration(duration) {
    if (typeof duration === 'string') {
      return duration; // Already formatted
    }
    
    const seconds = this.parseDuration(duration);
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    } else {
      return `${minutes} mins`;
    }
  }

  parseDuration(duration) {
    if (typeof duration === 'number') {
      return duration;
    }
    
    if (typeof duration === 'string') {
      // Parse duration string like "15 mins" or "1h 30m"
      const match = duration.match(/(\d+)h?\s*(\d+)?\s*m/);
      if (match) {
        const hours = parseInt(match[1]) || 0;
        const minutes = parseInt(match[2]) || 0;
        return hours * 3600 + minutes * 60;
      }
    }
    
    return 0;
  }

  formatLocation(location) {
    if (location.address) {
      return location.address;
    }
    
    if (location.latLng) {
      return `${location.latLng.latitude.toFixed(4)}, ${location.latLng.longitude.toFixed(4)}`;
    }
    
    return 'Unknown location';
  }

  getFallbackDirections(origin, destination, mode) {
    console.log(`Using fallback directions from ${origin} to ${destination}`);
    return {
      origin: origin,
      destination: destination,
      mode: mode,
      distance: { text: '5.2 km', value: 5200 },
      duration: { text: '15 mins', value: 900 },
      steps: [
        {
          instruction: `Head towards ${destination}`,
          distance: { text: '2.1 km', value: 2100 },
          duration: { text: '6 mins', value: 360 }
        },
        {
          instruction: `Continue straight`,
          distance: { text: '3.1 km', value: 3100 },
          duration: { text: '9 mins', value: 540 }
        }
      ],
      fallback: true
    };
  }
}

module.exports = new DirectionsService();
