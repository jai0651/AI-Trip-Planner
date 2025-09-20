class EMTService {
  constructor() {
    // Mock inventory data
    this.inventory = {
      'accommodation': [
        { id: 'EMT-ACC-001', name: 'Budget Hotel Central', type: 'hotel', class: 'budget', price: 1500, location: 'Jaipur, India', cancellable: true },
        { id: 'EMT-ACC-002', name: 'Mid-range Heritage Hotel', type: 'hotel', class: 'mid', price: 3500, location: 'Jaipur, India', cancellable: true },
        { id: 'EMT-ACC-003', name: 'Luxury Palace Hotel', type: 'hotel', class: 'premium', price: 8000, location: 'Jaipur, India', cancellable: true },
        { id: 'EMT-ACC-004', name: 'Budget Hostel', type: 'hostel', class: 'budget', price: 800, location: 'Varanasi, India', cancellable: true },
        { id: 'EMT-ACC-005', name: 'Boutique Hotel', type: 'hotel', class: 'mid', price: 4000, location: 'Varanasi, India', cancellable: true }
      ],
      'transport': [
        { id: 'EMT-TRANS-001', name: 'Train - AC Chair Car', type: 'train', class: 'mid', price: 800, route: 'Delhi-Jaipur', cancellable: true },
        { id: 'EMT-TRANS-002', name: 'Flight - Economy', type: 'flight', class: 'mid', price: 3500, route: 'Delhi-Jaipur', cancellable: true },
        { id: 'EMT-TRANS-003', name: 'Private Car', type: 'car', class: 'premium', price: 2500, route: 'Delhi-Jaipur', cancellable: true },
        { id: 'EMT-TRANS-004', name: 'Bus - AC', type: 'bus', class: 'budget', price: 400, route: 'Delhi-Jaipur', cancellable: true }
      ],
      'experience': [
        { id: 'EMT-EXP-001', name: 'Amber Fort Guided Tour', type: 'tour', class: 'mid', price: 1200, location: 'Jaipur, India', cancellable: true },
        { id: 'EMT-EXP-002', name: 'Cooking Class with Local Chef', type: 'activity', class: 'mid', price: 1500, location: 'Jaipur, India', cancellable: true },
        { id: 'EMT-EXP-003', name: 'Elephant Ride at Amber Fort', type: 'activity', class: 'premium', price: 2500, location: 'Jaipur, India', cancellable: true },
        { id: 'EMT-EXP-004', name: 'Ganga Aarti Ceremony', type: 'ceremony', class: 'budget', price: 200, location: 'Varanasi, India', cancellable: true },
        { id: 'EMT-EXP-005', name: 'Boat Ride on Ganges', type: 'activity', class: 'mid', price: 800, location: 'Varanasi, India', cancellable: true }
      ]
    };

    this.bookings = new Map(); // In-memory storage for demo
  }

  async getInventory(type, location, startDate, endDate) {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 100));

    const items = this.inventory[type] || [];
    
    // Filter by location if provided
    const filteredItems = location ? 
      items.filter(item => (item.location || '').toLowerCase().includes(location.toLowerCase())) :
      items;

    return {
      success: true,
      data: filteredItems.map(item => ({
        inventory_id: item.id,
        provider: 'EMT',
        name: item.name,
        type: item.type,
        class: item.class,
        price: item.price,
        currency: 'INR',
        location: item.location,
        cancellable: item.cancellable,
        available: true
      }))
    };
  }

  async bookItem(inventoryId, userInfo, idempotencyKey) {
    // Check if booking already exists with this idempotency key
    if (this.bookings.has(idempotencyKey)) {
      return this.bookings.get(idempotencyKey);
    }

    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 200));

    // Find the item in inventory
    let item = null;
    for (const category of Object.values(this.inventory)) {
      item = category.find(i => i.id === inventoryId);
      if (item) break;
    }

    if (!item) {
      throw new Error('Item not found in inventory');
    }

    // Generate booking reference
    const bookingId = `EMT-BOOK-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const providerRef = `REF-${bookingId}`;

    const booking = {
      success: true,
      booking_id: bookingId,
      provider_ref: providerRef,
      inventory_id: inventoryId,
      item_name: item.name,
      price: item.price,
      currency: 'INR',
      status: 'confirmed',
      user_info: userInfo,
      booking_date: new Date().toISOString(),
      idempotency_key: idempotencyKey
    };

    // Store booking
    this.bookings.set(idempotencyKey, booking);

    return booking;
  }

  async cancelBooking(bookingId) {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 150));

    // Find booking by ID
    for (const [key, booking] of this.bookings.entries()) {
      if (booking.booking_id === bookingId) {
        booking.status = 'cancelled';
        booking.cancellation_date = new Date().toISOString();
        return {
          success: true,
          booking_id: bookingId,
          status: 'cancelled',
          refund_amount: booking.price * 0.8, // 80% refund
          currency: 'INR'
        };
      }
    }

    throw new Error('Booking not found');
  }

  async getBookingStatus(bookingId) {
    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 100));

    for (const [key, booking] of this.bookings.entries()) {
      if (booking.booking_id === bookingId) {
        return {
          success: true,
          booking_id: bookingId,
          status: booking.status,
          item_name: booking.item_name,
          price: booking.price,
          currency: booking.currency
        };
      }
    }

    throw new Error('Booking not found');
  }

  // Helper method to get all bookings (for demo purposes)
  getAllBookings() {
    return Array.from(this.bookings.values());
  }
}

module.exports = new EMTService();
