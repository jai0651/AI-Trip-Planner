const express = require('express');
const { userProfileSchema } = require('../schemas/validation');
const MCPItineraryGenerator = require('../services/mcpItineraryGenerator');

const router = express.Router();

// POST /api/mcp/plan - Generate itinerary using MCP approach
router.post('/', async (req, res) => {
  try {
    // Validate request body
    const validationResult = userProfileSchema.safeParse(req.body);
    if (!validationResult.success) {
      return res.status(400).json({ 
        error: 'Invalid request data',
        details: validationResult.error.errors
      });
    }

    const userProfile = validationResult.data;
    const roomId = req.query.room || req.body.roomId || 'default';
    
    // Generate itinerary using MCP approach
    const generator = new MCPItineraryGenerator();
    const itinerary = await generator.generateItinerary(userProfile, roomId);
    
    res.json({
      success: true,
      data: itinerary,
      meta: {
        approach: 'mcp',
        generated_at: new Date().toISOString(),
        version: '1.0.0'
      }
    });

  } catch (error) {
    console.error('MCP Plan generation error:', error);
    res.status(500).json({
      error: 'Failed to generate MCP itinerary',
      message: error.message
    });
  }
});

// GET /api/mcp/tools - Get available MCP tools
router.get('/tools', async (req, res) => {
  try {
    const generator = new MCPItineraryGenerator();
    const tools = generator.decisionEngine.toolRegistry.getAvailableTools();
    
    res.json({
      success: true,
      tools: tools,
      total_tools: tools.length
    });
  } catch (error) {
    console.error('Error getting MCP tools:', error);
    res.status(500).json({
      error: 'Failed to get MCP tools',
      message: error.message
    });
  }
});

// GET /api/mcp/tools/:category - Get tools by category
router.get('/tools/:category', async (req, res) => {
  try {
    const { category } = req.params;
    const generator = new MCPItineraryGenerator();
    const tools = generator.decisionEngine.toolRegistry.getToolsByCategory(category);
    
    res.json({
      success: true,
      category: category,
      tools: tools,
      total_tools: tools.length
    });
  } catch (error) {
    console.error('Error getting MCP tools by category:', error);
    res.status(500).json({
      error: 'Failed to get MCP tools by category',
      message: error.message
    });
  }
});

module.exports = router;
