import rateLimit, { ipKeyGenerator } from 'express-rate-limit';

/**
 * Per-user rate limiter for SeedLink AI endpoints.
 * Reads AI_RATE_LIMIT from environment variables (defaults to 20 requests per 15 minutes).
 */
export const aiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: () => {
    const parsed = Number(process.env.AI_RATE_LIMIT);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 20;
  },
  keyGenerator: (req) => {
    if (req.user?._id) {
      return `ai-user-${req.user._id.toString()}`;
    }
    return ipKeyGenerator(req.ip || '127.0.0.1');
  },
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    code: 'AI_RATE_LIMITED',
    message:
      'Too many AI assistant requests. Please wait a few minutes before asking again.',
  },
});
