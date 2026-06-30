const express = require("express");
const router = express.Router();
const userController = require("../controllers/userController");
const { verifyUser } = require("../middleware/auth");

// Routes protégées pour les utilisateurs
router.get("/orders", verifyUser, userController.getMyOrders);
router.get("/orders/:orderId", verifyUser, userController.getOrderById);
router.post("/orders", verifyUser, userController.createOrder);
router.get("/profile", verifyUser, userController.getProfile);
router.put("/profile", verifyUser, userController.updateProfile);
router.get("/stats", verifyUser, userController.getUserStats);

module.exports = router;
