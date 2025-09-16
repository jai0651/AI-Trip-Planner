import React, { useState } from 'react'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import HomePage from './pages/HomePage'
import ItineraryPage from './pages/ItineraryPage'
import './App.css'

function App() {
  const [itinerary, setItinerary] = useState(null)

  return (
    <Router>
      <div className="min-h-screen bg-gray-50">
        <Routes>
          <Route 
            path="/" 
            element={<HomePage onItineraryGenerated={setItinerary} />} 
          />
          <Route 
            path="/itinerary" 
            element={<ItineraryPage itinerary={itinerary} />} 
          />
        </Routes>
      </div>
    </Router>
  )
}

export default App
