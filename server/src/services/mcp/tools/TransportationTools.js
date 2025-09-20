const BaseTool = require('./BaseTool');
const distanceMatrixService = require('../../distanceMatrixService');

class TransportationTools extends BaseTool {
  constructor() {
    super();
  }

  getAvailableMethods() {
    return [
      'estimate_travel_time',
      'calculate_travel_matrix',
      'find_transport_options'
    ];
  }

  getMethodDescription(method) {
    const descriptions = {
      'estimate_travel_time': 'Estimate travel time between two locations',
      'calculate_travel_matrix': 'Calculate travel times between multiple locations (for itinerary optimization)',
      'find_transport_options': 'Find available transportation options'
    };
    return descriptions[method] || 'Transportation tool method';
  }

  getMethodParameters(method) {
    const parameters = {
      'estimate_travel_time': {
        origin: { type: 'object', required: true, description: 'Origin coordinates {lat, lng}' },
        destination: { type: 'object', required: true, description: 'Destination coordinates {lat, lng}' },
        mode: { type: 'string', required: false, description: 'Transport mode (driving, walking, transit)' }
      },
      'calculate_travel_matrix': {
        origins: { type: 'array', required: true, description: 'Array of origin coordinates [{lat, lng}, ...]' },
        destinations: { type: 'array', required: true, description: 'Array of destination coordinates [{lat, lng}, ...]' },
        mode: { type: 'string', required: false, description: 'Transport mode (driving, walking, transit)' }
      },
      'find_transport_options': {
        location: { type: 'string', required: true, description: 'Location to search from' },
        destination: { type: 'string', required: false, description: 'Destination (optional)' }
      }
    };
    return parameters[method] || {};
  }

  async calculate_travel_matrix(parameters) {
    try {
      this.validateParameters(parameters, ['origins', 'destinations']);
      
      const { origins, destinations, mode = 'driving' } = parameters;
      const matrix = await distanceMatrixService.getDistanceMatrix(origins, destinations, mode);
      
      return this.formatResponse({
        origins: origins,
        destinations: destinations,
        mode: mode,
        matrix: matrix,
        total_origins: origins.length,
        total_destinations: destinations.length
      }, true, `Calculated travel matrix for ${origins.length} origins and ${destinations.length} destinations`);
      
    } catch (error) {
      return this.handleError(error, 'calculate_travel_matrix');
    }
  }

  async estimate_travel_time(parameters) {
    try {
      this.validateParameters(parameters, ['origin', 'destination']);
      
      const { origin, destination, mode = 'driving' } = parameters;
      
      // Use Distance Matrix API for accurate travel time estimation
      const matrix = await distanceMatrixService.getDistanceMatrix([origin], [destination], mode);
      
      if (matrix && matrix.rows && matrix.rows[0] && matrix.rows[0][0]) {
        const result = matrix.rows[0][0];
        
        return this.formatResponse({
          origin: origin,
          destination: destination,
          mode: mode,
          distance: result.distance,
          duration: result.duration,
          status: result.status
        }, true, `Estimated travel time: ${result.duration?.text || 'Unknown'}`);
      } else {
        // Fallback to simple calculation
        const distance = this.calculateDistance(
          origin.lat, origin.lng,
          destination.lat, destination.lng
        );
        
        const estimatedTime = this.estimateTimeByMode(distance, mode);
        
        return this.formatResponse({
          origin: origin,
          destination: destination,
          mode: mode,
          distance_km: Math.round(distance / 1000 * 100) / 100,
          estimated_time_minutes: estimatedTime,
          estimated_time_hours: Math.round(estimatedTime / 60 * 100) / 100,
          fallback: true
        }, true, `Estimated travel time: ${estimatedTime} minutes (fallback)`);
      }
      
    } catch (error) {
      return this.handleError(error, 'estimate_travel_time');
    }
  }

  async find_transport_options(parameters) {
    try {
      this.validateParameters(parameters, ['location']);
      
      const { location, destination } = parameters;
      
      // Mock transport options
      const transportOptions = [
        {
          type: 'taxi',
          name: 'Local Taxi',
          estimated_cost: 200,
          duration_minutes: 15,
          availability: '24/7'
        },
        {
          type: 'metro',
          name: 'Metro Rail',
          estimated_cost: 50,
          duration_minutes: 25,
          availability: '06:00-23:00'
        },
        {
          type: 'bus',
          name: 'Public Bus',
          estimated_cost: 20,
          duration_minutes: 35,
          availability: '05:00-22:00'
        },
        {
          type: 'walking',
          name: 'Walking',
          estimated_cost: 0,
          duration_minutes: 20,
          availability: 'Always'
        }
      ];
      
      return this.formatResponse({
        location: location,
        destination: destination,
        options: transportOptions,
        total_options: transportOptions.length
      }, true, `Found ${transportOptions.length} transport options`);
      
    } catch (error) {
      return this.handleError(error, 'find_transport_options');
    }
  }

  // Helper methods
  calculateDistance(lat1, lng1, lat2, lng2) {
    const R = 6371e3; // Earth's radius in meters
    const φ1 = lat1 * Math.PI/180;
    const φ2 = lat2 * Math.PI/180;
    const Δφ = (lat2-lat1) * Math.PI/180;
    const Δλ = (lng2-lng1) * Math.PI/180;

    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

    return R * c;
  }

  estimateTimeByMode(distance, mode) {
    const speeds = {
      'walking': 5, // km/h
      'driving': 30, // km/h
      'transit': 20, // km/h
      'cycling': 15 // km/h
    };
    
    const speed = speeds[mode] || speeds.driving;
    const distanceKm = distance / 1000;
    return Math.round((distanceKm / speed) * 60);
  }
}

module.exports = TransportationTools;
