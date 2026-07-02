const db = require("../models");
const Cart = db.Cart;
const CartItem = db.CartItem;
const couponService = require("../services/couponService");

const applyCoupon = async (req, res) => {
  try {
    const { couponCode, code, courseIds } = req.body;
    const resolvedCouponCode = couponCode || code;
    if (!resolvedCouponCode) {
      return res.status(400).json({ success: false, message: "Mã giảm giá là bắt buộc" });
    }

    // 1. Xác định danh sách khóa học cần áp dụng (từ body gửi lên hoặc lấy toàn bộ trong giỏ hàng)
    let selectedCourseIds = courseIds;
    if (!selectedCourseIds || selectedCourseIds.length === 0) {
      const cart = await Cart.findOne({ userId: req.user.id });
      if (!cart) {
        return res.status(404).json({ success: false, message: "Không tìm thấy giỏ hàng" });
      }
      const cartItems = await CartItem.find({ cartId: cart._id }).lean();
      selectedCourseIds = cartItems.map(item => item.courseId);
    }

    if (!selectedCourseIds || selectedCourseIds.length === 0) {
      return res.status(400).json({ success: false, message: "Không có sản phẩm nào trong giỏ hàng để áp dụng mã giảm giá" });
    }

    // 2. Gọi couponService để xác thực và tính toán
    const calculation = await couponService.validateAndCalculateCoupon(resolvedCouponCode, selectedCourseIds);

    return res.status(200).json({
      success: true,
      data: {
        code: calculation.coupon.code,
        type: calculation.coupon.type,
        value: calculation.coupon.value,
        originalAmount: calculation.totalOriginalAmount,
        discountAmount: calculation.discountAmount,
        finalAmount: calculation.finalAmount
      }
    });

  } catch (error) {
    console.error("Error in applyCoupon:", error);
    return res.status(400).json({ success: false, message: error.message || "Lỗi hệ thống khi áp dụng mã giảm giá" });
  }
};

module.exports = {
  applyCoupon
};
