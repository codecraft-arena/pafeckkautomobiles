const express = require("express");
const router = express.Router();
const paymentController = require("../controllers/paymentController");
const { verifyUser } = require("../middleware/auth");

// Routes de paiement nécessitant une authentification utilisateur
router.post("/checkout-widget", verifyUser, paymentController.checkoutWidget);
router.post("/checkout-direct", verifyUser, paymentController.checkoutDirect);
router.get("/status/:paymentId", verifyUser, paymentController.checkStatus);

// Route Webhook publique (appelée par Monetbil)
router.post("/notification", paymentController.handleNotification);

// Route publique de Sandbox pour les tests en local
router.get("/sandbox", paymentController.renderSandbox);

module.exports = router;
