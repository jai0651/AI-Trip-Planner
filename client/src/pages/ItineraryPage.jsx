import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { GoogleMap, LoadScript, Marker, DirectionsRenderer } from '@react-google-maps/api'
import { tripPlannerAPI } from '../services/api'
import BookingModal from '../components/BookingModal'
import RealtimeSimulator from '../components/RealtimeSimulator'

const ItineraryPage = ({ itinerary }) => {
  const navigate = useNavigate()
  const [showBookingModal, setShowBookingModal] = useState(false)
  const [bookingStatus, setBookingStatus] = useState(null)
  const [mapCenter, setMapCenter] = useState({ lat: 26.9124, lng: 75.7873 })
  const [markers, setMarkers] = useState([])
  const [directions, setDirections] = useState(null)

  useEffect(() => {
    if (!itinerary) {
      navigate('/')
      return
    }

    // Extract coordinates for map
    const coordinates = []
    itinerary.days.forEach(day => {
      day.segments.forEach(segment => {
        if (segment.place_id && segment.type === 'visit') {
          // Mock coordinates for demo - in production, get from Google Places API
          coordinates.push({
            lat: mapCenter.lat + (Math.random() - 0.5) * 0.1,
            lng: mapCenter.lng + (Math.random() - 0.5) * 0.1,
            title: segment.title,
            time: segment.time_start
          })
        }
      })
    })

    setMarkers(coordinates)
  }, [itinerary, navigate, mapCenter])

  const handleBookAll = () => {
    setShowBookingModal(true)
  }

  const handleBookingComplete = (status) => {
    setBookingStatus(status)
    setShowBookingModal(false)
  }

  const handleReplan = async (eventType, eventData) => {
    try {
      const response = await tripPlannerAPI.replanItinerary(
        itinerary.trip_id,
        eventType,
        eventData
      )
      
      if (response.success) {
        // Update itinerary with replanned data
        window.location.reload() // Simple refresh for demo
      }
    } catch (error) {
      console.error('Replan failed:', error)
    }
  }

  if (!itinerary) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-semibold text-gray-800 mb-4">
            No Itinerary Found
          </h2>
          <button
            onClick={() => navigate('/')}
            className="btn-primary"
          >
            Create New Itinerary
          </button>
        </div>
      </div>
    )
  }

  const mapContainerStyle = {
    width: '100%',
    height: '400px'
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="container mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                Your Trip to {itinerary.user.name}
              </h1>
              <p className="text-gray-600">
                {itinerary.summary.duration_days} days • {itinerary.user.currency} {itinerary.summary.total_cost.toLocaleString()}
              </p>
            </div>
            <div className="flex space-x-4">
              <button
                onClick={() => navigate('/itinerary-ready')}
                className="btn-secondary"
              >
                Back to Summary
              </button>
              <button
                onClick={() => navigate('/')}
                className="btn-secondary"
              >
                New Trip
              </button>
              <button
                onClick={handleBookAll}
                className="btn-primary"
                disabled={bookingStatus?.success}
              >
                {bookingStatus?.success ? 'Booked ✓' : 'Book All'}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Summary */}
            <div className="card">
              <h2 className="text-xl font-semibold text-gray-800 mb-4">Trip Summary</h2>
              <p className="text-gray-700 mb-4">{itinerary.summary.human}</p>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <div className="text-2xl font-bold text-blue-600">
                    {itinerary.summary.duration_days}
                  </div>
                  <div className="text-sm text-blue-800">Days</div>
                </div>
                <div className="text-center p-4 bg-green-50 rounded-lg">
                  <div className="text-2xl font-bold text-green-600">
                    {itinerary.summary.total_cost.toLocaleString()}
                  </div>
                  <div className="text-sm text-green-800">{itinerary.user.currency}</div>
                </div>
                <div className="text-center p-4 bg-purple-50 rounded-lg">
                  <div className="text-2xl font-bold text-purple-600">
                    {itinerary.days.reduce((total, day) => total + day.segments.length, 0)}
                  </div>
                  <div className="text-sm text-purple-800">Activities</div>
                </div>
              </div>

              <div className="mt-4">
                <h3 className="font-semibold text-gray-800 mb-2">Why This Trip?</h3>
                <ul className="list-disc list-inside space-y-1 text-gray-700">
                  {itinerary.summary.top_3_justifications.map((reason, index) => (
                    <li key={index}>{reason}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Daily Itinerary */}
            <div className="space-y-6">
              <h2 className="text-2xl font-semibold text-gray-800">Daily Itinerary</h2>
              
              {itinerary.days.map((day, dayIndex) => (
                <div key={dayIndex} className="card itinerary-day">
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-semibold text-gray-800">
                      Day {day.day_index} - {new Date(day.date).toLocaleDateString('en-US', { 
                        weekday: 'long', 
                        year: 'numeric', 
                        month: 'long', 
                        day: 'numeric' 
                      })}
                    </h3>
                    <div className="text-sm font-medium text-gray-600">
                      {itinerary.user.currency} {day.daily_cost.toLocaleString()}
                    </div>
                  </div>

                  <div className="space-y-3">
                    {day.segments.map((segment, segmentIndex) => (
                      <div key={segmentIndex} className="segment-card bg-gray-50 rounded-lg p-4">
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <div className="flex items-center space-x-2 mb-2">
                              <span className="text-sm font-medium text-blue-600 bg-blue-100 px-2 py-1 rounded">
                                {segment.time_start} - {segment.time_end}
                              </span>
                              <span className="text-sm font-medium text-gray-600 bg-gray-200 px-2 py-1 rounded">
                                {segment.type.replace('_', ' ').toUpperCase()}
                              </span>
                            </div>
                            <h4 className="font-semibold text-gray-800 mb-1">
                              {segment.title}
                            </h4>
                            {segment.address && (
                              <p className="text-sm text-gray-600 mb-2">
                                📍 {segment.address}
                              </p>
                            )}
                            {segment.notes && (
                              <p className="text-sm text-gray-700 mb-2">
                                {segment.notes}
                              </p>
                            )}
                            <div className="text-sm font-medium text-green-600">
                              {itinerary.user.currency} {segment.estimated_cost}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {day.hidden_gem && (
                    <div className="mt-4 p-3 bg-yellow-50 border-l-4 border-yellow-400 rounded">
                      <p className="text-sm text-yellow-800">
                        <span className="font-semibold">💎 Hidden Gem:</span> {day.hidden_gem}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Warnings */}
            {itinerary.warnings && itinerary.warnings.length > 0 && (
              <div className="card bg-yellow-50 border-yellow-200">
                <h3 className="font-semibold text-yellow-800 mb-2">⚠️ Important Warnings</h3>
                <ul className="space-y-1">
                  {itinerary.warnings.map((warning, index) => (
                    <li key={index} className="text-sm text-yellow-700">
                      {warning}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Map */}
            <div className="card">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Map View</h3>
              <LoadScript googleMapsApiKey={import.meta.env.VITE_GOOGLE_MAPS_API_KEY}>
                <GoogleMap
                  mapContainerStyle={mapContainerStyle}
                  center={mapCenter}
                  zoom={12}
                >
                  {markers.map((marker, index) => (
                    <Marker
                      key={index}
                      position={{ lat: marker.lat, lng: marker.lng }}
                      title={`${marker.title} (${marker.time})`}
                    />
                  ))}
                  {directions && <DirectionsRenderer directions={directions} />}
                </GoogleMap>
              </LoadScript>
            </div>

            {/* Cost Breakdown */}
            <div className="card cost-breakdown text-white">
              <h3 className="text-lg font-semibold mb-4">Cost Breakdown</h3>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span>Accommodation</span>
                  <span>{itinerary.user.currency} 7,000</span>
                </div>
                <div className="flex justify-between">
                  <span>Food & Dining</span>
                  <span>{itinerary.user.currency} 3,200</span>
                </div>
                <div className="flex justify-between">
                  <span>Experiences</span>
                  <span>{itinerary.user.currency} 4,500</span>
                </div>
                <div className="flex justify-between">
                  <span>Transport</span>
                  <span>{itinerary.user.currency} 1,600</span>
                </div>
                <div className="flex justify-between border-t border-white/20 pt-2 font-semibold">
                  <span>Total</span>
                  <span>{itinerary.user.currency} {itinerary.summary.total_cost.toLocaleString()}</span>
                </div>
              </div>
            </div>

            {/* Bookable Items */}
            {itinerary.bookable_items && itinerary.bookable_items.length > 0 && (
              <div className="card">
                <h3 className="text-lg font-semibold text-gray-800 mb-4">Bookable Items</h3>
                <div className="space-y-3">
                  {itinerary.bookable_items.map((item, index) => (
                    <div key={index} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                      <div>
                        <div className="font-medium text-gray-800 capitalize">
                          {item.type}
                        </div>
                        <div className="text-sm text-gray-600">
                          {item.provider} • {item.cancellable ? 'Refundable' : 'Non-refundable'}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-semibold text-gray-800">
                          {item.currency} {item.price.toLocaleString()}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Realtime Simulator */}
            <RealtimeSimulator onReplan={handleReplan} />
          </div>
        </div>
      </div>

      {/* Booking Modal */}
      {showBookingModal && (
        <BookingModal
          itinerary={itinerary}
          onClose={() => setShowBookingModal(false)}
          onComplete={handleBookingComplete}
        />
      )}
    </div>
  )
}

export default ItineraryPage
