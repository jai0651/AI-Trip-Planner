const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));
app.use(express.json());

// Import routes
const planRoutes = require('./routes/plan');
const aiPlanRoutes = require('./routes/aiPlan');
const bookingRoutes = require('./routes/booking');
const emtRoutes = require('./routes/emt');
const paymentRoutes = require('./routes/payment');

// Routes
app.use('/api/plan', planRoutes);
app.use('/api/ai', aiPlanRoutes);
app.use('/api/book', bookingRoutes);
app.use('/api/emt', emtRoutes);
app.use('/api/payment', paymentRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// AI Health check
app.get('/ai/health', async (req, res) => {
  try {
    const aiConfig = require('./config/aiConfig');
    const healthStatus = aiConfig.getHealthStatus();
    res.json(healthStatus);
  } catch (error) {
    res.status(500).json({
      status: 'unhealthy',
      error: error.message,
      timestamp: new Date().toISOString()
    });
  }
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({ 
    error: 'Internal server error',
    message: err.message 
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

app.listen(PORT, () => {
  console.log(`🚀 AI Trip Planner Server running on port ${PORT}`);
  console.log(`📊 Health check: http://localhost:${PORT}/health`);
  console.log(`🤖 AI Health check: http://localhost:${PORT}/ai/health`);
  console.log(`🧪 AI Test: http://localhost:${PORT}/api/ai/test`);
});