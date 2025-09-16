const axios = require('axios');

class PlacesService {
  constructor() {
    this.apiKey = process.env.GOOGLE_MAPS_API_KEY;
    this.baseUrl = 'https://maps.googleapis.com/maps/api';
    this.cache = new Map();
    this.cacheTimeout = 5 * 60 * 1000; // 5 minutes
  }

  async geocodeLocation(location) {
    const cacheKey = `geocode:${location}`;
    const cached = this.getCached(cacheKey);
    if (cached) return cached;

    try {
      const response = await axios.get(`${this.baseUrl}/geocode/json`, {
        params: {
          address: location,
          key: this.apiKey
        }
      });

      if (response.data.status === 'OK' && response.data.results.length > 0) {
        const result = response.data.results[0];
        const geocodeData = {
          lat: result.geometry.location.lat,
          lng: result.geometry.location.lng,
          formatted_address: result.formatted_address,
          place_id: result.place_id
        };
        this.setCached(cacheKey, geocodeData);
        return geocodeData;
      }
      throw new Error('Location not found');
    } catch (error) {
      console.error('Geocoding error:', error.message);
      throw new Error('Failed to geocode location');
    }
  }

  async findNearbyPlaces(lat, lng, interest, radius = 5000) {
    const cacheKey = `nearby:${lat},${lng},${interest},${radius}`;
    const cached = this.getCached(cacheKey);
    if (cached) return cached;

    try {
      // Map interests to Google Places types
      const placeTypes = this.mapInterestToPlaceType(interest);
      
      const response = await axios.get(`${this.baseUrl}/place/nearbysearch/json`, {
        params: {
          location: `${lat},${lng}`,
          radius: radius,
          type: placeTypes,
          key: this.apiKey
        }
      });

      if (response.data.status === 'OK') {
        const places = response.data.results
          .filter(place => place.rating >= 4.0)
          .map(place => ({
            place_id: place.place_id,
            name: place.name,
            rating: place.rating,
            user_ratings_total: place.user_ratings_total || 0,
            price_level: place.price_level || 0,
            types: place.types,
            geometry: place.geometry,
            vicinity: place.vicinity,
            business_status: place.business_status
          }));

        this.setCached(cacheKey, places);
        return places;
      }
      throw new Error('No places found');
    } catch (error) {
      console.error('Places search error:', error.message);
      throw new Error('Failed to find nearby places');
    }
  }

  async getPlaceDetails(placeId) {
    const cacheKey = `details:${placeId}`;
    const cached = this.getCached(cacheKey);
    if (cached) return cached;

    try {
      const response = await axios.get(`${this.baseUrl}/place/details/json`, {
        params: {
          place_id: placeId,
          fields: 'name,rating,formatted_address,opening_hours,price_level,reviews,photos',
          key: this.apiKey
        }
      });

      if (response.data.status === 'OK') {
        const place = response.data.result;
        const details = {
          place_id: place.place_id,
          name: place.name,
          rating: place.rating,
          formatted_address: place.formatted_address,
          opening_hours: place.opening_hours,
          price_level: place.price_level,
          reviews: place.reviews || [],
          photos: place.photos || []
        };
        this.setCached(cacheKey, details);
        return details;
      }
      throw new Error('Place details not found');
    } catch (error) {
      console.error('Place details error:', error.message);
      throw new Error('Failed to get place details');
    }
  }

  mapInterestToPlaceType(interest) {
    const interestMap = {
      'heritage': 'museum|art_gallery|church|mosque|temple|historical_site',
      'food': 'restaurant|food|cafe|bakery',
      'nightlife': 'bar|night_club|casino',
      'adventure': 'park|zoo|aquarium|amusement_park',
      'shopping': 'shopping_mall|store|market',
      'nature': 'park|zoo|aquarium|natural_feature',
      'culture': 'museum|art_gallery|theater|library'
    };
    return interestMap[interest] || 'tourist_attraction';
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

module.exports = new PlacesService();
