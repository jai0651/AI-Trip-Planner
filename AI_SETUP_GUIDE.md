# AI Integration Setup Guide

## 🎯 Overview
This guide will help you set up the AI-powered trip planner with configurable backends:
- **OpenAI API** (fastest to prototype)
- **OpenRouter API** (100+ models, unified access) - **RECOMMENDED**
- **Local LLM** (Llama 2 via llama.cpp - offline/privacy)
- **Hugging Face Inference API** (managed alternative)

## 🚀 Quick Start

### 1. Install Dependencies
```bash
cd server
npm install
```

### 2. Environment Configuration
```bash
# Copy the example environment file
cp env.example .env

# Edit .env with your API keys
nano .env
```

### 3. Choose Your AI Backend

#### Option A: OpenRouter (Recommended - 100+ Models)
```bash
# Add to .env
OPENROUTER_API_KEY=your_openrouter_api_key_here
OPENROUTER_MODEL=openai/gpt-4o-mini
AI_BACKEND=openrouter
```

#### Option B: OpenAI (Direct API)
```bash
# Add to .env
OPENAI_API_KEY=your_openai_api_key_here
AI_BACKEND=openai
```

#### Option C: Hugging Face (Free Alternative)
```bash
# Add to .env
HUGGINGFACE_API_KEY=your_huggingface_api_key_here
AI_BACKEND=huggingface
```

#### Option D: Local LLM (Privacy/Offline)
```bash
# Install llama.cpp
# Download a model (e.g., Llama 2 7B)
# Add to .env
LOCAL_LLM_PATH=./models/llama-2-7b-chat.gguf
AI_BACKEND=local
```

### 4. Test AI Integration
```bash
# Test AI service
npm run ai:test

# Or test via API
curl http://localhost:4000/api/ai/test
```

## 🔧 Detailed Setup

### OpenAI Setup

1. **Get API Key**
   - Go to [OpenAI Platform](https://platform.openai.com/)
   - Create account and get API key
   - Add billing information

2. **Configure Environment**
   ```bash
   OPENAI_API_KEY=sk-your-key-here
   OPENAI_MODEL=gpt-4
   OPENAI_TEMPERATURE=0.7
   OPENAI_MAX_TOKENS=2000
   ```

3. **Test Connection**
   ```bash
   curl -X POST http://localhost:4000/api/ai/health
   ```

### Hugging Face Setup

1. **Get API Key**
   - Go to [Hugging Face](https://huggingface.co/)
   - Create account and get API key
   - No billing required for basic usage

2. **Configure Environment**
   ```bash
   HUGGINGFACE_API_KEY=hf_your-key-here
   HUGGINGFACE_MODEL=microsoft/DialoGPT-medium
   ```

3. **Test Connection**
   ```bash
   curl -X POST http://localhost:4000/api/ai/health
   ```

### Local LLM Setup

1. **Install llama.cpp**
   ```bash
   # On macOS
   brew install llama-cpp
   
   # On Ubuntu/Debian
   sudo apt install llama-cpp
   
   # Or build from source
   git clone https://github.com/ggerganov/llama.cpp.git
   cd llama.cpp
   make
   ```

2. **Download Model**
   ```bash
   # Create models directory
   mkdir -p models
   
   # Download Llama 2 7B (example)
   # You'll need to get this from Meta or Hugging Face
   # Place the .gguf file in ./models/
   ```

3. **Configure Environment**
   ```bash
   LOCAL_LLM_PATH=./models/llama-2-7b-chat.gguf
   LOCAL_LLM_GPU_LAYERS=20
   LOCAL_LLM_CONTEXT_SIZE=4096
   ```

4. **Test Connection**
   ```bash
   # Test if llama-cpp is working
   llama-cpp --help
   
   # Test via API
   curl -X POST http://localhost:4000/api/ai/health
   ```

## 🎛️ Runtime Configuration

### Switch Backends at Runtime
```bash
# Switch to OpenAI
curl -X POST http://localhost:4000/api/ai/switch-backend \
  -H "Content-Type: application/json" \
  -d '{"backend": "openai"}'

# Switch to Hugging Face
curl -X POST http://localhost:4000/api/ai/switch-backend \
  -H "Content-Type: application/json" \
  -d '{"backend": "huggingface"}'

# Switch to Local LLM
curl -X POST http://localhost:4000/api/ai/switch-backend \
  -H "Content-Type: application/json" \
  -d '{"backend": "local"}'
```

### Check Available Backends
```bash
curl http://localhost:4000/api/ai/backends
```

## 🧪 Testing

### Test AI Service
```bash
# Run comprehensive AI tests
npm run ai:test

# Test specific functionality
curl -X POST http://localhost:4000/api/ai/test
```

### Test Itinerary Generation
```bash
curl -X POST http://localhost:4000/api/ai/plan \
  -H "Content-Type: application/json" \
  -d '{
    "user": {
      "name": "Test User",
      "language": "en",
      "currency": "INR"
    },
    "budget_total": 25000,
    "travel_dates": ["2025-11-05", "2025-11-08"],
    "location_base": "Jaipur, India",
    "interests": ["heritage", "food"],
    "mobility": "none",
    "priority": "rich_experience",
    "booking_preferences": {
      "accommodation_class": "mid",
      "transport": "train",
      "refundable": true
    },
    "realtime_sensitivity": "medium"
  }'
```

## 📊 Monitoring

### Health Check
```bash
# Check overall health
curl http://localhost:4000/health

# Check AI-specific health
curl http://localhost:4000/ai/health
```

### Performance Metrics
```bash
# Get AI metrics
curl http://localhost:4000/api/ai/backends
```

## 🔧 Troubleshooting

### Common Issues

1. **"No AI backends are available"**
   - Check your API keys in .env
   - Verify the backend is enabled
   - Check network connectivity

2. **"OpenAI API key invalid"**
   - Verify your API key is correct
   - Check if you have billing set up
   - Ensure you have API access

3. **"Local LLM not found"**
   - Check if llama-cpp is installed
   - Verify the model path is correct
   - Ensure the model file exists

4. **"Hugging Face model loading"**
   - Wait a few minutes for the model to load
   - Check if the model is available
   - Verify your API key

### Debug Mode
```bash
# Enable debug logging
DEBUG=ai:* npm run dev
```

### Logs
```bash
# Check server logs
tail -f logs/server.log

# Check AI-specific logs
grep "AI" logs/server.log
```

## 💰 Cost Management

### OpenAI Costs
- GPT-4: ~$0.03 per 1K tokens
- GPT-3.5: ~$0.002 per 1K tokens
- Monitor usage in OpenAI dashboard

### Hugging Face Costs
- Free tier: 1000 requests/month
- Paid: $0.06 per 1K tokens
- Monitor usage in HF dashboard

### Local LLM Costs
- No API costs
- Only compute costs (electricity)
- One-time model download

## 🔒 Security

### API Key Management
- Never commit API keys to git
- Use environment variables
- Rotate keys regularly
- Monitor usage for anomalies

### Local LLM Security
- Models run locally
- No data sent to external services
- Full privacy and control

## 📈 Performance Optimization

### Caching
```bash
# Enable AI response caching
AI_ENABLE_CACHE=true
AI_CACHE_TTL=300000  # 5 minutes
```

### Token Optimization
```bash
# Reduce token usage
OPENAI_MAX_TOKENS=1000
OPENAI_TEMPERATURE=0.3  # More deterministic
```

### Backend Priority
```bash
# Set backend priority in aiConfig.js
# Lower number = higher priority
```

## 🚀 Production Deployment

### Environment Variables
```bash
# Production .env
NODE_ENV=production
AI_BACKEND=openai
AI_FALLBACK_BACKEND=huggingface
OPENAI_API_KEY=your_production_key
HUGGINGFACE_API_KEY=your_production_key
```

### Monitoring
- Set up health checks
- Monitor API usage
- Set up alerts for failures
- Track performance metrics

### Scaling
- Use multiple API keys for rate limiting
- Implement request queuing
- Add load balancing
- Monitor costs and usage

## 🎯 Next Steps

1. **Test with your preferred backend**
2. **Customize prompts for your use case**
3. **Add more AI features**
4. **Monitor performance and costs**
5. **Scale for production**

## 📚 Additional Resources

- [OpenAI API Documentation](https://platform.openai.com/docs)
- [Hugging Face Inference API](https://huggingface.co/docs/api-inference)
- [llama.cpp Documentation](https://github.com/ggerganov/llama.cpp)
- [AI Trip Planner Documentation](./README.md)

## 🆘 Support

If you encounter issues:
1. Check the troubleshooting section
2. Review the logs
3. Test with different backends
4. Check API key validity
5. Verify network connectivity

For additional help, check the main README or create an issue in the repository.
