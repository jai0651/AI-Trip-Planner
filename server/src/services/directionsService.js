const axios = require('axios');

class DirectionsService {
  constructor() {
    this.apiKey = process.env.GOOGLE_MAPS_API_KEY;
    this.baseUrl = 'https://maps.googleapis.com/maps/api';
    this.cache = new Map();
    this.cacheTimeout = 5 * 60 * 1000; // 5 minutes
  }

  async getDirections(origin, destination, mode = 'driving') {
    const cacheKey = `directions:${origin.lat},${origin.lng}:${destination.lat},${destination.lng}:${mode}`;
    const cached = this.getCached(cacheKey);
    if (cached) return cached;

    try {
      const response = await axios.get(`${this.baseUrl}/directions/json`, {
        params: {
          origin: `${origin.lat},${origin.lng}`,
          destination: `${destination.lat},${destination.lng}`,
          mode: mode,
          key: this.apiKey
        }
      });

      if (response.data.status === 'OK' && response.data.routes.length > 0) {
        const route = response.data.routes[0];
        const leg = route.legs[0];
        
        const directionsData = {
          distance: {
            text: leg.distance.text,
            value: leg.distance.value // in meters
          },
          duration: {
            text: leg.duration.text,
            value: leg.duration.value // in seconds
          },
          start_address: leg.start_address,
          end_address: leg.end_address,
          steps: leg.steps.map(step => ({
            instruction: step.html_instructions,
            distance: step.distance,
            duration: step.duration,
            start_location: step.start_location,
            end_location: step.end_location
          })),
          overview_polyline: route.overview_polyline.points
        };

        this.setCached(cacheKey, directionsData);
        return directionsData;
      }
      throw new Error('No route found');
    } catch (error) {
      console.error('Directions error:', error.message);
      throw new Error('Failed to get directions');
    }
  }

  async getDistanceMatrix(origins, destinations, mode = 'driving') {
    const cacheKey = `matrix:${JSON.stringify(origins)}:${JSON.stringify(destinations)}:${mode}`;
    const cached = this.getCached(cacheKey);
    if (cached) return cached;

    try {
      const response = await axios.get(`${this.baseUrl}/distancematrix/json`, {
        params: {
          origins: origins.map(origin => `${origin.lat},${origin.lng}`).join('|'),
          destinations: destinations.map(dest => `${dest.lat},${dest.lng}`).join('|'),
          mode: mode,
          key: this.apiKey
        }
      });

      if (response.data.status === 'OK') {
        const matrixData = {
          rows: response.data.rows.map(row => 
            row.elements.map(element => ({
              distance: element.distance ? {
                text: element.distance.text,
                value: element.distance.value
              } : null,
              duration: element.duration ? {
                text: element.duration.text,
                value: element.duration.value
              } : null,
              status: element.status
            }))
          )
        };

        this.setCached(cacheKey, matrixData);
        return matrixData;
      }
      throw new Error('Distance matrix failed');
    } catch (error) {
      console.error('Distance matrix error:', error.message);
      throw new Error('Failed to get distance matrix');
    }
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

module.exports = new DirectionsService();
