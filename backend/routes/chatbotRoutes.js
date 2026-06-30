const express = require("express");
const router = express.Router();
const chatbotController = require("../controllers/chatbotController");

// Route pour le chatbot (pas besoin d'auth pour l'instant pour que tout le monde puisse l'utiliser)
router.post("/message", chatbotController.chat);

module.exports = router;
