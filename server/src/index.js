const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const http = require('http');
const logger = require('./utils/logger');

// Load environment variables
dotenv.config();

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 4000;

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true
}));
app.use(express.json());

// Import services
const chatService = require('./services/chatService');

// Import routes
const mcpPlanRoutes = require('./routes/mcpPlan');
const chatRoutes = require('./routes/chat');
const bookingRoutes = require('./routes/booking');
const emtRoutes = require('./routes/emt');
const paymentRoutes = require('./routes/payment');

// Routes 
app.use('/api/mcp', mcpPlanRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/book', bookingRoutes);
app.use('/api/emt', emtRoutes);
app.use('/api/payment', paymentRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});



// Error handling middleware
app.use((err, req, res, next) => {
  logger.error('Express error:', { error: err.message, stack: err.stack, url: req.url, method: req.method });
  res.status(500).json({ 
    error: 'Internal server error',
    message: err.message 
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// Initialize WebSocket server
chatService.initialize(server);

// Start server
server.listen(PORT, () => {
  logger.info(`🚀 AI Trip Planner Server running on port ${PORT}`);
  logger.info(`💬 WebSocket: ws://localhost:${PORT}/ws`);
});