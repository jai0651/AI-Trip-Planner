// Jest setup file to load environment variables
const path = require('path');
const envPath = path.resolve(__dirname, '../../.env');

const result = require('dotenv').config({ path: envPath });
if (result.error) {
  console.error('❌ Error loading .env file:', result.error);
}

// Set up any global test configuration
console.log('🧪 Test Environment Setup');
console.log(`📁 Environment: ${process.env.NODE_ENV || 'test'}`);
console.log(`🗺️  Google Maps API Key: ${process.env.GOOGLE_MAPS_API_KEY ? 'Configured' : 'Not configured'}`);
console.log(`🌤️  OpenWeather API Key: ${process.env.OPENWEATHER_API_KEY ? 'Configured' : 'Not configured'}`);
console.log(`🔥 Firestore Project ID: ${process.env.FIRESTORE_PROJECT_ID ? 'Configured' : 'Not configured'}`);
console.log(`🤖 OpenAI API Key: ${process.env.OPENAI_API_KEY ? 'Configured' : 'Not configured'}`);
console.log('─'.repeat(50));
