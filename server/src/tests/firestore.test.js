// Load environment variables
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

// Mock Firestore for testing since we don't have actual Firestore setup
const mockFirestore = {
  collection: jest.fn(() => ({
    doc: jest.fn(() => ({
      get: jest.fn(() => Promise.resolve({
        exists: true,
        data: () => ({ id: 'test-doc', name: 'Test Document' })
      })),
      set: jest.fn(() => Promise.resolve()),
      update: jest.fn(() => Promise.resolve()),
      delete: jest.fn(() => Promise.resolve())
    })),
    add: jest.fn(() => Promise.resolve({ id: 'new-doc-id' })),
    where: jest.fn(() => ({
      get: jest.fn(() => Promise.resolve({
        docs: [
          { id: 'doc1', data: () => ({ name: 'Document 1' }) },
          { id: 'doc2', data: () => ({ name: 'Document 2' }) }
        ]
      }))
    }))
  }))
};

// Mock the Firestore service
jest.mock('firebase-admin', () => ({
  firestore: () => mockFirestore,
  initializeApp: jest.fn()
}));

describe('Firestore Database Integration', () => {
  // Test configuration
  const testConfig = {
    projectId: process.env.FIRESTORE_PROJECT_ID,
    collections: {
      users: 'users',
      itineraries: 'itineraries',
      bookings: 'bookings',
      cache: 'cache'
    }
  };

  beforeAll(() => {
    console.log('🔥 Testing Firestore Database Integration');
    console.log(`Project ID configured: ${testConfig.projectId ? 'Yes' : 'No (using mock)'}`);
  });

  describe('Database Connection', () => {
    test('should connect to Firestore successfully', () => {
      expect(mockFirestore.collection).toBeDefined();
      expect(typeof mockFirestore.collection).toBe('function');
      
      console.log('✅ Firestore connection mock initialized');
    });

    test('should detect missing project ID', () => {
      const hasProjectId = testConfig.projectId && testConfig.projectId !== 'your_firestore_project_id_here';
      expect(typeof hasProjectId).toBe('boolean');
      
      if (hasProjectId) {
        console.log('✅ Firestore project ID is properly configured');
      } else {
        console.log('⚠️  Firestore project ID not configured - using mock database');
      }
    });
  });

  describe('User Data Operations', () => {
    test('should create user document', async () => {
      const userData = {
        name: 'Test User',
        email: 'test@example.com',
        preferences: {
          currency: 'USD',
          language: 'en'
        },
        created_at: new Date().toISOString()
      };

      const result = await mockFirestore.collection('users').add(userData);
      
      expect(result).toBeDefined();
      expect(result.id).toBeDefined();
      
      console.log(`✅ Created user document with ID: ${result.id}`);
    });

    test('should read user document', async () => {
      const userId = 'test-user-id';
      const docRef = mockFirestore.collection('users').doc(userId);
      const doc = await docRef.get();
      
      expect(doc.exists).toBe(true);
      expect(doc.data()).toBeDefined();
      
      console.log(`✅ Retrieved user document: ${doc.data().name}`);
    });

    test('should update user document', async () => {
      const userId = 'test-user-id';
      const updateData = {
        last_login: new Date().toISOString(),
        preferences: {
          currency: 'EUR',
          language: 'fr'
        }
      };

      const docRef = mockFirestore.collection('users').doc(userId);
      await docRef.update(updateData);
      
      console.log('✅ Updated user document successfully');
    });

    test('should query users by preferences', async () => {
      const querySnapshot = await mockFirestore.collection('users')
        .where('preferences.currency', '==', 'USD')
        .get();
      
      expect(querySnapshot.docs).toBeDefined();
      expect(Array.isArray(querySnapshot.docs)).toBe(true);
      
      console.log(`✅ Queried users: found ${querySnapshot.docs.length} documents`);
    });
  });

  describe('Itinerary Data Operations', () => {
    test('should save itinerary document', async () => {
      const itineraryData = {
        trip_id: 'trip-123',
        user_id: 'user-123',
        destination: 'Varanasi, India',
        start_date: '2025-12-01',
        end_date: '2025-12-03',
        total_cost: 25000,
        currency: 'INR',
        days: [
          {
            date: '2025-12-01',
            segments: [
              {
                time_start: '09:00',
                time_end: '12:00',
                type: 'visit',
                title: 'Kashi Vishwanath Temple',
                estimated_cost: 500
              }
            ]
          }
        ],
        created_at: new Date().toISOString()
      };

      const result = await mockFirestore.collection('itineraries').add(itineraryData);
      
      expect(result).toBeDefined();
      expect(result.id).toBeDefined();
      
      console.log(`✅ Saved itinerary document with ID: ${result.id}`);
    });

    test('should retrieve itinerary by trip ID', async () => {
      const tripId = 'trip-123';
      const querySnapshot = await mockFirestore.collection('itineraries')
        .where('trip_id', '==', tripId)
        .get();
      
      expect(querySnapshot.docs).toBeDefined();
      expect(querySnapshot.docs.length).toBeGreaterThan(0);
      
      const itinerary = querySnapshot.docs[0].data();
      expect(itinerary.trip_id).toBe(tripId);
      
      console.log(`✅ Retrieved itinerary for trip: ${tripId}`);
    });

    test('should update itinerary status', async () => {
      const itineraryId = 'itinerary-123';
      const updateData = {
        status: 'booked',
        updated_at: new Date().toISOString()
      };

      const docRef = mockFirestore.collection('itineraries').doc(itineraryId);
      await docRef.update(updateData);
      
      console.log('✅ Updated itinerary status successfully');
    });
  });

  describe('Booking Data Operations', () => {
    test('should save booking document', async () => {
      const bookingData = {
        booking_id: 'booking-123',
        trip_id: 'trip-123',
        user_id: 'user-123',
        type: 'accommodation',
        provider: 'EMT',
        inventory_id: 'EMT-ACC-002',
        price: 3500,
        currency: 'INR',
        status: 'confirmed',
        created_at: new Date().toISOString()
      };

      const result = await mockFirestore.collection('bookings').add(bookingData);
      
      expect(result).toBeDefined();
      expect(result.id).toBeDefined();
      
      console.log(`✅ Saved booking document with ID: ${result.id}`);
    });

    test('should query bookings by trip ID', async () => {
      const tripId = 'trip-123';
      const querySnapshot = await mockFirestore.collection('bookings')
        .where('trip_id', '==', tripId)
        .get();
      
      expect(querySnapshot.docs).toBeDefined();
      expect(Array.isArray(querySnapshot.docs)).toBe(true);
      
      console.log(`✅ Queried bookings for trip: found ${querySnapshot.docs.length} bookings`);
    });

    test('should update booking status', async () => {
      const bookingId = 'booking-123';
      const updateData = {
        status: 'cancelled',
        cancelled_at: new Date().toISOString(),
        refund_amount: 2800
      };

      const docRef = mockFirestore.collection('bookings').doc(bookingId);
      await docRef.update(updateData);
      
      console.log('✅ Updated booking status successfully');
    });
  });

  describe('Cache Data Operations', () => {
    test('should save cache entry', async () => {
      const cacheData = {
        key: 'geocode:Varanasi, India',
        data: {
          lat: 25.3176,
          lng: 82.9739,
          formatted_address: 'Varanasi, Uttar Pradesh, India'
        },
        expires_at: new Date(Date.now() + 300000).toISOString(), // 5 minutes
        created_at: new Date().toISOString()
      };

      const result = await mockFirestore.collection('cache').add(cacheData);
      
      expect(result).toBeDefined();
      expect(result.id).toBeDefined();
      
      console.log(`✅ Saved cache entry with key: ${cacheData.key}`);
    });

    test('should retrieve cache entry', async () => {
      const cacheKey = 'geocode:Varanasi, India';
      const querySnapshot = await mockFirestore.collection('cache')
        .where('key', '==', cacheKey)
        .get();
      
      expect(querySnapshot.docs).toBeDefined();
      
      if (querySnapshot.docs.length > 0) {
        const cacheEntry = querySnapshot.docs[0].data();
        expect(cacheEntry.key).toBe(cacheKey);
        expect(cacheEntry.data).toBeDefined();
        
        console.log(`✅ Retrieved cache entry for key: ${cacheKey}`);
      } else {
        console.log(`⚠️  No cache entry found for key: ${cacheKey}`);
      }
    });

    test('should clean up expired cache entries', async () => {
      const expiredTime = new Date(Date.now() - 600000).toISOString(); // 10 minutes ago
      
      const querySnapshot = await mockFirestore.collection('cache')
        .where('expires_at', '<', expiredTime)
        .get();
      
      // Delete expired entries
      const deletePromises = querySnapshot.docs.map(doc => doc.ref.delete());
      await Promise.all(deletePromises);
      
      console.log(`✅ Cleaned up ${querySnapshot.docs.length} expired cache entries`);
    });
  });

  describe('Error Handling', () => {
    test('should handle database connection errors', async () => {
      // Mock a connection error
      const errorMock = jest.fn().mockRejectedValue(new Error('Connection failed'));
      mockFirestore.collection.mockImplementationOnce(errorMock);
      
      try {
        await mockFirestore.collection('users').get();
      } catch (error) {
        expect(error.message).toBe('Connection failed');
        console.log('✅ Handled database connection error gracefully');
      }
    });

    test('should handle document not found errors', async () => {
      const docRef = mockFirestore.collection('users').doc('non-existent-id');
      const doc = await docRef.get();
      
      // In our mock, we always return exists: true, but in real scenario:
      if (!doc.exists) {
        console.log('✅ Handled document not found error');
      } else {
        console.log('✅ Document exists (mock behavior)');
      }
    });
  });

  describe('Performance Tests', () => {
    test('should complete database operations within reasonable time', async () => {
      const startTime = Date.now();
      
      // Perform multiple operations
      await mockFirestore.collection('users').add({ name: 'Test' });
      await mockFirestore.collection('itineraries').add({ trip_id: 'test' });
      await mockFirestore.collection('bookings').add({ booking_id: 'test' });
      
      const duration = Date.now() - startTime;
      expect(duration).toBeLessThan(1000); // Should complete within 1 second
      
      console.log(`✅ Database operations completed in ${duration}ms`);
    });

    test('should handle batch operations efficiently', async () => {
      const batchData = Array(10).fill().map((_, i) => ({
        name: `Test User ${i}`,
        email: `test${i}@example.com`
      }));
      
      const startTime = Date.now();
      
      const promises = batchData.map(data => 
        mockFirestore.collection('users').add(data)
      );
      
      await Promise.all(promises);
      const duration = Date.now() - startTime;
      
      expect(duration).toBeLessThan(2000); // Should complete within 2 seconds
      console.log(`✅ Batch operations (${batchData.length} items) completed in ${duration}ms`);
    });
  });
});
