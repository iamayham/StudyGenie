const express = require("express");
const {
  register,
  login,
  forgotPassword,
  resetPasswordWithOtp,
} = require("../controllers/authController");
const { authLimiter, passwordResetLimiter } = require("../middleware/rateLimiters");

const router = express.Router();

router.post("/register", authLimiter, register);
router.post("/login", authLimiter, login);
router.post("/forgot-password", passwordResetLimiter, forgotPassword);
router.post("/reset-password-otp", passwordResetLimiter, resetPasswordWithOtp);

module.exports = router;
