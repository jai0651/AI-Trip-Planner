const BaseTool = require('./BaseTool');
const emtService = require('../../emtService');

class BookingTools extends BaseTool {
  constructor() {
    super();
  }

  getAvailableMethods() {
    return [
      'search_accommodation',
      'search_transport',
      'get_availability',
      'get_pricing'
    ];
  }

  getMethodDescription(method) {
    const descriptions = {
      'search_accommodation': 'Search for accommodation options',
      'search_transport': 'Search for transportation options',
      'get_availability': 'Check availability for specific dates',
      'get_pricing': 'Get current pricing information'
    };
    return descriptions[method] || 'Booking tool method';
  }

  getMethodParameters(method) {
    const parameters = {
      'search_accommodation': {
        location: { type: 'string', required: true, description: 'Location to search in' },
        check_in: { type: 'string', required: true, description: 'Check-in date (YYYY-MM-DD)' },
        check_out: { type: 'string', required: true, description: 'Check-out date (YYYY-MM-DD)' },
        class: { type: 'string', required: false, description: 'Accommodation class (budget, mid, premium)' }
      },
      'search_transport': {
        origin: { type: 'string', required: true, description: 'Origin location' },
        destination: { type: 'string', required: true, description: 'Destination location' },
        date: { type: 'string', required: true, description: 'Travel date (YYYY-MM-DD)' },
        type: { type: 'string', required: false, description: 'Transport type (train, flight, bus)' }
      },
      'get_availability': {
        inventory_id: { type: 'string', required: true, description: 'Inventory item ID' },
        dates: { type: 'array', required: true, description: 'Array of dates to check' }
      },
      'get_pricing': {
        inventory_id: { type: 'string', required: true, description: 'Inventory item ID' },
        dates: { type: 'array', required: false, description: 'Array of dates for pricing' }
      }
    };
    return parameters[method] || {};
  }

  async search_accommodation(parameters) {
    try {
      this.validateParameters(parameters, ['location', 'check_in', 'check_out']);
      
      const { location, check_in, check_out, class: accommodationClass } = parameters;
      
      const inventory = await emtService.getInventory(
        'accommodation',
        location,
        check_in,
        check_out
      );
      
      let results = inventory.data || [];
      
      // Filter by class if specified
      if (accommodationClass) {
        results = results.filter(item => item.class === accommodationClass);
      }
      
      return this.formatResponse({
        location: location,
        check_in: check_in,
        check_out: check_out,
        class: accommodationClass,
        accommodations: results,
        total_found: results.length
      }, true, `Found ${results.length} accommodation options`);
      
    } catch (error) {
      return this.handleError(error, 'search_accommodation');
    }
  }

  async search_transport(parameters) {
    try {
      this.validateParameters(parameters, ['origin', 'destination', 'date']);
      
      const { origin, destination, date, type } = parameters;
      
      const inventory = await emtService.getInventory(
        'transport',
        `${origin} to ${destination}`,
        date,
        date
      );
      
      let results = inventory.data || [];
      
      // Filter by type if specified
      if (type) {
        results = results.filter(item => item.type === type);
      }
      
      return this.formatResponse({
        origin: origin,
        destination: destination,
        date: date,
        type: type,
        transport_options: results,
        total_found: results.length
      }, true, `Found ${results.length} transport options`);
      
    } catch (error) {
      return this.handleError(error, 'search_transport');
    }
  }

  async get_availability(parameters) {
    try {
      this.validateParameters(parameters, ['inventory_id', 'dates']);
      
      const { inventory_id, dates } = parameters;
      
      // Mock availability check
      const availability = dates.map(date => ({
        date: date,
        available: Math.random() > 0.3, // 70% chance of availability
        price: Math.floor(Math.random() * 2000) + 500,
        currency: 'INR'
      }));
      
      return this.formatResponse({
        inventory_id: inventory_id,
        dates: dates,
        availability: availability,
        overall_available: availability.some(av => av.available)
      }, true, `Checked availability for ${dates.length} dates`);
      
    } catch (error) {
      return this.handleError(error, 'get_availability');
    }
  }

  async get_pricing(parameters) {
    try {
      this.validateParameters(parameters, ['inventory_id']);
      
      const { inventory_id, dates } = parameters;
      
      // Mock pricing data
      const basePrice = Math.floor(Math.random() * 5000) + 1000;
      const pricing = dates ? dates.map(date => ({
        date: date,
        price: basePrice + Math.floor(Math.random() * 500),
        currency: 'INR',
        discount_available: Math.random() > 0.5
      })) : [{
        price: basePrice,
        currency: 'INR',
        discount_available: Math.random() > 0.5
      }];
      
      return this.formatResponse({
        inventory_id: inventory_id,
        pricing: pricing,
        base_price: basePrice,
        currency: 'INR'
      }, true, `Retrieved pricing for ${inventory_id}`);
      
    } catch (error) {
      return this.handleError(error, 'get_pricing');
    }
  }
}

module.exports = BookingTools;
