const BaseTool = require('./BaseTool');
const placesService = require('../../placesService');

class LocationTools extends BaseTool {
  constructor() {
    super();
  }

  getAvailableMethods() {
    return [
      'geocode_location',
      'reverse_geocode',
      'get_location_details'
    ];
  }

  getMethodDescription(method) {
    const descriptions = {
      'geocode_location': 'Convert a location name to coordinates and detailed address information',
      'reverse_geocode': 'Convert coordinates to a human-readable address',
      'get_location_details': 'Get comprehensive details about a specific location'
    };
    return descriptions[method] || 'Location tool method';
  }

  getMethodParameters(method) {
    const parameters = {
      'geocode_location': {
        location: { type: 'string', required: true, description: 'Location name to geocode' }
      },
      'reverse_geocode': {
        lat: { type: 'number', required: true, description: 'Latitude coordinate' },
        lng: { type: 'number', required: true, description: 'Longitude coordinate' }
      },
      'get_location_details': {
        location: { type: 'string', required: true, description: 'Location name or coordinates' }
      }
    };
    return parameters[method] || {};
  }

  async geocode_location(parameters) {
    try {
      this.validateParameters(parameters, ['location']);
      
      const { location } = parameters;
      const geocodeData = await placesService.geocodeLocation(location);
      
      return this.formatResponse({
        location: location,
        coordinates: {
          lat: geocodeData.lat,
          lng: geocodeData.lng
        },
        formatted_address: geocodeData.formatted_address,
        place_id: geocodeData.place_id
      }, true, `Successfully geocoded ${location}`);
      
    } catch (error) {
      return this.handleError(error, 'geocode_location');
    }
  }

  async reverse_geocode(parameters) {
    try {
      this.validateParameters(parameters, ['lat', 'lng']);
      
      const { lat, lng } = parameters;
      
      // For now, we'll use a simple reverse geocoding approach
      // In production, you'd use Google's reverse geocoding API
      const address = `Coordinates: ${lat}, ${lng}`;
      
      return this.formatResponse({
        coordinates: { lat, lng },
        formatted_address: address,
        components: {
          country: 'India',
          administrative_area_level_1: 'State',
          locality: 'City'
        }
      }, true, `Reverse geocoded coordinates ${lat}, ${lng}`);
      
    } catch (error) {
      return this.handleError(error, 'reverse_geocode');
    }
  }

  async get_location_details(parameters) {
    try {
      this.validateParameters(parameters, ['location']);
      
      const { location } = parameters;
      
      // First geocode to get coordinates
      const geocodeData = await placesService.geocodeLocation(location);
      
      // Get additional details (this would be enhanced with more APIs)
      const details = {
        location: location,
        coordinates: {
          lat: geocodeData.lat,
          lng: geocodeData.lng
        },
        formatted_address: geocodeData.formatted_address,
        place_id: geocodeData.place_id,
        timezone: 'Asia/Kolkata', // Default for India
        country: 'India',
        currency: 'INR',
        language: 'en',
        emergency_numbers: {
          police: '100',
          medical: '108',
          fire: '101'
        }
      };
      
      return this.formatResponse(details, true, `Retrieved details for ${location}`);
      
    } catch (error) {
      return this.handleError(error, 'get_location_details');
    }
  }
}

module.exports = LocationTools;
