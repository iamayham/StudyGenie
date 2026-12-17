const path = require("path");
const dotenv = require("dotenv");

dotenv.config({ path: path.join(__dirname, ".env") });

if (!process.env.JWT_SECRET?.trim()) {
  console.error("JWT_SECRET is not set. Refusing to start without it.");
  process.exit(1);
}

const connectDB = require("./config/db");
const { isConfigured: isAIConfigured, aiConfig } = require("./services/aiService");
const app = require("./app");

console.log(
  `[AI] Provider: Hostinger AI Router (${aiConfig.baseURL}), model: ${aiConfig.model}, key configured: ${
    isAIConfigured() ? "yes" : "NO - set HOSTINGER_API_KEY"
  }`
);

connectDB();

// ================= SERVER =================
const PORT = process.env.PORT || 8080;

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});
