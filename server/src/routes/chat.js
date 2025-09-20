const express = require('express');
const ConversationManager = require('../services/ConversationManager');
const { userProfileSchema } = require('../schemas/validation');

const router = express.Router();

// Initialize conversation manager
const conversationManager = new ConversationManager();

// Initialize on startup
conversationManager.initialize().catch(error => {
  console.error('Failed to initialize Conversation Manager:', error);
});

// POST /api/chat/start - Start a new conversation
router.post('/start', async (req, res) => {
  try {
    const { roomId, userProfile } = req.body;
    
    if (!roomId) {
      return res.status(400).json({
        error: 'Room ID is required'
      });
    }

    // Validate user profile if provided
    let validatedUserProfile = null;
    if (userProfile) {
      const validationResult = userProfileSchema.safeParse(userProfile);
      if (!validationResult.success) {
        return res.status(400).json({
          error: 'Invalid user profile',
          details: validationResult.error.errors
        });
      }
      validatedUserProfile = validationResult.data;
    }

    // Start conversation
    const conversation = await conversationManager.startConversation(roomId, validatedUserProfile);
    
    res.json({
      success: true,
      conversation: {
        roomId: conversation.roomId,
        isActive: conversation.isActive,
        createdAt: conversation.createdAt,
        context: {
          availableTools: conversation.context.availableTools.length,
          gatheredData: Object.keys(conversation.context.gatheredData).length
        }
      }
    });

  } catch (error) {
    console.error('Error starting conversation:', error);
    res.status(500).json({
      error: 'Failed to start conversation',
      message: error.message
    });
  }
});

// POST /api/chat/message - Send a message to the conversation
router.post('/message', async (req, res) => {
  try {
    const { roomId, message } = req.body;
    
    if (!roomId || !message) {
      return res.status(400).json({
        error: 'Room ID and message are required'
      });
    }

    // Check if conversation exists, if not create one
    let conversation = conversationManager.getConversation(roomId);
    if (!conversation) {
      console.log(`Creating new conversation for room: ${roomId}`);
      conversation = await conversationManager.startConversation(roomId);
    }

    // Process message
    await conversationManager.processMessage(roomId, message);
    
    res.json({
      success: true,
      message: 'Message processed successfully'
    });

  } catch (error) {
    console.error('Error processing message:', error);
    res.status(500).json({
      error: 'Failed to process message',
      message: error.message
    });
  }
});

// GET /api/chat/conversation/:roomId - Get conversation state
router.get('/conversation/:roomId', async (req, res) => {
  try {
    const { roomId } = req.params;
    
    const conversation = conversationManager.getConversation(roomId);
    
    if (!conversation) {
      return res.status(404).json({
        error: 'Conversation not found'
      });
    }

    res.json({
      success: true,
      conversation: {
        roomId: conversation.roomId,
        isActive: conversation.isActive,
        createdAt: conversation.createdAt,
        endedAt: conversation.endedAt,
        messageCount: conversation.messages.length,
        toolCallCount: conversation.toolCalls.length,
        context: {
          availableTools: conversation.context.availableTools.length,
          gatheredData: Object.keys(conversation.context.gatheredData),
          currentStep: conversation.context.currentStep
        }
      }
    });

  } catch (error) {
    console.error('Error getting conversation:', error);
    res.status(500).json({
      error: 'Failed to get conversation',
      message: error.message
    });
  }
});

// POST /api/chat/end - End a conversation
router.post('/end', async (req, res) => {
  try {
    const { roomId } = req.body;
    
    if (!roomId) {
      return res.status(400).json({
        error: 'Room ID is required'
      });
    }

    conversationManager.endConversation(roomId);
    
    res.json({
      success: true,
      message: 'Conversation ended successfully'
    });

  } catch (error) {
    console.error('Error ending conversation:', error);
    res.status(500).json({
      error: 'Failed to end conversation',
      message: error.message
    });
  }
});

// GET /api/chat/tools - Get available tools
router.get('/tools', async (req, res) => {
  try {
    const tools = await conversationManager.getAvailableTools();
    
    res.json({
      success: true,
      tools: tools,
      total_tools: tools.length
    });

  } catch (error) {
    console.error('Error getting tools:', error);
    res.status(500).json({
      error: 'Failed to get tools',
      message: error.message
    });
  }
});

// GET /api/chat/thinking/:roomId - Get thinking process and tool calls
router.get('/thinking/:roomId', async (req, res) => {
  try {
    const { roomId } = req.params;
    
    const conversation = conversationManager.getConversation(roomId);
    
    if (!conversation) {
      return res.status(404).json({
        error: 'Conversation not found'
      });
    }

    // Format thinking process for display
    const thinkingProcess = {
      roomId: conversation.roomId,
      isActive: conversation.isActive,
      createdAt: conversation.createdAt,
      totalToolCalls: conversation.toolCalls.length,
      successfulToolCalls: conversation.toolCalls.filter(tc => tc.success).length,
      failedToolCalls: conversation.toolCalls.filter(tc => !tc.success).length,
      toolCalls: conversation.toolCalls.map(tc => ({
        tool: tc.tool,
        purpose: conversationManager.getToolPurpose(tc.tool),
        arguments: tc.arguments,
        success: tc.success,
        timestamp: tc.timestamp,
        result: tc.success ? conversationManager.formatToolResult(tc.result) : null,
        error: tc.success ? null : tc.error
      })),
      gatheredData: Object.keys(conversation.context.gatheredData).map(tool => ({
        tool,
        purpose: conversationManager.getToolPurpose(tool),
        hasData: !!conversation.context.gatheredData[tool],
        summary: conversationManager.createToolResultSummary(conversation.context.gatheredData[tool])
      }))
    };

    res.json({
      success: true,
      thinkingProcess
    });

  } catch (error) {
    console.error('Error getting thinking process:', error);
    res.status(500).json({
      error: 'Failed to get thinking process',
      message: error.message
    });
  }
});

// GET /api/chat/status - Get conversation manager status
router.get('/status', async (req, res) => {
  try {
    const activeConversations = conversationManager.getActiveConversations();
    
    res.json({
      success: true,
      status: {
        isInitialized: conversationManager.isInitialized,
        activeConversations: activeConversations.length,
        conversations: activeConversations.map(conv => ({
          roomId: conv.roomId,
          isActive: conv.isActive,
          createdAt: conv.createdAt,
          messageCount: conv.messages.length,
          toolCallCount: conv.toolCalls.length
        }))
      }
    });

  } catch (error) {
    console.error('Error getting status:', error);
    res.status(500).json({
      error: 'Failed to get status',
      message: error.message
    });
  }
});

// POST /api/chat/cleanup - Cleanup old conversations
router.post('/cleanup', async (req, res) => {
  try {
    const { maxAge } = req.body;
    
    conversationManager.cleanupOldConversations(maxAge);
    
    res.json({
      success: true,
      message: 'Cleanup completed successfully'
    });

  } catch (error) {
    console.error('Error during cleanup:', error);
    res.status(500).json({
      error: 'Failed to cleanup',
      message: error.message
    });
  }
});

module.exports = router;
