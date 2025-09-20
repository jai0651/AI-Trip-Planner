const axios = require('axios');

class PlacesService {
  constructor() {
    this.apiKey = process.env.GOOGLE_MAPS_API_KEY;
    this.baseUrl = 'https://places.googleapis.com/v1';
    this.cache = new Map();
    this.cacheTimeout = 5 * 60 * 1000; // 5 minutes
  }

  async geocodeLocation(location) {
    const cacheKey = `geocode:${location}`;
    const cached = this.getCached(cacheKey);
    if (cached) return cached;

    // Check if API key is configured
    if (!this.apiKey || this.apiKey === 'your_google_maps_api_key_here') {
      console.warn('Google Maps API key not configured, using fallback location data');
      return this.getFallbackLocation(location);
    }

    try {
      const response = await this.getPlacesTextSearch(location);
      if (response) {
        this.setCached(cacheKey, response);
        return response;
      }
      throw new Error(`No geocoding results found for "${location}"`);
    } catch (error) {
      console.error('Places API error:', error.message);
      console.warn(`Using fallback location for "${location}"`);
      return this.getFallbackLocation(location);
    }
  }

  async findNearbyPlaces(lat, lng, interest, radius = 5000) {
    const cacheKey = `nearby:${lat},${lng},${interest},${radius}`;
    const cached = this.getCached(cacheKey);
    if (cached) return cached;

    // Check if API key is configured
    if (!this.apiKey || this.apiKey === 'your_google_maps_api_key_here') {
      console.warn('Google Maps API key not configured, using fallback places data');
      return this.getFallbackPlaces(interest);
    }

    try {
      const response = await this.getPlacesNearbySearch(lat, lng, interest, radius);
      if (response) {
        this.setCached(cacheKey, response);
        return response;
      }
      throw new Error(`No places found for interest "${interest}"`);
    } catch (error) {
      console.error('Places API error:', error.message);
      console.warn(`Using fallback places for interest "${interest}"`);
      return this.getFallbackPlaces(interest);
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
      console.warn(`Place details failed for place_id "${placeId}", using fallback`);
      return this.getFallbackPlaceDetails(placeId);
    }
  }

  async getPlacesTextSearch(location) {
    const requestBody = {
      textQuery: location,
      maxResultCount: 1,
      locationBias: {
        region: 'IN' // India region bias
      }
    };

    const response = await axios.post(`${this.baseUrl}/places:searchText`, requestBody, {
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': this.apiKey,
        'X-Goog-FieldMask': 'places.id,places.displayName,places.location,places.formattedAddress'
      }
    });

    if (response.data && response.data.places && response.data.places.length > 0) {
      const place = response.data.places[0];
      return {
        lat: place.location.latitude,
        lng: place.location.longitude,
        formatted_address: place.formattedAddress,
        place_id: place.id
      };
    }
    
    return null;
  }

  async getPlacesNearbySearch(lat, lng, interest, radius) {
    const placeTypes = this.mapInterestToPlaceType(interest);
    
    const requestBody = {
      includedTypes: placeTypes,
      maxResultCount: 20,
      locationRestriction: {
        circle: {
          center: {
            latitude: lat,
            longitude: lng
          },
          radius: radius
        }
      }
    };

    const response = await axios.post(`${this.baseUrl}/places:searchNearby`, requestBody, {
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': this.apiKey,
        'X-Goog-FieldMask': 'places.id,places.displayName,places.rating,places.userRatingCount,places.priceLevel,places.types,places.location,places.formattedAddress,places.businessStatus'
      }
    });

    if (response.data && response.data.places) {
      const places = response.data.places
        .filter(place => place.rating >= 4.0)
        .map(place => ({
          place_id: place.id,
          name: place.displayName.text,
          rating: place.rating,
          user_ratings_total: place.userRatingCount || 0,
          price_level: place.priceLevel || 0,
          types: place.types,
          geometry: {
            location: {
              lat: place.location.latitude,
              lng: place.location.longitude
            }
          },
          vicinity: place.formattedAddress,
          business_status: place.businessStatus
        }));

      return places;
    }
    
    return null;
  }

  mapInterestToPlaceType(interest) {
    const interestMap = {
      'heritage': ['museum', 'art_gallery', 'church', 'mosque', 'temple', 'historical_site'],
      'food': ['restaurant', 'food', 'cafe', 'bakery'],
      'nightlife': ['bar', 'night_club', 'casino'],
      'adventure': ['park', 'zoo', 'aquarium', 'amusement_park'],
      'shopping': ['shopping_mall', 'store', 'market'],
      'nature': ['park', 'zoo', 'aquarium', 'natural_feature'],
      'culture': ['museum', 'art_gallery', 'theater', 'library']
    };
    return interestMap[interest] || ['tourist_attraction'];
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

  // Fallback methods for when API key is not configured
  getFallbackLocation(location) {
    // Common fallback locations for popular destinations
    const fallbackLocations = {
      'varanasi': { lat: 25.3176, lng: 82.9739, formatted_address: 'Varanasi, Uttar Pradesh, India', place_id: 'fallback_varanasi' },
      'varanasi, india': { lat: 25.3176, lng: 82.9739, formatted_address: 'Varanasi, Uttar Pradesh, India', place_id: 'fallback_varanasi' },
      'delhi': { lat: 28.7041, lng: 77.1025, formatted_address: 'New Delhi, Delhi, India', place_id: 'fallback_delhi' },
      'delhi, india': { lat: 28.7041, lng: 77.1025, formatted_address: 'New Delhi, Delhi, India', place_id: 'fallback_delhi' },
      'mumbai': { lat: 19.0760, lng: 72.8777, formatted_address: 'Mumbai, Maharashtra, India', place_id: 'fallback_mumbai' },
      'mumbai, india': { lat: 19.0760, lng: 72.8777, formatted_address: 'Mumbai, Maharashtra, India', place_id: 'fallback_mumbai' },
      'jaipur': { lat: 26.9124, lng: 75.7873, formatted_address: 'Jaipur, Rajasthan, India', place_id: 'fallback_jaipur' },
      'jaipur, india': { lat: 26.9124, lng: 75.7873, formatted_address: 'Jaipur, Rajasthan, India', place_id: 'fallback_jaipur' },
      'goa': { lat: 15.2993, lng: 74.1240, formatted_address: 'Goa, India', place_id: 'fallback_goa' },
      'goa, india': { lat: 15.2993, lng: 74.1240, formatted_address: 'Goa, India', place_id: 'fallback_goa' },
      'bangalore': { lat: 12.9716, lng: 77.5946, formatted_address: 'Bangalore, Karnataka, India', place_id: 'fallback_bangalore' },
      'bangalore, india': { lat: 12.9716, lng: 77.5946, formatted_address: 'Bangalore, Karnataka, India', place_id: 'fallback_bangalore' }
    };

    const locationKey = location.toLowerCase().trim();
    const fallback = fallbackLocations[locationKey] || {
      lat: 28.7041, // Default to Delhi
      lng: 77.1025,
      formatted_address: location,
      place_id: `fallback_${locationKey.replace(/\s+/g, '_')}`
    };

    console.log(`Using fallback location for "${location}": ${fallback.formatted_address}`);
    return fallback;
  }

  getFallbackPlaces(interest) {
    // Fallback places data for different interests
    const fallbackPlaces = {
      'heritage': [
        {
          place_id: 'fallback_heritage_1',
          name: 'Historic Temple Complex',
          rating: 4.5,
          user_ratings_total: 1200,
          price_level: 0,
          types: ['place_of_worship', 'tourist_attraction'],
          geometry: { location: { lat: 25.3176, lng: 82.9739 } },
          vicinity: 'City Center',
          business_status: 'OPERATIONAL'
        },
        {
          place_id: 'fallback_heritage_2',
          name: 'Ancient Fort',
          rating: 4.3,
          user_ratings_total: 800,
          price_level: 1,
          types: ['tourist_attraction', 'historical_site'],
          geometry: { location: { lat: 25.3200, lng: 82.9800 } },
          vicinity: 'Historic District',
          business_status: 'OPERATIONAL'
        },
        {
          place_id: 'fallback_heritage_3',
          name: 'Museum of Local History',
          rating: 4.2,
          user_ratings_total: 600,
          price_level: 1,
          types: ['museum', 'tourist_attraction'],
          geometry: { location: { lat: 25.3150, lng: 82.9700 } },
          vicinity: 'Cultural Quarter',
          business_status: 'OPERATIONAL'
        }
      ],
      'food': [
        {
          place_id: 'fallback_food_1',
          name: 'Traditional Local Restaurant',
          rating: 4.4,
          user_ratings_total: 900,
          price_level: 2,
          types: ['restaurant', 'food'],
          geometry: { location: { lat: 25.3180, lng: 82.9750 } },
          vicinity: 'Food Street',
          business_status: 'OPERATIONAL'
        },
        {
          place_id: 'fallback_food_2',
          name: 'Street Food Market',
          rating: 4.6,
          user_ratings_total: 1500,
          price_level: 1,
          types: ['food', 'establishment'],
          geometry: { location: { lat: 25.3200, lng: 82.9780 } },
          vicinity: 'Market Area',
          business_status: 'OPERATIONAL'
        },
        {
          place_id: 'fallback_food_3',
          name: 'Heritage Cafe',
          rating: 4.1,
          user_ratings_total: 400,
          price_level: 2,
          types: ['cafe', 'food'],
          geometry: { location: { lat: 25.3160, lng: 82.9720 } },
          vicinity: 'Old Town',
          business_status: 'OPERATIONAL'
        }
      ],
      'culture': [
        {
          place_id: 'fallback_culture_1',
          name: 'Art Gallery',
          rating: 4.3,
          user_ratings_total: 500,
          price_level: 1,
          types: ['art_gallery', 'museum'],
          geometry: { location: { lat: 25.3190, lng: 82.9760 } },
          vicinity: 'Arts District',
          business_status: 'OPERATIONAL'
        },
        {
          place_id: 'fallback_culture_2',
          name: 'Cultural Center',
          rating: 4.0,
          user_ratings_total: 300,
          price_level: 0,
          types: ['establishment', 'tourist_attraction'],
          geometry: { location: { lat: 25.3210, lng: 82.9790 } },
          vicinity: 'Cultural Quarter',
          business_status: 'OPERATIONAL'
        }
      ],
      'adventure': [
        {
          place_id: 'fallback_adventure_1',
          name: 'Adventure Park',
          rating: 4.2,
          user_ratings_total: 700,
          price_level: 2,
          types: ['park', 'tourist_attraction'],
          geometry: { location: { lat: 25.3250, lng: 82.9850 } },
          vicinity: 'Outskirts',
          business_status: 'OPERATIONAL'
        },
        {
          place_id: 'fallback_adventure_2',
          name: 'Nature Trail',
          rating: 4.4,
          user_ratings_total: 400,
          price_level: 0,
          types: ['park', 'natural_feature'],
          geometry: { location: { lat: 25.3300, lng: 82.9900 } },
          vicinity: 'Nature Reserve',
          business_status: 'OPERATIONAL'
        }
      ]
    };

    const places = fallbackPlaces[interest] || fallbackPlaces['heritage'];
    console.log(`Using fallback places for interest "${interest}": ${places.length} places`);
    return places;
  }

  getFallbackPlaceDetails(placeId) {
    // Create fallback place details based on place_id
    const fallbackDetails = {
      place_id: placeId,
      name: placeId.includes('heritage') ? 'Historic Temple' : 
            placeId.includes('food') ? 'Traditional Restaurant' :
            placeId.includes('culture') ? 'Art Gallery' :
            placeId.includes('adventure') ? 'Adventure Park' : 'Sample Place',
      rating: 4.2,
      formatted_address: 'Sample Address, Varanasi, India',
      opening_hours: {
        open_now: true,
        weekday_text: ['Monday: 9:00 AM – 6:00 PM', 'Tuesday: 9:00 AM – 6:00 PM']
      },
      price_level: 2,
      reviews: [
        {
          author_name: 'Sample Reviewer',
          rating: 5,
          text: 'Great place to visit!',
          time: Date.now()
        }
      ],
      photos: [
        {
          photo_reference: 'sample_photo_ref',
          height: 400,
          width: 600
        }
      ]
    };
    
    console.log(`Using fallback place details for place_id "${placeId}"`);
    return fallbackDetails;
  }
}

module.exports = new PlacesService();
