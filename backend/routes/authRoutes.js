const express = require("express");
const router = express.Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const db = require("../config/db");
const passport = require("passport");
require("../config/passport");

// User Login
router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  try {
    const [rows] = await db.query("SELECT * FROM users WHERE email = ?", [
      email,
    ]);
    if (rows.length === 0)
      return res.status(401).json({ error: "Identifiants incorrects" });

    const user = rows[0];
    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch)
      return res.status(401).json({ error: "Identifiants incorrects" });

    const token = jwt.sign(
      { id: user.id, role: "user" },
      process.env.JWT_SECRET || "your-secret-key",
      { expiresIn: "1d" },
    );
    res.json({
      token,
      user: { id: user.id, name: user.name, email: user.email },
    });
  } catch (error) {
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// Admin Login
router.post("/admin/login", async (req, res) => {
  const { identifier, password } = req.body; // identifier can be username or email
  try {
    const [rows] = await db.query(
      "SELECT * FROM admins WHERE username = ? OR email = ?",
      [identifier, identifier]
    );
    if (rows.length === 0)
      return res.status(401).json({ error: "Identifiants incorrects" });

    const admin = rows[0];
    const isMatch = await bcrypt.compare(password, admin.password_hash);
    if (!isMatch)
      return res.status(401).json({ error: "Identifiants incorrects" });

    const token = jwt.sign(
      { id: admin.id, role: "admin" },
      process.env.JWT_SECRET || "your-secret-key",
      { expiresIn: "1d" },
    );

    // Update last login
    await db.query("UPDATE admins SET last_login = NOW() WHERE id = ?", [admin.id]);
    
    // Log the login activity
    const { logAdminAction } = require("../utils/adminLogger");
    await logAdminAction(
      admin.id, 
      "LOGIN", 
      admin.id.toString(), 
      "ADMIN", 
      `L'administrateur ${admin.username} s'est connecté.`,
      req.ip
    );

    res.json({
      token,
      admin: {
        id: admin.id,
        username: admin.username,
        first_name: admin.first_name,
        last_name: admin.last_name,
        email: admin.email,
        last_login: new Date()
      },
    });
  } catch (error) {
    console.error("Admin Login Error:", error);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// User Registration
router.post("/register", async (req, res) => {
  const { name, email, password } = req.body;
  try {
    const [existing] = await db.query("SELECT * FROM users WHERE email = ?", [
      email,
    ]);
    if (existing.length > 0)
      return res.status(400).json({ error: "Email déjà utilisé" });

    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(password, salt);

    const [result] = await db.query(
      "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)",
      [name, email, hash],
    );
    const token = jwt.sign(
      { id: result.insertId, role: "user" },
      process.env.JWT_SECRET || "your-secret-key",
      { expiresIn: "1d" },
    );

    res.json({ token, user: { id: result.insertId, name, email } });
  } catch (error) {
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// Admin Registration - DISABLED for security
// Only admins seeded from the credentials file are allowed
router.post("/admin/register", (req, res) => {
  return res.status(403).json({ error: "L'enregistrement d'administrateurs est désactivé." });
});

// Google Auth Routes
router.get("/google", passport.authenticate("google", { scope: ["profile", "email"] }));

router.get("/google/callback", 
  passport.authenticate("google", { session: false, failureRedirect: "/login" }),
  (req, res) => {
    // Successful authentication, create JWT
    const user = req.user;
    const token = jwt.sign(
      { id: user.id, role: "user" },
      process.env.JWT_SECRET || "your-secret-key",
      { expiresIn: "1d" }
    );
    
    // Redirect to frontend with token
    const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
    res.redirect(`${frontendUrl}/auth-success?token=${token}&user=${encodeURIComponent(JSON.stringify({ id: user.id, name: user.name, email: user.email, avatar: user.avatar_url }))}`);
  }
);

module.exports = router;
