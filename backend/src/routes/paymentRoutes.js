const express = require("express");
const router = express.Router();
const paymentController = require("../controllers/paymentController");
const { authenticate } = require("../middlewares/authMiddleware");

// Route to generate payment redirection URL (Requires login)
router.post("/create-url", authenticate, paymentController.createPaymentUrl);

// Route to get VietQR bank config (Requires login)
router.get("/vietqr-config", authenticate, paymentController.getVietQRConfig);

// VNPay asynchronous IPN callback (Public - called by VNPay server)
router.get("/vnpay-ipn", paymentController.handleVNPayIpn);

// VNPay synchronous redirect verification (Public - called by Frontend page loading)
router.get("/vnpay-return", paymentController.handleVNPayReturn);

// Mock payment verification (Public - called by Frontend for MoMo/ZaloPay simulation)
router.get("/verify-mock", paymentController.verifyMockPayment);

// Get all orders of current user - Requires login
router.get("/my-orders", authenticate, paymentController.getUserOrders);

// Cancel order immediately (within 30 minutes) - Requires login
router.put("/orders/:orderId/cancel-immediately", authenticate, paymentController.cancelOrderImmediately);

// Request order cancellation (send to admin) - Requires login
router.put("/orders/:orderId/request-cancel", authenticate, paymentController.requestCancelOrder);

module.exports = router;
