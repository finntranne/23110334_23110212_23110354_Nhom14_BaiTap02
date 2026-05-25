const express = require("express");
const router = express.Router();
const cartController = require("../controllers/cartController");
const { authenticate } = require("../middlewares/authMiddleware");

// All cart routes require authentication
router.use(authenticate);

router.get("/", cartController.getCart);
router.post("/", cartController.addToCart);
router.post("/checkout", cartController.checkout);
router.delete("/clear", cartController.clearCart);
router.delete("/:courseId", cartController.removeFromCart);

module.exports = router;
