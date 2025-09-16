import React, { useState } from 'react'
import { tripPlannerAPI } from '../services/api'

const BookingModal = ({ itinerary, onClose, onComplete }) => {
  const [step, setStep] = useState(1) // 1: Review, 2: Payment, 3: Confirmation
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [paymentData, setPaymentData] = useState({
    cardNumber: '',
    expiryDate: '',
    cvv: '',
    name: ''
  })
  const [bookingResult, setBookingResult] = useState(null)

  const totalAmount = itinerary.bookable_items?.reduce((sum, item) => sum + item.price, 0) || 0

  const handlePaymentSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      // Simulate payment verification
      const paymentResponse = await tripPlannerAPI.verifyPayment(
        'valid_payment_token',
        totalAmount,
        itinerary.user.currency
      )

      if (paymentResponse.success) {
        // Proceed with booking
        const bookingResponse = await tripPlannerAPI.bookItinerary(
          itinerary.trip_id,
          paymentResponse.payment_id,
          `booking_${Date.now()}`
        )

        if (bookingResponse.success) {
          setBookingResult(bookingResponse)
          setStep(3)
        } else {
          setError(bookingResponse.error || 'Booking failed')
        }
      } else {
        setError('Payment verification failed')
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Payment failed')
    } finally {
      setLoading(false)
    }
  }

  const handleInputChange = (field, value) => {
    setPaymentData(prev => ({
      ...prev,
      [field]: value
    }))
  }

  const formatCardNumber = (value) => {
    return value.replace(/\s/g, '').replace(/(.{4})/g, '$1 ').trim()
  }

  const formatExpiryDate = (value) => {
    return value.replace(/\D/g, '').replace(/(.{2})/, '$1/').slice(0, 5)
  }

  if (step === 1) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
          <div className="p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-semibold text-gray-800">Review & Book</h2>
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>

            <div className="space-y-6">
              {/* Trip Summary */}
              <div>
                <h3 className="text-lg font-semibold text-gray-800 mb-3">Trip Summary</h3>
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-gray-700 mb-2">
                    <strong>{itinerary.summary.duration_days} days</strong> in {itinerary.location_base}
                  </p>
                  <p className="text-gray-600 text-sm">
                    {itinerary.summary.human}
                  </p>
                </div>
              </div>

              {/* Bookable Items */}
              <div>
                <h3 className="text-lg font-semibold text-gray-800 mb-3">Items to Book</h3>
                <div className="space-y-3">
                  {itinerary.bookable_items?.map((item, index) => (
                    <div key={index} className="flex justify-between items-center p-3 border rounded-lg">
                      <div>
                        <div className="font-medium text-gray-800 capitalize">
                          {item.type}
                        </div>
                        <div className="text-sm text-gray-600">
                          {item.provider} • {item.cancellable ? 'Refundable' : 'Non-refundable'}
                        </div>
                      </div>
                      <div className="font-semibold text-gray-800">
                        {item.currency} {item.price.toLocaleString()}
                      </div>
                    </div>
                  )) || (
                    <p className="text-gray-500 text-center py-4">
                      No bookable items available
                    </p>
                  )}
                </div>
              </div>

              {/* Total */}
              <div className="border-t pt-4">
                <div className="flex justify-between items-center text-lg font-semibold">
                  <span>Total Amount</span>
                  <span>{itinerary.user.currency} {totalAmount.toLocaleString()}</span>
                </div>
              </div>

              <div className="flex space-x-4">
                <button
                  onClick={onClose}
                  className="btn-secondary flex-1"
                >
                  Cancel
                </button>
                <button
                  onClick={() => setStep(2)}
                  className="btn-primary flex-1"
                  disabled={totalAmount === 0}
                >
                  Proceed to Payment
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (step === 2) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-lg max-w-md w-full">
          <div className="p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-semibold text-gray-800">Payment</h2>
              <button
                onClick={onClose}
                className="text-gray-400 hover:text-gray-600"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handlePaymentSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Card Number
                </label>
                <input
                  type="text"
                  value={paymentData.cardNumber}
                  onChange={(e) => handleInputChange('cardNumber', formatCardNumber(e.target.value))}
                  className="input-field"
                  placeholder="1234 5678 9012 3456"
                  maxLength="19"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Expiry Date
                  </label>
                  <input
                    type="text"
                    value={paymentData.expiryDate}
                    onChange={(e) => handleInputChange('expiryDate', formatExpiryDate(e.target.value))}
                    className="input-field"
                    placeholder="MM/YY"
                    maxLength="5"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    CVV
                  </label>
                  <input
                    type="text"
                    value={paymentData.cvv}
                    onChange={(e) => handleInputChange('cvv', e.target.value.replace(/\D/g, '').slice(0, 4))}
                    className="input-field"
                    placeholder="123"
                    maxLength="4"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Cardholder Name
                </label>
                <input
                  type="text"
                  value={paymentData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  className="input-field"
                  placeholder="John Doe"
                  required
                />
              </div>

              {error && (
                <div className="error-message border rounded-lg p-3">
                  <p className="text-sm">{error}</p>
                </div>
              )}

              <div className="flex space-x-4">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="btn-secondary flex-1"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="btn-primary flex-1"
                >
                  {loading ? 'Processing...' : `Pay ${itinerary.user.currency} ${totalAmount.toLocaleString()}`}
                </button>
              </div>
            </form>

            <div className="mt-4 p-3 bg-blue-50 rounded-lg">
              <p className="text-xs text-blue-800">
                🔒 This is a demo payment. No real money will be charged. 
                Use any card details to proceed.
              </p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (step === 3) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-lg max-w-md w-full">
          <div className="p-6 text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
              </svg>
            </div>

            <h2 className="text-2xl font-semibold text-gray-800 mb-2">
              Booking Confirmed!
            </h2>
            <p className="text-gray-600 mb-6">
              Your trip has been successfully booked. You'll receive a confirmation email shortly.
            </p>

            {bookingResult && (
              <div className="bg-gray-50 rounded-lg p-4 mb-6 text-left">
                <h3 className="font-semibold text-gray-800 mb-2">Booking Details</h3>
                <div className="space-y-1 text-sm">
                  <div className="flex justify-between">
                    <span>Trip ID:</span>
                    <span className="font-mono">{bookingResult.trip_id}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Total Amount:</span>
                    <span>{itinerary.user.currency} {bookingResult.total_cost?.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Booking Date:</span>
                    <span>{new Date(bookingResult.booking_date).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>
            )}

            <button
              onClick={() => {
                onComplete(bookingResult)
                onClose()
              }}
              className="btn-primary w-full"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    )
  }

  return null
}

export default BookingModal
