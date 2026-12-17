const rateLimit = require("express-rate-limit");

const toInt = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

const limitResponse = (code, message) => (req, res) =>
  res.status(429).json({ message, code });

// Per signed-in user (runs after authMiddleware). Falls back to IP.
const userKey = (req) => (req.user?._id ? `user:${req.user._id}` : `ip:${req.ip}`);

const aiPerMinuteLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: toInt(process.env.AI_RATE_LIMIT_PER_MINUTE, 10),
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: userKey,
  handler: limitResponse(
    "AI_RATE_LIMIT",
    "You are sending messages too quickly. Please wait a minute and try again."
  ),
});

const aiDailyLimiter = rateLimit({
  windowMs: 24 * 60 * 60 * 1000,
  limit: toInt(process.env.AI_DAILY_LIMIT_PER_USER, 150),
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: userKey,
  handler: limitResponse(
    "AI_DAILY_LIMIT",
    "You have reached today's AI limit. Please come back tomorrow."
  ),
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: toInt(process.env.AUTH_RATE_LIMIT, 30),
  standardHeaders: true,
  legacyHeaders: false,
  handler: limitResponse(
    "AUTH_RATE_LIMIT",
    "Too many attempts. Please wait a few minutes and try again."
  ),
});

const passwordResetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: toInt(process.env.PASSWORD_RESET_RATE_LIMIT, 8),
  standardHeaders: true,
  legacyHeaders: false,
  handler: limitResponse(
    "AUTH_RATE_LIMIT",
    "Too many password reset attempts. Please wait a few minutes and try again."
  ),
});

module.exports = {
  aiPerMinuteLimiter,
  aiDailyLimiter,
  authLimiter,
  passwordResetLimiter,
};
