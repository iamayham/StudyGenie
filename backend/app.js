const express = require("express");
const fs = require("fs");
const path = require("path");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const mongoose = require("mongoose");

const authRoutes = require("./routes/authRoutes");
const aiRoutes = require("./routes/aiRoutes");
const { chat: aiChat } = require("./controllers/aiController");
const authMiddleware = require("./middleware/authMiddleware");
const { aiPerMinuteLimiter, aiDailyLimiter } = require("./middleware/rateLimiters");
const { isConfigured: isAIConfigured } = require("./services/aiService");
const errorHandler = require("./middleware/errorHandler");

const isProduction = process.env.NODE_ENV === "production";
const DEFAULT_ORIGINS = ["https://studygenie.ayhamdev.com"];
const allowedOrigins = new Set(
  [
    ...DEFAULT_ORIGINS,
    process.env.CLIENT_URL,
    ...(process.env.CORS_ORIGINS || "").split(","),
  ]
    .map((origin) => origin?.trim().replace(/\/+$/, ""))
    .filter(Boolean)
);

const corsOptions = {
  origin(origin, callback) {
    // Requests without an Origin header (server-to-server, health checks) are allowed.
    if (!origin) return callback(null, true);
    if (allowedOrigins.has(origin)) return callback(null, true);
    if (!isProduction && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  methods: ["GET", "POST", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
  maxAge: 600,
};

const app = express();
app.set("trust proxy", 1);

app.use(cors(corsOptions));
app.use(helmet());
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 200,
    standardHeaders: true,
    legacyHeaders: false,
  })
);
app.use(express.json({ limit: "200kb" }));

// ================= API ROUTES =================
app.get("/api/health", (req, res) => {
  const dbConnected = mongoose.connection.readyState === 1;
  res.status(dbConnected ? 200 : 503).json({
    message: "StudyGenie API is running",
    database: dbConnected ? "connected" : "disconnected",
    ai: isAIConfigured() ? "configured" : "not_configured",
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/ai", aiRoutes);
// Older chat path used by the web app; same auth, limits and handler as /api/ai/chat.
app.post("/api/chat", authMiddleware, aiPerMinuteLimiter, aiDailyLimiter, aiChat);

app.use("/api", (req, res) => {
  res.status(404).json({ message: "Endpoint not found", code: "NOT_FOUND" });
});

// ================= FRONTEND =================
const frontendDistPath = path.join(__dirname, "../frontend/dist");
const frontendIndexPath = path.join(frontendDistPath, "index.html");
const hasFrontendBuild = fs.existsSync(frontendIndexPath);

if (hasFrontendBuild) {
  // Serve static files from frontend build
  app.use(express.static(frontendDistPath));

  // Fallback for React/Vite (SPA)
  app.get("*", (req, res) => {
    res.sendFile(frontendIndexPath);
  });
} else {
  // Keep API-only deploys healthy when frontend build isn't bundled.
  app.get("/", (req, res) => {
    res.status(200).json({ message: "StudyGenie API is running" });
  });
}

app.use(errorHandler);

module.exports = app;
