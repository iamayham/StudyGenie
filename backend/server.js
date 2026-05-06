const express = require("express");
const fs = require("fs");
const path = require("path");
const cors = require("cors");
const dotenv = require("dotenv");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");

dotenv.config({ path: path.join(__dirname, ".env") });

const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const aiRoutes = require("./routes/aiRoutes");
const { chatWithContent } = require("./services/openaiService");
const errorHandler = require("./middleware/errorHandler");

const app = express();
connectDB();
app.set("trust proxy", 1);

app.use(cors());
app.use(helmet());
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 200,
    standardHeaders: true,
    legacyHeaders: false,
  })
);
app.use(express.json());

// ================= API ROUTES =================
app.get("/api/health", (req, res) => {
  res.status(200).json({ message: "StudyGenie API is running" });
});

app.use("/api/auth", authRoutes);
app.use("/api/ai", aiRoutes);
app.post("/api/chat", async (req, res, next) => {
  try {
    const { message } = req.body;
    if (!message?.trim()) {
      return res.status(400).json({ message: "Message is required" });
    }

    const answer = await chatWithContent("", message.trim());
    return res.status(200).json({ answer });
  } catch (error) {
    return next(error);
  }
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

// ================= SERVER =================
const PORT = process.env.PORT || 8080;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});
