const axios = require('axios');

class DistanceMatrixService {
  constructor() {
    this.apiKey = process.env.GOOGLE_MAPS_API_KEY;
    this.baseUrl = 'https://routes.googleapis.com';
    this.cache = new Map();
    this.cacheTimeout = 5 * 60 * 1000; // 5 minutes
  }

  async getDistanceMatrix(origins, destinations, mode = 'driving') {
    const cacheKey = `matrix:${JSON.stringify(origins)}:${JSON.stringify(destinations)}:${mode}`;
    const cached = this.getCached(cacheKey);
    if (cached) return cached;

    try {
      const response = await this.getRoutesDistanceMatrix(origins, destinations, mode);
      if (response) {
        this.setCached(cacheKey, response);
        return response;
      }
      throw new Error('Distance matrix failed');
    } catch (error) {
      console.error('Distance matrix error:', error.message);
      console.warn('Distance matrix failed, using fallback');
      return this.getFallbackDistanceMatrix(origins, destinations, mode);
    }
  }

  async getRoutesDistanceMatrix(origins, destinations, mode) {
    // Map mode to Routes API travel mode
    const travelModeMap = {
      'driving': 'DRIVE',
      'walking': 'WALK',
      'bicycling': 'BICYCLE',
      'transit': 'TRANSIT'
    };

    // Create origins and destinations in the new format
    const originsFormatted = origins.map(origin => ({
      waypoint: {
        location: {
          latLng: {
            latitude: origin.lat,
            longitude: origin.lng
          }
        }
      }
    }));

    const destinationsFormatted = destinations.map(dest => ({
      waypoint: {
        location: {
          latLng: {
            latitude: dest.lat,
            longitude: dest.lng
          }
        }
      }
    }));

    const requestBody = {
      origins: originsFormatted,
      destinations: destinationsFormatted,
      travelMode: travelModeMap[mode] || 'DRIVE',
      routingPreference: 'TRAFFIC_AWARE'
    };

    const response = await axios.post(`${this.baseUrl}/distanceMatrix/v2:computeRouteMatrix`, requestBody, {
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': this.apiKey,
        'X-Goog-FieldMask': 'originIndex,destinationIndex,duration,distanceMeters,status'
      }
    });

    if (response.data && response.data.routeMatrix) {
      // Convert Routes API response to match expected format
      const matrixData = {
        rows: []
      };

      // Initialize rows array
      for (let i = 0; i < origins.length; i++) {
        matrixData.rows[i] = [];
        for (let j = 0; j < destinations.length; j++) {
          matrixData.rows[i][j] = {
            distance: null,
            duration: null,
            status: 'NOT_FOUND'
          };
        }
      }

      // Fill in the actual data
      response.data.routeMatrix.forEach(route => {
        const originIndex = route.originIndex;
        const destIndex = route.destinationIndex;
        
        if (route.status === 'ROUTE_EXISTS') {
          matrixData.rows[originIndex][destIndex] = {
            distance: {
              text: this.formatDistance(route.distanceMeters),
              value: route.distanceMeters
            },
            duration: {
              text: this.formatDuration(route.duration),
              value: this.parseDuration(route.duration)
            },
            status: 'OK'
          };
        } else {
          matrixData.rows[originIndex][destIndex] = {
            distance: null,
            duration: null,
            status: route.status
          };
        }
      });

      return matrixData;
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

  getFallbackDistanceMatrix(origins, destinations, mode) {
    console.log(`Using fallback distance matrix for ${origins.length} origins and ${destinations.length} destinations`);
    
    const matrixData = {
      rows: []
    };

    // Create fallback matrix with estimated distances
    for (let i = 0; i < origins.length; i++) {
      matrixData.rows[i] = [];
      for (let j = 0; j < destinations.length; j++) {
        // Simple distance calculation (not accurate, just for fallback)
        const distance = Math.sqrt(
          Math.pow(origins[i].lat - destinations[j].lat, 2) + 
          Math.pow(origins[i].lng - destinations[j].lng, 2)
        ) * 111000; // Rough conversion to meters

        matrixData.rows[i][j] = {
          distance: {
            text: this.formatDistance(distance),
            value: Math.round(distance)
          },
          duration: {
            text: `${Math.round(distance / 1000 * 2)} mins`, // Rough estimate
            value: Math.round(distance / 1000 * 2 * 60)
          },
          status: 'OK'
        };
      }
    }

    return matrixData;
  }
}

module.exports = new DistanceMatrixService();
