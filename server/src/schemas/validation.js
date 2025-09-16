const { z } = require('zod');

// User profile validation schema
const userProfileSchema = z.object({
  user: z.object({
    name: z.string().min(1, 'Name is required'),
    language: z.string().min(2, 'Language code required'),
    currency: z.string().min(3, 'Currency code required')
  }),
  budget_total: z.number().positive('Budget must be positive'),
  travel_dates: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).length(2, 'Start and end dates required'),
  location_base: z.string().min(1, 'Base location required'),
  interests: z.array(z.string()).min(1, 'At least one interest required'),
  must_visit: z.array(z.string()).optional(),
  mobility: z.enum(['none', 'reduced', 'wheelchair']),
  priority: z.enum(['min_cost', 'comfort', 'rich_experience']),
  booking_preferences: z.object({
    accommodation_class: z.enum(['budget', 'mid', 'premium']),
    transport: z.enum(['train', 'flight', 'private']),
    refundable: z.boolean()
  }),
  realtime_sensitivity: z.enum(['low', 'medium', 'high'])
});

// Replan request schema
const replanSchema = z.object({
  trip_id: z.string().uuid('Valid trip ID required'),
  event_type: z.enum(['weather', 'delay', 'cancellation']),
  event_data: z.object({
    date: z.string().optional(),
    severity: z.enum(['low', 'medium', 'high']).optional(),
    description: z.string().optional()
  })
});

// Booking request schema
const bookingSchema = z.object({
  trip_id: z.string().uuid('Valid trip ID required'),
  payment_token: z.string().min(1, 'Payment token required'),
  idempotency_key: z.string().min(1, 'Idempotency key required')
});

module.exports = {
  userProfileSchema,
  replanSchema,
  bookingSchema
};
