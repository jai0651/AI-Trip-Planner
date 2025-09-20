import React from 'react'
import { useNavigate } from 'react-router-dom'

const ItineraryReadyPage = ({ itinerary }) => {
  const navigate = useNavigate()

  const handleViewItinerary = () => {
    navigate('/itinerary')
  }

  const handleCreateNew = () => {
    navigate('/')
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

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <div className="max-w-2xl mx-auto px-4">
        {/* Success Animation */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-24 h-24 bg-green-100 rounded-full mb-6">
            <svg 
              className="w-12 h-12 text-green-600" 
              fill="none" 
              stroke="currentColor" 
              viewBox="0 0 24 24"
            >
              <path 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                strokeWidth={2} 
                d="M5 13l4 4L19 7" 
              />
            </svg>
          </div>
          
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            Itinerary Generated Successfully! 🎉
          </h1>
          
          <p className="text-xl text-gray-600 mb-8">
            Your personalized travel plan for <strong>{itinerary.user.name}</strong> is ready
          </p>
        </div>

        {/* Itinerary Preview Card */}
        <div className="bg-white rounded-2xl shadow-xl p-8 mb-8">
          <div className="text-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              {itinerary.summary.duration_days} Days in {itinerary.location_base}
            </h2>
            <p className="text-gray-600">
              {itinerary.summary.human}
            </p>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <div className="text-2xl font-bold text-blue-600">
                {itinerary.summary.duration_days}
              </div>
              <div className="text-sm text-blue-800">Days</div>
            </div>
            <div className="text-center p-4 bg-green-50 rounded-lg">
              <div className="text-2xl font-bold text-green-600">
                {itinerary.user.currency} {itinerary.summary.total_cost.toLocaleString()}
              </div>
              <div className="text-sm text-green-800">Total Cost</div>
            </div>
            <div className="text-center p-4 bg-purple-50 rounded-lg">
              <div className="text-2xl font-bold text-purple-600">
                {itinerary.days.reduce((total, day) => total + day.segments.length, 0)}
              </div>
              <div className="text-sm text-purple-800">Activities</div>
            </div>
          </div>

          {/* Highlights */}
          <div className="mb-6">
            <h3 className="font-semibold text-gray-800 mb-3">Why This Trip?</h3>
            <ul className="space-y-2">
              {itinerary.summary.top_3_justifications.map((reason, index) => (
                <li key={index} className="flex items-start space-x-2">
                  <span className="text-green-500 mt-1">✓</span>
                  <span className="text-gray-700">{reason}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Day Preview */}
          <div className="mb-6">
            <h3 className="font-semibold text-gray-800 mb-3">Daily Highlights</h3>
            <div className="space-y-2">
              {itinerary.days.slice(0, 3).map((day, index) => (
                <div key={index} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                  <div>
                    <span className="font-medium text-gray-800">
                      Day {day.day_index}
                    </span>
                    <span className="text-sm text-gray-600 ml-2">
                      {new Date(day.date).toLocaleDateString('en-US', { 
                        weekday: 'short', 
                        month: 'short', 
                        day: 'numeric' 
                      })}
                    </span>
                  </div>
                  <div className="text-sm text-gray-600">
                    {day.segments.length} activities
                  </div>
                </div>
              ))}
              {itinerary.days.length > 3 && (
                <div className="text-center text-sm text-gray-500">
                  +{itinerary.days.length - 3} more days
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <button
            onClick={handleViewItinerary}
            className="btn-primary text-lg px-8 py-4 flex items-center justify-center space-x-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
            <span>View Full Itinerary</span>
          </button>
          
          <button
            onClick={handleCreateNew}
            className="btn-secondary text-lg px-8 py-4 flex items-center justify-center space-x-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            <span>Create New Trip</span>
          </button>
        </div>

        {/* Additional Info */}
        <div className="text-center mt-8 text-sm text-gray-500">
          <p>Your itinerary includes detailed daily plans, maps, and booking options</p>
        </div>
      </div>
    </div>
  )
}

export default ItineraryReadyPage
