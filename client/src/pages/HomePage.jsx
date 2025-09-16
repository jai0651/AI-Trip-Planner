import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { tripPlannerAPI } from '../services/api'

const HomePage = ({ onItineraryGenerated }) => {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [formData, setFormData] = useState({
    user: {
      name: 'Asha',
      language: 'en',
      currency: 'INR'
    },
    budget_total: 25000,
    travel_dates: ['2025-11-05', '2025-11-08'],
    location_base: 'Varanasi, India',
    interests: ['heritage', 'food'],
    must_visit: ['Kashi Vishwanath Temple'],
    mobility: 'none',
    priority: 'rich_experience',
    booking_preferences: {
      accommodation_class: 'mid',
      transport: 'train',
      refundable: true
    },
    realtime_sensitivity: 'medium'
  })

  const handleInputChange = (field, value) => {
    if (field.includes('.')) {
      const [parent, child] = field.split('.')
      setFormData(prev => ({
        ...prev,
        [parent]: {
          ...prev[parent],
          [child]: value
        }
      }))
    } else {
      setFormData(prev => ({
        ...prev,
        [field]: value
      }))
    }
  }

  const handleInterestChange = (interest, checked) => {
    setFormData(prev => ({
      ...prev,
      interests: checked 
        ? [...prev.interests, interest]
        : prev.interests.filter(i => i !== interest)
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const response = await tripPlannerAPI.generateItinerary(formData)
      
      if (response.success) {
        onItineraryGenerated(response.data)
        navigate('/itinerary')
      } else {
        setError(response.error || 'Failed to generate itinerary')
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to generate itinerary')
    } finally {
      setLoading(false)
    }
  }

  const quickStartPresets = [
    {
      name: 'Jaipur Heritage',
      data: {
        ...formData,
        location_base: 'Jaipur, India',
        travel_dates: ['2025-10-01', '2025-10-05'],
        budget_total: 20000,
        interests: ['heritage', 'food'],
        must_visit: ['Amber Fort', 'City Palace']
      }
    },
    {
      name: 'Varanasi Spiritual',
      data: {
        ...formData,
        location_base: 'Varanasi, India',
        travel_dates: ['2025-11-05', '2025-11-08'],
        budget_total: 15000,
        interests: ['heritage', 'food'],
        must_visit: ['Kashi Vishwanath Temple', 'Ganga Ghats']
      }
    },
    {
      name: 'Goa Adventure',
      data: {
        ...formData,
        location_base: 'Goa, India',
        travel_dates: ['2025-12-15', '2025-12-20'],
        budget_total: 30000,
        interests: ['adventure', 'nightlife', 'food'],
        must_visit: ['Baga Beach', 'Old Goa']
      }
    }
  ]

  const applyPreset = (preset) => {
    setFormData(preset.data)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            AI Trip Planner
          </h1>
          <p className="text-xl text-gray-600">
            Create personalized travel itineraries powered by AI
          </p>
        </div>

        {/* Quick Start Presets */}
        <div className="mb-8">
          <h2 className="text-2xl font-semibold text-gray-800 mb-4">Quick Start</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {quickStartPresets.map((preset, index) => (
              <button
                key={index}
                onClick={() => applyPreset(preset)}
                className="card hover:shadow-lg transition-shadow duration-200 text-left"
              >
                <h3 className="font-semibold text-lg text-gray-800 mb-2">
                  {preset.name}
                </h3>
                <p className="text-sm text-gray-600">
                  {preset.data.location_base} • {preset.data.travel_dates.length - 1} days • 
                  ₹{preset.data.budget_total.toLocaleString()}
                </p>
              </button>
            ))}
          </div>
        </div>

        {/* Main Form */}
        <div className="max-w-4xl mx-auto">
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="card">
              <h2 className="text-2xl font-semibold text-gray-800 mb-6">Trip Details</h2>
              
              {/* Personal Information */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Your Name
                  </label>
                  <input
                    type="text"
                    value={formData.user.name}
                    onChange={(e) => handleInputChange('user.name', e.target.value)}
                    className="input-field"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Language
                  </label>
                  <select
                    value={formData.user.language}
                    onChange={(e) => handleInputChange('user.language', e.target.value)}
                    className="input-field"
                  >
                    <option value="en">English</option>
                    <option value="hi">Hindi</option>
                    <option value="es">Spanish</option>
                    <option value="fr">French</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Currency
                  </label>
                  <select
                    value={formData.user.currency}
                    onChange={(e) => handleInputChange('user.currency', e.target.value)}
                    className="input-field"
                  >
                    <option value="INR">INR (₹)</option>
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                  </select>
                </div>
              </div>

              {/* Travel Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Destination
                  </label>
                  <input
                    type="text"
                    value={formData.location_base}
                    onChange={(e) => handleInputChange('location_base', e.target.value)}
                    className="input-field"
                    placeholder="e.g., Jaipur, India"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Budget (Total)
                  </label>
                  <input
                    type="number"
                    value={formData.budget_total}
                    onChange={(e) => handleInputChange('budget_total', parseInt(e.target.value))}
                    className="input-field"
                    min="1000"
                    required
                  />
                </div>
              </div>

              {/* Travel Dates */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={formData.travel_dates[0]}
                    onChange={(e) => handleInputChange('travel_dates', [e.target.value, formData.travel_dates[1]])}
                    className="input-field"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    End Date
                  </label>
                  <input
                    type="date"
                    value={formData.travel_dates[1]}
                    onChange={(e) => handleInputChange('travel_dates', [formData.travel_dates[0], e.target.value])}
                    className="input-field"
                    required
                  />
                </div>
              </div>

              {/* Interests */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Interests
                </label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {['heritage', 'food', 'nightlife', 'adventure', 'shopping', 'nature', 'culture'].map(interest => (
                    <label key={interest} className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        checked={formData.interests.includes(interest)}
                        onChange={(e) => handleInterestChange(interest, e.target.checked)}
                        className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                      />
                      <span className="text-sm text-gray-700 capitalize">{interest}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Must Visit Places */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Must Visit Places (Optional)
                </label>
                <textarea
                  value={formData.must_visit.join(', ')}
                  onChange={(e) => handleInputChange('must_visit', e.target.value.split(',').map(s => s.trim()).filter(s => s))}
                  className="input-field"
                  rows="2"
                  placeholder="e.g., Amber Fort, City Palace, Hawa Mahal"
                />
              </div>

              {/* Preferences */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Mobility
                  </label>
                  <select
                    value={formData.mobility}
                    onChange={(e) => handleInputChange('mobility', e.target.value)}
                    className="input-field"
                  >
                    <option value="none">No restrictions</option>
                    <option value="reduced">Reduced mobility</option>
                    <option value="wheelchair">Wheelchair accessible</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Priority
                  </label>
                  <select
                    value={formData.priority}
                    onChange={(e) => handleInputChange('priority', e.target.value)}
                    className="input-field"
                  >
                    <option value="min_cost">Minimize cost</option>
                    <option value="comfort">Comfort</option>
                    <option value="rich_experience">Rich experience</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Realtime Sensitivity
                  </label>
                  <select
                    value={formData.realtime_sensitivity}
                    onChange={(e) => handleInputChange('realtime_sensitivity', e.target.value)}
                    className="input-field"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>
              </div>

              {/* Booking Preferences */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Accommodation Class
                  </label>
                  <select
                    value={formData.booking_preferences.accommodation_class}
                    onChange={(e) => handleInputChange('booking_preferences.accommodation_class', e.target.value)}
                    className="input-field"
                  >
                    <option value="budget">Budget</option>
                    <option value="mid">Mid-range</option>
                    <option value="premium">Premium</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Transport
                  </label>
                  <select
                    value={formData.booking_preferences.transport}
                    onChange={(e) => handleInputChange('booking_preferences.transport', e.target.value)}
                    className="input-field"
                  >
                    <option value="train">Train</option>
                    <option value="flight">Flight</option>
                    <option value="private">Private</option>
                  </select>
                </div>
                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={formData.booking_preferences.refundable}
                    onChange={(e) => handleInputChange('booking_preferences.refundable', e.target.checked)}
                    className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                  />
                  <label className="text-sm font-medium text-gray-700">
                    Refundable bookings
                  </label>
                </div>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="error-message border rounded-lg p-4">
                <p className="text-sm">{error}</p>
              </div>
            )}

            {/* Submit Button */}
            <div className="text-center">
              <button
                type="submit"
                disabled={loading}
                className="btn-primary text-lg px-8 py-3 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <span className="flex items-center space-x-2">
                    <div className="loading-spinner w-5 h-5 border-2 border-white border-t-transparent rounded-full"></div>
                    <span>Generating Itinerary...</span>
                  </span>
                ) : (
                  'Generate My Itinerary'
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}

export default HomePage
