const express = require('express');
const emtService = require('../services/emtService');

const router = express.Router();

// POST /api/emt/inventory - Get inventory
router.post('/inventory', async (req, res) => {
  try {
    const { type, location, start_date, end_date } = req.body;

    if (!type) {
      return res.status(400).json({
        error: 'Type is required'
      });
    }

    const inventory = await emtService.getInventory(type, location, start_date, end_date);
    
    res.json(inventory);

  } catch (error) {
    console.error('Inventory error:', error);
    res.status(500).json({
      error: 'Failed to get inventory',
      message: error.message
    });
  }
});

// POST /api/emt/book - Book item
router.post('/book', async (req, res) => {
  try {
    const { inventory_id, user_info, idempotency_key } = req.body;

    if (!inventory_id || !user_info || !idempotency_key) {
      return res.status(400).json({
        error: 'Missing required fields: inventory_id, user_info, idempotency_key'
      });
    }

    const booking = await emtService.bookItem(inventory_id, user_info, idempotency_key);
    
    res.json(booking);

  } catch (error) {
    console.error('Booking error:', error);
    res.status(500).json({
      error: 'Failed to book item',
      message: error.message
    });
  }
});

// POST /api/emt/cancel - Cancel booking
router.post('/cancel', async (req, res) => {
  try {
    const { booking_id } = req.body;

    if (!booking_id) {
      return res.status(400).json({
        error: 'booking_id is required'
      });
    }

    const cancellation = await emtService.cancelBooking(booking_id);
    
    res.json(cancellation);

  } catch (error) {
    console.error('Cancellation error:', error);
    res.status(500).json({
      error: 'Failed to cancel booking',
      message: error.message
    });
  }
});

// GET /api/emt/status/:booking_id - Get booking status
router.get('/status/:booking_id', async (req, res) => {
  try {
    const { booking_id } = req.params;

    const status = await emtService.getBookingStatus(booking_id);
    
    res.json(status);

  } catch (error) {
    console.error('Status error:', error);
    res.status(500).json({
      error: 'Failed to get booking status',
      message: error.message
    });
  }
});

module.exports = router;
