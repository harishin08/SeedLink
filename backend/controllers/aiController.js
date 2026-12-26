import crypto from 'crypto';
import AIConversation from '../models/AIConversation.js';
import {
  AIServiceError,
  generateSeedLinkAIReply,
  getMaxHistoryMessages,
} from '../services/aiService.js';
import { sanitizeString } from '../utils/validationUtils.js';

const ALLOWED_LANGUAGES = ['auto', 'te', 'en', 'roman-te'];

const detectLanguageHint = (text, requestedLang) => {
  if (requestedLang && ALLOWED_LANGUAGES.includes(requestedLang) && requestedLang !== 'auto') {
    return requestedLang;
  }
  if (/[\u0C00-\u0C7F]/.test(text)) {
    return 'te';
  }
  // Light heuristic for common Roman Telugu farmer phrases
  if (
    /\b(naku|naaku|ekkada|kavala|kavali|vithanalu|vitthanalu|eruvulu|dhara|dharalu|undi|unnayi|cheppandi|pettandi|sanchilo|billa|billu)\b/i.test(
      text
    )
  ) {
    return 'roman-te';
  }
  return 'auto';
};

/**
 * @desc    Send a farmer message to SeedLink AI and persist conversation history
 * @route   POST /api/ai/chat
 * @access  Private (Farmer)
 */
export const chatWithAI = async (req, res, next) => {
  try {
    const rawMessage = req.body?.message;
    const message = sanitizeString(typeof rawMessage === 'string' ? rawMessage : '');

    if (!message) {
      return res.status(400).json({
        success: false,
        message: 'Please enter or speak a question for SeedLink AI.',
      });
    }

    if (message.length > 1000) {
      return res.status(400).json({
        success: false,
        message: 'Question is too long. Please keep your message under 1000 characters.',
      });
    }

    const requestedLanguage = ALLOWED_LANGUAGES.includes(req.body?.language)
      ? req.body.language
      : 'auto';
    const effectiveLanguage = detectLanguageHint(message, requestedLanguage);

    let conversationId = sanitizeString(req.body?.conversationId || '');
    let conversation = null;

    if (conversationId) {
      if (conversationId.length > 100) {
        return res.status(400).json({
          success: false,
          message: 'Invalid conversation ID length.',
        });
      }
      conversation = await AIConversation.findOne({
        userId: req.user._id,
        conversationId,
      });
    }

    const aiResult = await generateSeedLinkAIReply({
      user: req.user,
      message,
      preferredLanguage: effectiveLanguage,
      historyMessages: conversation?.messages || [],
    });

    if (!conversation) {
      if (!conversationId) {
        conversationId = `ai-${crypto.randomBytes(6).toString('hex')}`;
      }
      conversation = new AIConversation({
        userId: req.user._id,
        conversationId,
        language: requestedLanguage,
        messages: [],
      });
    }

    const userMsg = {
      role: 'user',
      content: message,
      language: effectiveLanguage,
      createdAt: new Date(),
    };

    const assistantMsg = {
      role: 'assistant',
      content: aiResult.reply,
      language: effectiveLanguage,
      recommendedProducts: aiResult.recommendedProducts || [],
      relatedOrders: aiResult.relatedOrders || [],
      createdAt: new Date(),
    };

    const maxStored = Math.max(getMaxHistoryMessages() * 2, 40);
    conversation.language = requestedLanguage;
    conversation.messages.push(userMsg, assistantMsg);
    if (conversation.messages.length > maxStored) {
      conversation.messages = conversation.messages.slice(-maxStored);
    }
    await conversation.save();

    return res.status(200).json({
      success: true,
      conversationId: conversation.conversationId,
      language: effectiveLanguage,
      model: aiResult.modelUsed,
      message: assistantMsg,
    });
  } catch (error) {
    if (error instanceof AIServiceError) {
      return res.status(error.status).json({
        success: false,
        code: error.code,
        message: error.message,
      });
    }
    return next(error);
  }
};

/**
 * @desc    Retrieve the authenticated farmer's SeedLink AI conversation history
 * @route   GET /api/ai/history
 * @access  Private (Farmer)
 */
export const getAIHistory = async (req, res, next) => {
  try {
    const requestedId = sanitizeString(req.query?.conversationId || '');
    const filter = { userId: req.user._id };
    if (requestedId) {
      filter.conversationId = requestedId;
    }

    const conversation = await AIConversation.findOne(filter)
      .sort({ updatedAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      conversationId: conversation?.conversationId || '',
      language: conversation?.language || 'auto',
      messages: conversation?.messages || [],
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * @desc    Clear the authenticated farmer's SeedLink AI conversation history
 * @route   DELETE /api/ai/history
 * @access  Private (Farmer)
 */
export const clearAIHistory = async (req, res, next) => {
  try {
    const requestedId = sanitizeString(
      req.query?.conversationId || req.body?.conversationId || ''
    );
    const filter = { userId: req.user._id };
    if (requestedId) {
      filter.conversationId = requestedId;
    }

    await AIConversation.deleteMany(filter);

    return res.status(200).json({
      success: true,
      message: 'మీ AI చాట్ చరిత్ర క్లియర్ చేయబడింది • Chat history cleared.',
    });
  } catch (error) {
    return next(error);
  }
};
