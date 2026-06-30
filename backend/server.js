require("dotenv").config();
const express = require("express");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 5000;
const allowedOrigins = (process.env.ALLOWED_ORIGINS || [
  "https://pafeckkautomobiles.fouane.gsi2026.com",
  "http://pafeckkautomobiles.fouane.gsi2026.com",
  "http://localhost:5173",
].join(","))
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const passport = require("passport");

// Middleware
app.use(cors({
  origin: allowedOrigins,
  credentials: true
}));
app.use(express.json());
app.use(passport.initialize());

const path = require("path");
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Import Routes
const productRoutes = require("./routes/productRoutes");
const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const adminRoutes = require("./routes/adminRoutes");
const chatbotRoutes = require("./routes/chatbotRoutes");
const contactRoutes = require("./routes/contactRoutes");
const paymentRoutes = require("./routes/paymentRoutes");

// Use Routes
app.use("/api/products", productRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/user", userRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/chatbot", chatbotRoutes);
app.use("/api/contact", contactRoutes);
app.use("/api/payment", paymentRoutes);


// Test Route
app.get("/api", (req, res) => {
  res.json({ message: "Bienvenue sur l'API TCTL", status: "En ligne" });
});

// Server Start
process.on('unhandledRejection', (reason, promise) => {
  console.error('⚠️ Unhandled Rejection:', reason);
});
process.on('uncaughtException', err => {
  console.error('⚠️ Uncaught Exception:', err);
  // Attempt graceful shutdown
  process.exit(1);
});

app.listen(PORT, () => {
  console.log(`🚀 Server listening on port ${PORT}`);
});
