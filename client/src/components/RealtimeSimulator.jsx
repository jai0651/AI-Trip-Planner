import React, { useState } from 'react'

const RealtimeSimulator = ({ onReplan }) => {
  const [isOpen, setIsOpen] = useState(false)
  const [selectedEvent, setSelectedEvent] = useState('')
  const [eventData, setEventData] = useState({})

  const events = [
    {
      id: 'weather',
      name: 'Weather Alert',
      description: 'Heavy rain forecast',
      data: {
        severity: 'high',
        description: 'Heavy rain expected from 2 PM to 6 PM. Consider indoor activities.'
      }
    },
    {
      id: 'delay',
      name: 'Flight Delayed',
      description: 'Transportation delay',
      data: {
        severity: 'medium',
        description: 'Flight delayed by 2 hours. Adjust schedule accordingly.'
      }
    },
    {
      id: 'cancellation',
      name: 'Activity Cancelled',
      description: 'Experience unavailable',
      data: {
        severity: 'high',
        description: 'Amber Fort tour cancelled due to maintenance. Suggest alternative.'
      }
    },
    {
      id: 'traffic',
      name: 'Traffic Jam',
      description: 'Transportation delay',
      data: {
        severity: 'medium',
        description: 'Heavy traffic on main roads. Add 30 minutes to travel time.'
      }
    }
  ]

  const handleEventSelect = (event) => {
    setSelectedEvent(event.id)
    setEventData(event.data)
  }

  const handleSimulate = () => {
    if (selectedEvent && onReplan) {
      onReplan(selectedEvent, eventData)
      setIsOpen(false)
      setSelectedEvent('')
      setEventData({})
    }
  }

  return (
    <div className="card">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-semibold text-gray-800">Realtime Events</h3>
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="text-sm text-blue-600 hover:text-blue-800"
        >
          {isOpen ? 'Hide' : 'Simulate'}
        </button>
      </div>

      {isOpen && (
        <div className="space-y-4">
          <p className="text-sm text-gray-600">
            Simulate real-time events to see how the itinerary adapts:
          </p>

          <div className="space-y-2">
            {events.map((event) => (
              <label key={event.id} className="flex items-start space-x-3">
                <input
                  type="radio"
                  name="event"
                  value={event.id}
                  checked={selectedEvent === event.id}
                  onChange={() => handleEventSelect(event)}
                  className="mt-1"
                />
                <div className="flex-1">
                  <div className="font-medium text-gray-800 text-sm">
                    {event.name}
                  </div>
                  <div className="text-xs text-gray-600">
                    {event.description}
                  </div>
                </div>
              </label>
            ))}
          </div>

          {selectedEvent && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
              <div className="text-sm text-yellow-800">
                <strong>Event Details:</strong> {eventData.description}
              </div>
            </div>
          )}

          <div className="flex space-x-2">
            <button
              onClick={() => {
                setIsOpen(false)
                setSelectedEvent('')
                setEventData({})
              }}
              className="btn-secondary flex-1 text-sm"
            >
              Cancel
            </button>
            <button
              onClick={handleSimulate}
              disabled={!selectedEvent}
              className="btn-primary flex-1 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Simulate Event
            </button>
          </div>
        </div>
      )}

      {!isOpen && (
        <div className="text-sm text-gray-600">
          <p>Click "Simulate" to test real-time replanning with various events like weather alerts, delays, and cancellations.</p>
        </div>
      )}
    </div>
  )
}

export default RealtimeSimulator
