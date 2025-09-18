const BaseTool = require('./BaseTool');
const placesService = require('../../placesService');

class PlacesTools extends BaseTool {
  constructor() {
    super();
  }

  getAvailableMethods() {
    return [
      'search_places',
      'get_place_details',
      'find_nearby_places',
      'get_place_reviews'
    ];
  }

  getMethodDescription(method) {
    const descriptions = {
      'search_places': 'Search for places by interest, type, or keyword',
      'get_place_details': 'Get detailed information about a specific place',
      'find_nearby_places': 'Find places near specific coordinates',
      'get_place_reviews': 'Get reviews and ratings for a place'
    };
    return descriptions[method] || 'Places tool method';
  }

  getMethodParameters(method) {
    const parameters = {
      'search_places': {
        query: { type: 'string', required: true, description: 'Search query or interest type' },
        location: { type: 'string', required: false, description: 'Location to search in' },
        radius: { type: 'number', required: false, description: 'Search radius in meters (default: 5000)' }
      },
      'get_place_details': {
        place_id: { type: 'string', required: true, description: 'Google Place ID' }
      },
      'find_nearby_places': {
        lat: { type: 'number', required: true, description: 'Latitude coordinate' },
        lng: { type: 'number', required: true, description: 'Longitude coordinate' },
        interest: { type: 'string', required: true, description: 'Type of places to find (heritage, food, culture, etc.)' },
        radius: { type: 'number', required: false, description: 'Search radius in meters (default: 5000)' }
      },
      'get_place_reviews': {
        place_id: { type: 'string', required: true, description: 'Google Place ID' }
      }
    };
    return parameters[method] || {};
  }

  async search_places(parameters) {
    try {
      this.validateParameters(parameters, ['query']);
      
      const { query, location, radius = 5000 } = parameters;
      
      // If location is provided, geocode it first
      let lat, lng;
      if (location) {
        const geocodeData = await placesService.geocodeLocation(location);
        lat = geocodeData.lat;
        lng = geocodeData.lng;
      } else {
        // Default to a central location if no location specified
        lat = 25.3176; // Varanasi
        lng = 82.9739;
      }
      
      // Search for places
      const places = await placesService.findNearbyPlaces(lat, lng, query, radius);
      
      return this.formatResponse({
        query: query,
        location: location || 'Default location',
        coordinates: { lat, lng },
        radius: radius,
        places: places,
        total_found: places.length
      }, true, `Found ${places.length} places for "${query}"`);
      
    } catch (error) {
      return this.handleError(error, 'search_places');
    }
  }

  async get_place_details(parameters) {
    try {
      this.validateParameters(parameters, ['place_id']);
      
      const { place_id } = parameters;
      const details = await placesService.getPlaceDetails(place_id);
      
      return this.formatResponse(details, true, `Retrieved details for place ${place_id}`);
      
    } catch (error) {
      return this.handleError(error, 'get_place_details');
    }
  }

  async find_nearby_places(parameters) {
    try {
      this.validateParameters(parameters, ['lat', 'lng', 'interest']);
      
      const { lat, lng, interest, radius = 5000 } = parameters;
      const places = await placesService.findNearbyPlaces(lat, lng, interest, radius);
      
      return this.formatResponse({
        coordinates: { lat, lng },
        interest: interest,
        radius: radius,
        places: places,
        total_found: places.length
      }, true, `Found ${places.length} ${interest} places nearby`);
      
    } catch (error) {
      return this.handleError(error, 'find_nearby_places');
    }
  }

  async get_place_reviews(parameters) {
    try {
      this.validateParameters(parameters, ['place_id']);
      
      const { place_id } = parameters;
      const details = await placesService.getPlaceDetails(place_id);
      
      // Extract reviews from place details
      const reviews = details.reviews || [];
      
      return this.formatResponse({
        place_id: place_id,
        place_name: details.name,
        reviews: reviews,
        total_reviews: reviews.length,
        average_rating: details.rating
      }, true, `Retrieved ${reviews.length} reviews for ${details.name}`);
      
    } catch (error) {
      return this.handleError(error, 'get_place_reviews');
    }
  }
}

module.exports = PlacesTools;
