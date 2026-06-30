const express = require("express");
const router = express.Router();
const contactController = require("../controllers/contactController");
const { verifyAdmin } = require("../middleware/auth");

// Route publique pour envoyer un message
router.post("/submit", contactController.submitMessage);

// Routes protégées pour les admins
router.get("/messages", verifyAdmin, contactController.getAllMessages);
router.put("/messages/:id/handle", verifyAdmin, contactController.markAsHandled);

module.exports = router;
