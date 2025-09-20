import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { tripPlannerAPI } from '../services/api'
import DynamicChatInterface from '../components/DynamicChatInterface'

const HomePage = ({ onItineraryGenerated }) => {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [itinerary, setItinerary] = useState(null)
  const [generationComplete, setGenerationComplete] = useState(false)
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

  const handleItineraryGenerated = (itineraryData) => {
    console.log('Itinerary generated:', itineraryData)
    setItinerary(itineraryData)
    setGenerationComplete(true)
    onItineraryGenerated(itineraryData)
  }

  const handleViewItinerary = () => {
    navigate('/itinerary-ready')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setGenerationComplete(false)
    setItinerary(null)

    try {
      const response = await tripPlannerAPI.generateItinerary(formData)
      
      if (response.success) {
        onItineraryGenerated(response.data)
        // Don't navigate immediately - let the chat show the progress
        // The chat will handle navigation when generation is complete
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
      name: 'Heritage Explorer',
      description: 'Varanasi, India • 3 days • ₹25,000',
      data: {
        user: { name: 'Asha', language: 'en', currency: 'INR' },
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
      }
    },
    {
      name: 'Budget Backpacker',
      description: 'Goa, India • 5 days • ₹15,000',
      data: {
        user: { name: 'Rahul', language: 'en', currency: 'INR' },
        budget_total: 15000,
        travel_dates: ['2025-12-01', '2025-12-06'],
        location_base: 'Goa, India',
        interests: ['adventure', 'beach'],
        must_visit: ['Calangute Beach'],
        mobility: 'none',
        priority: 'min_cost',
        booking_preferences: {
          accommodation_class: 'budget',
          transport: 'bus',
          refundable: false
        },
        realtime_sensitivity: 'low'
      }
    },
    {
      name: 'Luxury Traveler',
      description: 'Mumbai, India • 4 days • ₹75,000',
      data: {
        user: { name: 'Priya', language: 'en', currency: 'INR' },
        budget_total: 75000,
        travel_dates: ['2025-12-15', '2025-12-19'],
        location_base: 'Mumbai, India',
        interests: ['culture', 'food', 'shopping'],
        must_visit: ['Gateway of India'],
        mobility: 'none',
        priority: 'rich_experience',
        booking_preferences: {
          accommodation_class: 'premium',
          transport: 'private',
          refundable: true
        },
        realtime_sensitivity: 'high'
      }
    }
  ]

  const applyPreset = (preset) => {
    setFormData(preset.data)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Form */}
          <div className="lg:col-span-2">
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
                        <option value="GBP">GBP (£)</option>
                      </select>
                    </div>
                  </div>

                  {/* Trip Information */}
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
                        placeholder="e.g., Varanasi, India"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Budget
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
                        onChange={(e) => {
                          const newDates = [...formData.travel_dates]
                          newDates[0] = e.target.value
                          handleInputChange('travel_dates', newDates)
                        }}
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
                        onChange={(e) => {
                          const newDates = [...formData.travel_dates]
                          newDates[1] = e.target.value
                          handleInputChange('travel_dates', newDates)
                        }}
                        className="input-field"
                        required
                      />
                    </div>
                  </div>

                  {/* Interests */}
                  <div className="mb-6">
                    <label className="block text-sm font-medium text-gray-700 mb-3">
                      Interests (Select all that apply)
                    </label>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      {['heritage', 'food', 'adventure', 'culture', 'nature', 'shopping', 'nightlife', 'beach'].map(interest => (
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
                      Must Visit Places (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={formData.must_visit.join(', ')}
                      onChange={(e) => handleInputChange('must_visit', e.target.value.split(',').map(s => s.trim()).filter(s => s))}
                      className="input-field"
                      placeholder="e.g., Kashi Vishwanath Temple, Sarnath"
                    />
                  </div>

                  {/* Priority */}
                  <div className="mb-6">
                    <label className="block text-sm font-medium text-gray-700 mb-3">
                      Priority
                    </label>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {[
                        { value: 'min_cost', label: 'Minimize Cost', desc: 'Budget-friendly options' },
                        { value: 'comfort', label: 'Comfort', desc: 'Balanced experience' },
                        { value: 'rich_experience', label: 'Rich Experience', desc: 'Premium experiences' }
                      ].map(option => (
                        <label key={option.value} className="flex items-start space-x-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50">
                          <input
                            type="radio"
                            name="priority"
                            value={option.value}
                            checked={formData.priority === option.value}
                            onChange={(e) => handleInputChange('priority', e.target.value)}
                            className="mt-1"
                          />
                          <div>
                            <div className="font-medium text-gray-900">{option.label}</div>
                            <div className="text-sm text-gray-500">{option.desc}</div>
                          </div>
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Booking Preferences */}
                  <div className="mb-6">
                    <h3 className="text-lg font-semibold text-gray-800 mb-4">Booking Preferences</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
                </div>
              </form>
            </div>
          </div>

          {/* Chat Interface */}
          <div className="lg:col-span-1">
            {/* Itinerary Ready Button */}
            {(() => {
              console.log('Button visibility check:', { generationComplete, itinerary: !!itinerary });
              return generationComplete && itinerary;
            })() && (
              <div className="mb-6 p-6 bg-green-50 border border-green-200 rounded-lg">
                <div className="text-center">
                  <div className="inline-flex items-center justify-center w-12 h-12 bg-green-100 rounded-full mb-4">
                    <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <h3 className="text-lg font-semibold text-green-800 mb-2">
                    Itinerary Generated Successfully! 🎉
                  </h3>
                  <p className="text-green-700 mb-4">
                    Your {itinerary.summary?.duration_days || 0}-day trip to {itinerary.location_base || 'your destination'} is ready
                  </p>
                  <button
                    onClick={handleViewItinerary}
                    className="btn-primary text-lg px-8 py-3 flex items-center justify-center space-x-2 mx-auto"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                    <span>View Generated Itinerary</span>
                  </button>
                </div>
              </div>
            )}

            <DynamicChatInterface 
              roomId="itinerary-generation" 
              className="h-[600px]"
              onItineraryGenerated={handleItineraryGenerated}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

export default HomePage