import axios from 'axios'

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000'

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Request interceptor
api.interceptors.request.use(
  (config) => {
    console.log(`Making ${config.method?.toUpperCase()} request to ${config.url}`)
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// Response interceptor
api.interceptors.response.use(
  (response) => {
    return response
  },
  (error) => {
    console.error('API Error:', error.response?.data || error.message)
    return Promise.reject(error)
  }
)

export const tripPlannerAPI = {
  // Generate itinerary
  generateItinerary: async (userProfile, roomId = 'itinerary-generation') => {
    const response = await api.post(`/api/mcp?room=${roomId}`, userProfile)
    return response.data
  },

  // Replan itinerary
  replanItinerary: async (tripId, eventType, eventData) => {
    const response = await api.post('/api/plan/replan', {
      trip_id: tripId,
      event_type: eventType,
      event_data: eventData
    })
    return response.data
  },

  // Book itinerary
  bookItinerary: async (tripId, paymentToken, idempotencyKey) => {
    const response = await api.post('/api/book', {
      trip_id: tripId,
      payment_token: paymentToken,
      idempotency_key: idempotencyKey
    })
    return response.data
  },

  // Get booking status
  getBookingStatus: async (tripId) => {
    const response = await api.get(`/api/book/${tripId}`)
    return response.data
  },

  // Payment verification
  verifyPayment: async (paymentToken, amount, currency) => {
    const response = await api.post('/api/payment/verify-stub', {
      payment_token: paymentToken,
      amount: amount,
      currency: currency
    })
    return response.data
  },

  // Create payment intent
  createPaymentIntent: async (amount, currency, tripId) => {
    const response = await api.post('/api/payment/create-intent', {
      amount: amount,
      currency: currency,
      trip_id: tripId
    })
    return response.data
  },

  // EMT inventory
  getInventory: async (type, location, startDate, endDate) => {
    const response = await api.post('/api/emt/inventory', {
      type: type,
      location: location,
      start_date: startDate,
      end_date: endDate
    })
    return response.data
  }
}

export default api
