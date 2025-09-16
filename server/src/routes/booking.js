const express = require('express');
const { bookingSchema } = require('../schemas/validation');
const emtService = require('../services/emtService');

const router = express.Router();

// POST /api/book - Book itinerary
router.post('/', async (req, res) => {
  try {
    // Validate request body
    const validationResult = bookingSchema.safeParse(req.body);
    if (!validationResult.success) {
      return res.status(400).json({
        error: 'Invalid request data',
        details: validationResult.error.errors
      });
    }

    const { trip_id, payment_token, idempotency_key } = validationResult.data;

    // Simulate payment verification
    if (!payment_token || payment_token !== 'valid_payment_token') {
      return res.status(400).json({
        error: 'Invalid payment token'
      });
    }

    // Get bookable items from itinerary (in production, fetch from database)
    const bookableItems = [
      {
        type: 'accommodation',
        inventory_id: 'EMT-ACC-002',
        price: 3500
      },
      {
        type: 'transport',
        inventory_id: 'EMT-TRANS-001',
        price: 800
      }
    ];

    const bookings = [];
    const bookingErrors = [];

    // Book each item
    for (const item of bookableItems) {
      try {
        const booking = await emtService.bookItem(
          item.inventory_id,
          { trip_id, payment_token },
          `${idempotency_key}-${item.inventory_id}`
        );
        bookings.push(booking);
      } catch (error) {
        bookingErrors.push({
          inventory_id: item.inventory_id,
          error: error.message
        });
      }
    }

    if (bookingErrors.length > 0 && bookings.length === 0) {
      return res.status(400).json({
        error: 'Booking failed',
        details: bookingErrors
      });
    }

    res.json({
      success: true,
      trip_id: trip_id,
      bookings: bookings,
      errors: bookingErrors,
      total_cost: bookings.reduce((sum, booking) => sum + booking.price, 0),
      currency: 'INR',
      booking_date: new Date().toISOString()
    });

  } catch (error) {
    console.error('Booking error:', error);
    res.status(500).json({
      error: 'Failed to process booking',
      message: error.message
    });
  }
});

// GET /api/book/:trip_id - Get booking status
router.get('/:trip_id', async (req, res) => {
  try {
    const { trip_id } = req.params;
    
    // In production, fetch from database
    const allBookings = emtService.getAllBookings();
    const tripBookings = allBookings.filter(booking => 
      booking.user_info.trip_id === trip_id
    );

    if (tripBookings.length === 0) {
      return res.status(404).json({
        error: 'No bookings found for this trip'
      });
    }

    res.json({
      success: true,
      trip_id: trip_id,
      bookings: tripBookings
    });

  } catch (error) {
    console.error('Get booking error:', error);
    res.status(500).json({
      error: 'Failed to get booking status',
      message: error.message
    });
  }
});

module.exports = router;
