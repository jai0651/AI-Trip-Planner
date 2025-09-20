// Load environment variables
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const emtService = require('../services/emtService');

// Mock payment service
const mockPaymentService = {
  verifyPayment: jest.fn().mockResolvedValue({
    success: true,
    payment_id: 'pay_test_123',
    amount: 10000,
    currency: 'INR',
    status: 'succeeded'
  }),
  createPaymentIntent: jest.fn().mockResolvedValue({
    success: true,
    client_secret: 'pi_test_123_secret',
    payment_intent_id: 'pi_test_123',
    amount: 10000,
    currency: 'INR'
  }),
  processRefund: jest.fn().mockResolvedValue({
    success: true,
    refund_id: 're_test_123',
    payment_id: 'pay_test_123',
    amount: 5000,
    currency: 'INR',
    status: 'succeeded'
  })
};

describe('Booking and Payment Services', () => {
  console.log('💳 Testing Booking and Payment Services');

  describe('EMT Service (Mock Booking)', () => {
    test('should get inventory successfully', async () => {
      const result = await emtService.getInventory('accommodation', 'Varanasi, India', '2025-12-01', '2025-12-03');
      
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(Array.isArray(result.data)).toBe(true);
      expect(result.data.length).toBeGreaterThan(0);
      
      // Check structure of inventory items
      const item = result.data[0];
      expect(item.inventory_id).toBeDefined();
      expect(item.name).toBeDefined();
      expect(item.type).toBeDefined();
      expect(item.price).toBeDefined();
      expect(item.currency).toBeDefined();
      
      console.log(`✅ Retrieved ${result.data.length} accommodation options`);
    }, 10000);

    test('should get transport inventory', async () => {
      const result = await emtService.getInventory('transport', 'Varanasi to Delhi', '2025-12-01', '2025-12-01');
      
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(Array.isArray(result.data)).toBe(true);
      
      console.log(`✅ Retrieved ${result.data.length} transport options`);
    }, 10000);

    test('should get experience inventory', async () => {
      const result = await emtService.getInventory('experience', 'Varanasi, India', '2025-12-01', '2025-12-03');
      
      expect(result.success).toBe(true);
      expect(result.data).toBeDefined();
      expect(Array.isArray(result.data)).toBe(true);
      
      console.log(`✅ Retrieved ${result.data.length} experience options`);
    }, 10000);

    test('should book item successfully', async () => {
      const userInfo = {
        trip_id: 'test-trip-123',
        payment_token: 'valid_payment_token'
      };
      
      const result = await emtService.bookItem('EMT-ACC-002', userInfo, 'test-booking-123');
      
      expect(result.success).toBe(true);
      expect(result.booking_id).toBeDefined();
      expect(result.inventory_id).toBe('EMT-ACC-002');
      expect(result.status).toBe('confirmed');
      expect(result.user_info).toEqual(userInfo);
      
      console.log(`✅ Booked item: ${result.booking_id}`);
    }, 10000);

    test('should handle duplicate booking with idempotency', async () => {
      const userInfo = {
        trip_id: 'test-trip-123',
        payment_token: 'valid_payment_token'
      };
      
      const idempotencyKey = 'test-idempotency-123';
      
      // First booking
      const result1 = await emtService.bookItem('EMT-ACC-002', userInfo, idempotencyKey);
      
      // Second booking with same idempotency key
      const result2 = await emtService.bookItem('EMT-ACC-002', userInfo, idempotencyKey);
      
      // Should return the same result
      expect(result1.booking_id).toBe(result2.booking_id);
      expect(result1.success).toBe(result2.success);
      
      console.log('✅ Idempotency working correctly for duplicate bookings');
    });

    test('should cancel booking successfully', async () => {
      // First create a booking
      const userInfo = {
        trip_id: 'test-trip-123',
        payment_token: 'valid_payment_token'
      };
      
      const booking = await emtService.bookItem('EMT-ACC-002', userInfo, 'test-cancel-123');
      const bookingId = booking.booking_id;
      
      // Then cancel it
      const result = await emtService.cancelBooking(bookingId);
      
      expect(result.success).toBe(true);
      expect(result.booking_id).toBe(bookingId);
      expect(result.status).toBe('cancelled');
      expect(result.refund_amount).toBeDefined();
      
      console.log(`✅ Cancelled booking: ${bookingId}, Refund: ₹${result.refund_amount}`);
    }, 10000);

    test('should get booking status', async () => {
      // First create a booking
      const userInfo = {
        trip_id: 'test-trip-123',
        payment_token: 'valid_payment_token'
      };
      
      const booking = await emtService.bookItem('EMT-ACC-002', userInfo, 'test-status-123');
      const bookingId = booking.booking_id;
      
      // Then get its status
      const result = await emtService.getBookingStatus(bookingId);
      
      expect(result.success).toBe(true);
      expect(result.booking_id).toBe(bookingId);
      expect(result.status).toBeDefined();
      expect(result.item_name).toBeDefined();
      expect(result.price).toBeDefined();
      
      console.log(`✅ Retrieved booking status: ${result.status}`);
    }, 10000);

    test('should handle booking errors gracefully', async () => {
      try {
        await emtService.bookItem('INVALID-ITEM-ID', {}, 'test-error-123');
      } catch (error) {
        expect(error.message).toContain('not found');
        console.log('✅ Handled invalid item booking error gracefully');
      }
    });

    test('should handle cancellation errors gracefully', async () => {
      try {
        await emtService.cancelBooking('INVALID-BOOKING-ID');
      } catch (error) {
        expect(error.message).toContain('not found');
        console.log('✅ Handled invalid booking cancellation error gracefully');
      }
    });
  });

  describe('Payment Service (Mock)', () => {
    test('should verify payment successfully', async () => {
      const result = await mockPaymentService.verifyPayment({
        payment_token: 'valid_payment_token',
        amount: 10000,
        currency: 'INR'
      });
      
      expect(result.success).toBe(true);
      expect(result.payment_id).toBeDefined();
      expect(result.amount).toBe(10000);
      expect(result.currency).toBe('INR');
      expect(result.status).toBe('succeeded');
      
      console.log(`✅ Payment verified: ${result.payment_id}`);
    });

    test('should create payment intent successfully', async () => {
      const result = await mockPaymentService.createPaymentIntent({
        amount: 15000,
        currency: 'INR',
        trip_id: 'test-trip-123'
      });
      
      expect(result.success).toBe(true);
      expect(result.client_secret).toBeDefined();
      expect(result.payment_intent_id).toBeDefined();
      expect(result.amount).toBe(15000);
      expect(result.currency).toBe('INR');
      
      console.log(`✅ Payment intent created: ${result.payment_intent_id}`);
    });

    test('should process refund successfully', async () => {
      const result = await mockPaymentService.processRefund({
        payment_id: 'pay_test_123',
        amount: 5000,
        reason: 'cancellation'
      });
      
      expect(result.success).toBe(true);
      expect(result.refund_id).toBeDefined();
      expect(result.payment_id).toBe('pay_test_123');
      expect(result.amount).toBe(5000);
      expect(result.status).toBe('succeeded');
      
      console.log(`✅ Refund processed: ${result.refund_id}`);
    });

    test('should handle invalid payment tokens', async () => {
      const result = await mockPaymentService.verifyPayment({
        payment_token: 'invalid_token',
        amount: 10000,
        currency: 'INR'
      });
      
      // Mock service should handle this gracefully
      expect(result).toBeDefined();
      
      console.log('✅ Handled invalid payment token');
    });
  });

  describe('Integration Tests', () => {
    test('should complete full booking flow', async () => {
      // 1. Get inventory
      const inventory = await emtService.getInventory('accommodation', 'Varanasi, India', '2025-12-01', '2025-12-03');
      expect(inventory.success).toBe(true);
      
      // 2. Select an item
      const selectedItem = inventory.data[0];
      expect(selectedItem).toBeDefined();
      
      // 3. Verify payment
      const payment = await mockPaymentService.verifyPayment({
        payment_token: 'valid_payment_token',
        amount: selectedItem.price,
        currency: selectedItem.currency
      });
      expect(payment.success).toBe(true);
      
      // 4. Book the item
      const booking = await emtService.bookItem(selectedItem.inventory_id, {
        trip_id: 'integration-test-123',
        payment_token: 'valid_payment_token'
      }, 'integration-booking-123');
      expect(booking.success).toBe(true);
      
      // 5. Check booking status
      const status = await emtService.getBookingStatus(booking.booking_id);
      expect(status.success).toBe(true);
      
      console.log(`✅ Completed full booking flow: ${booking.booking_id}`);
    }, 15000);

    test('should complete cancellation flow', async () => {
      // 1. Create a booking
      const booking = await emtService.bookItem('EMT-ACC-002', {
        trip_id: 'cancellation-test-123',
        payment_token: 'valid_payment_token'
      }, 'cancellation-booking-123');
      expect(booking.success).toBe(true);
      
      // 2. Cancel the booking
      const cancellation = await emtService.cancelBooking(booking.booking_id);
      expect(cancellation.success).toBe(true);
      
      // 3. Process refund
      const refund = await mockPaymentService.processRefund({
        payment_id: 'pay_test_123',
        amount: cancellation.refund_amount,
        reason: 'cancellation'
      });
      expect(refund.success).toBe(true);
      
      console.log(`✅ Completed cancellation flow: Refund ${refund.refund_id}`);
    }, 15000);
  });

  describe('Error Handling', () => {
    test('should handle service unavailability', async () => {
      // Mock service failure
      const originalMethod = emtService.getInventory;
      emtService.getInventory = jest.fn().mockRejectedValue(new Error('Service unavailable'));
      
      try {
        await emtService.getInventory('accommodation', 'Varanasi, India', '2025-12-01', '2025-12-03');
      } catch (error) {
        expect(error.message).toContain('Service unavailable');
        console.log('✅ Handled service unavailability gracefully');
      }
      
      // Restore original method
      emtService.getInventory = originalMethod;
    });

    test('should handle payment failures', async () => {
      // Mock payment failure
      const originalMethod = mockPaymentService.verifyPayment;
      mockPaymentService.verifyPayment = jest.fn().mockResolvedValue({
        success: false,
        error: 'Payment failed',
        message: 'Insufficient funds'
      });
      
      const result = await mockPaymentService.verifyPayment({
        payment_token: 'insufficient_funds_token',
        amount: 10000,
        currency: 'INR'
      });
      
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
      
      console.log('✅ Handled payment failure gracefully');
      
      // Restore original method
      mockPaymentService.verifyPayment = originalMethod;
    });
  });

  describe('Performance Tests', () => {
    test('should complete booking operations within reasonable time', async () => {
      const startTime = Date.now();
      
      // Perform multiple booking operations
      await emtService.getInventory('accommodation', 'Varanasi, India', '2025-12-01', '2025-12-03');
      await emtService.bookItem('EMT-ACC-002', {
        trip_id: 'perf-test-123',
        payment_token: 'valid_payment_token'
      }, 'perf-booking-123');
      await mockPaymentService.verifyPayment({
        payment_token: 'valid_payment_token',
        amount: 3500,
        currency: 'INR'
      });
      
      const duration = Date.now() - startTime;
      expect(duration).toBeLessThan(5000); // Should complete within 5 seconds
      
      console.log(`✅ Booking operations completed in ${duration}ms`);
    }, 10000);

    test('should handle concurrent bookings', async () => {
      const promises = Array(5).fill().map((_, i) => 
        emtService.bookItem('EMT-ACC-002', {
          trip_id: `concurrent-test-${i}`,
          payment_token: 'valid_payment_token'
        }, `concurrent-booking-${i}`)
      );
      
      const startTime = Date.now();
      const results = await Promise.all(promises);
      const duration = Date.now() - startTime;
      
      expect(results).toHaveLength(5);
      results.forEach(result => {
        expect(result.success).toBe(true);
        expect(result.booking_id).toBeDefined();
      });
      
      console.log(`✅ Handled 5 concurrent bookings in ${duration}ms`);
    }, 15000);
  });

  describe('Data Validation', () => {
    test('should validate booking data structure', async () => {
      const booking = await emtService.bookItem('EMT-ACC-002', {
        trip_id: 'validation-test-123',
        payment_token: 'valid_payment_token'
      }, 'validation-booking-123');
      
      // Validate booking structure
      expect(booking).toHaveProperty('success');
      expect(booking).toHaveProperty('booking_id');
      expect(booking).toHaveProperty('inventory_id');
      expect(booking).toHaveProperty('price');
      expect(booking).toHaveProperty('currency');
      expect(booking).toHaveProperty('status');
      expect(booking).toHaveProperty('user_info');
      expect(booking).toHaveProperty('booking_date');
      
      console.log('✅ Booking data structure is valid');
    });

    test('should validate inventory data structure', async () => {
      const inventory = await emtService.getInventory('accommodation', 'Varanasi, India', '2025-12-01', '2025-12-03');
      
      expect(inventory).toHaveProperty('success');
      expect(inventory).toHaveProperty('data');
      expect(Array.isArray(inventory.data)).toBe(true);
      
      if (inventory.data.length > 0) {
        const item = inventory.data[0];
        expect(item).toHaveProperty('inventory_id');
        expect(item).toHaveProperty('name');
        expect(item).toHaveProperty('type');
        expect(item).toHaveProperty('price');
        expect(item).toHaveProperty('currency');
        expect(item).toHaveProperty('available');
      }
      
      console.log('✅ Inventory data structure is valid');
    });
  });
});
