const db = require("../models");
const Order = db.Order;
const Course = db.Course;
const Enrollment = db.Enrollment;
const Cart = db.Cart;
const CartItem = db.CartItem;
const Notification = db.Notification;
const paymentContext = require("../services/payment/PaymentContext");

/**
 * Helper to process successful payment enrollment and cart clearing
 */
async function processSuccessfulOrder(order, paymentInfo = {}) {
  // 1. Update Order status
  order.status = "completed";
  order.paymentInfo = paymentInfo;
  order.updatedAt = Date.now();
  await order.save();

  // If the order has a coupon, increment its usedCount
  if (order.coupon) {
    const Coupon = db.Coupon;
    await Coupon.findByIdAndUpdate(order.coupon, { $inc: { usedCount: 1 } });
  }

  // 2. Fetch Course details for notification message
  const courses = await Course.find({ _id: { $in: order.courseIds } }, "title").lean();
  const courseNames = courses.map((c) => c.title).join(", ");

  // 3. Create Course Enrollments
  for (const courseId of order.courseIds) {
    const existing = await Enrollment.findOne({ userId: order.userId, courseId });
    if (!existing) {
      await Enrollment.create({
        userId: order.userId,
        courseId,
        progress: 0,
        completedLessons: 0
      });
    }
  }

  // 4. Clear purchased courses from Cart
  const cart = await Cart.findOne({ userId: order.userId });
  if (cart) {
    await CartItem.deleteMany({
      cartId: cart._id,
      courseId: { $in: order.courseIds }
    });
    // Xóa cache Redis của người dùng sau khi thanh toán thành công
    const redisService = require("../services/redisService");
    await redisService.deleteCart(order.userId.toString());
  }

  // 5. Send order success notification
  await Notification.create({
    userId: order.userId,
    title: "Thanh toán thành công",
    message: `Bạn đã thanh toán ${order.amount.toLocaleString("vi-VN")}đ qua ${order.paymentMethod.toUpperCase()} và đăng ký thành công các khóa học: ${courseNames}. Chúc bạn học tốt!`,
    type: "order",
    isRead: false
  });
}

/**
 * Helper to process failed payment
 */
async function processFailedOrder(order, paymentInfo = {}) {
  order.status = "failed";
  order.paymentInfo = paymentInfo;
  order.updatedAt = Date.now();
  await order.save();

  // Send failure notification
  await Notification.create({
    userId: order.userId,
    title: "Thanh toán thất bại",
    message: `Giao dịch thanh toán ${order.amount.toLocaleString("vi-VN")}đ qua ${order.paymentMethod.toUpperCase()} thất bại. Quý khách vui lòng thử lại!`,
    type: "order",
    isRead: false
  });
}

/**
 * Generate payment URL based on method
 */
const createPaymentUrl = async (req, res) => {
  try {
    const userId = req.user.id;
    const { courseIds, paymentMethod, couponCode } = req.body;

    if (!courseIds || courseIds.length === 0) {
      return res.status(400).json({ success: false, message: "No courses selected for checkout" });
    }

    if (!paymentMethod) {
      return res.status(400).json({ success: false, message: "Payment method is required" });
    }

    // Calculate total price from courses database
    const courses = await Course.find({ _id: { $in: courseIds } }).lean();
    if (courses.length === 0) {
      return res.status(404).json({ success: false, message: "Selected courses not found" });
    }

    let totalAmount = courses.reduce((sum, course) => {
      const originalPrice = course.originalPrice || 0;
      const discountPercent = course.discountPercent || 0;
      const price = Math.round(originalPrice * (1 - discountPercent / 100));
      return sum + price;
    }, 0);

    let couponId = null;
    if (couponCode) {
      const couponService = require("../services/couponService");
      const calculation = await couponService.validateAndCalculateCoupon(couponCode, courseIds);
      totalAmount = calculation.finalAmount;
      couponId = calculation.coupon._id;
    }

    // Generate unique transaction reference
    const txnRef = `TXN_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;

    // Create Order record in DB
    const order = await Order.create({
      userId,
      courseIds,
      amount: totalAmount,
      paymentMethod,
      status: "pending",
      txnRef,
      coupon: couponId
    });

    // Obtain strategy from Context registry
    const strategy = paymentContext.getStrategy(paymentMethod);
    const paymentUrl = await strategy.createPaymentUrl(order, req);

    return res.status(200).json({
      success: true,
      message: "Payment URL generated successfully",
      data: {
        paymentUrl,
        txnRef,
        amount: totalAmount
      }
    });
  } catch (error) {
    console.error("Error in createPaymentUrl:", error);
    return res.status(500).json({ success: false, message: error.message || "Internal server error" });
  }
};

/**
 * Handle VNPay IPN Callback (Asynchronous Server-to-Server)
 */
const handleVNPayIpn = async (req, res) => {
  try {
    console.log("VNPay IPN Callback Query:", req.query);
    const strategy = paymentContext.getStrategy("vnpay");

    // Verify parameters signature
    const callbackResult = await strategy.verifyCallback(req.query);

    if (!callbackResult.isValid) {
      return res.status(200).json({ RspCode: "97", Message: "Invalid signature" });
    }

    // Find matching order in database
    const order = await Order.findOne({ txnRef: callbackResult.txnRef });
    if (!order) {
      return res.status(200).json({ RspCode: "01", Message: "Order not found" });
    }

    // Check if amount matches (convert to integer comparison if needed)
    if (order.amount !== callbackResult.amount) {
      return res.status(200).json({ RspCode: "04", Message: "Amount mismatch" });
    }

    // Check if order has already been processed
    if (order.status !== "pending") {
      return res.status(200).json({ RspCode: "02", Message: "Order already processed" });
    }

    // Process payment status
    if (callbackResult.isSuccess) {
      await processSuccessfulOrder(order, callbackResult.rawData);
    } else {
      await processFailedOrder(order, callbackResult.rawData);
    }

    return res.status(200).json({ RspCode: "00", Message: "Confirm success" });
  } catch (error) {
    console.error("Error in handleVNPayIpn:", error);
    return res.status(200).json({ RspCode: "99", Message: "Internal server error" });
  }
};

/**
 * Handle VNPay Return Callback (Sync client redirect verification)
 */
const handleVNPayReturn = async (req, res) => {
  try {
    console.log("VNPay Return Callback Query:", req.query);
    const strategy = paymentContext.getStrategy("vnpay");

    const callbackResult = await strategy.verifyCallback(req.query);
    if (!callbackResult.isValid) {
      return res.status(400).json({ success: false, message: "Chữ ký giao dịch không hợp lệ" });
    }

    const order = await Order.findOne({ txnRef: callbackResult.txnRef });
    if (!order) {
      return res.status(404).json({ success: false, message: "Không tìm thấy đơn hàng" });
    }

    // If IPN hasn't finished processing, update it here to guarantee user gets access immediately
    if (order.status === "pending") {
      if (callbackResult.isSuccess) {
        await processSuccessfulOrder(order, callbackResult.rawData);
      } else {
        await processFailedOrder(order, callbackResult.rawData);
      }
    }

    // Re-fetch order status to return the updated object
    const updatedOrder = await Order.findOne({ txnRef: callbackResult.txnRef }).lean();

    return res.status(200).json({
      success: callbackResult.isSuccess,
      message: callbackResult.isSuccess ? "Thanh toán thành công" : "Thanh toán thất bại",
      data: updatedOrder
    });
  } catch (error) {
    console.error("Error in handleVNPayReturn:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/**
 * Handle Mock Payments (MoMo/ZaloPay redirect verification)
 */
const verifyMockPayment = async (req, res) => {
  try {
    const { txnRef, method, isSuccess } = req.query;

    if (!txnRef || !method) {
      return res.status(400).json({ success: false, message: "Thiếu thông tin giao dịch" });
    }

    const order = await Order.findOne({ txnRef });
    if (!order) {
      return res.status(404).json({ success: false, message: "Không tìm thấy đơn hàng" });
    }

    if (order.status === "pending") {
      if (isSuccess === "true" || isSuccess === "1") {
        await processSuccessfulOrder(order, { method, status: "mocked_success" });
      } else {
        await processFailedOrder(order, { method, status: "mocked_fail" });
      }
    }

    const updatedOrder = await Order.findOne({ txnRef }).lean();

    return res.status(200).json({
      success: updatedOrder.status === "completed",
      message: updatedOrder.status === "completed" ? "Thanh toán thành công (Mock)" : "Thanh toán thất bại (Mock)",
      data: updatedOrder
    });
  } catch (error) {
    console.error("Error in verifyMockPayment:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

/**
 * Get orders of the current user related to their courses
 */
const getUserOrders = async (req, res) => {
  try {
    const userId = req.user.id;

    // Get all orders for this user
    const orders = await Order.find({ userId }).lean().sort({ createdAt: -1 });

    return res.json({ success: true, data: orders });
  } catch (err) {
    console.error("getUserOrders error:", err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

/**
 * Get VietQR banking configuration from environment variables
 */
const getVietQRConfig = async (req, res) => {
  try {
    return res.status(200).json({
      success: true,
      data: {
        bankId: process.env.VIETQR_BANK_ID || "MB",
        bankName: process.env.VIETQR_BANK_NAME || "MBBank (Ngân hàng Quân đội)",
        accountNo: process.env.VIETQR_ACCOUNT_NO || "123456789999",
        accountName: process.env.VIETQR_ACCOUNT_NAME || "CONG TY CONG NGHE UTE TECH",
        template: process.env.VIETQR_TEMPLATE || "compact2"
      }
    });
  } catch (error) {
    console.error("Error in getVietQRConfig:", error);
    return res.status(500).json({ success: false, message: error.message || "Internal server error" });
  }
};

module.exports = {
  createPaymentUrl,
  handleVNPayIpn,
  handleVNPayReturn,
  verifyMockPayment,
  getUserOrders,
  getVietQRConfig
};
