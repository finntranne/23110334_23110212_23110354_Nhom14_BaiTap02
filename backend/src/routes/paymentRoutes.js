const express = require("express");
const router = express.Router();
const paymentController = require("../controllers/paymentController");
const { authenticate } = require("../middlewares/authMiddleware");

// Route to generate payment redirection URL (Requires login)
router.post("/create-url", authenticate, paymentController.createPaymentUrl);

// VNPay asynchronous IPN callback (Public - called by VNPay server)
router.get("/vnpay-ipn", paymentController.handleVNPayIpn);

// VNPay synchronous redirect verification (Public - called by Frontend page loading)
router.get("/vnpay-return", paymentController.handleVNPayReturn);

// Mock payment verification (Public - called by Frontend for MoMo/ZaloPay simulation)
router.get("/verify-mock", paymentController.verifyMockPayment);

module.exports = router;
