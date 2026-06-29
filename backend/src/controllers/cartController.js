const db = require("../models");
const Cart = db.Cart;
const CartItem = db.CartItem;
const Course = db.Course;

const getCart = async (req, res) => {
  try {
    const userId = req.user.id;
    let cart = await Cart.findOne({ userId }).lean();

    if (!cart) {
      const newCart = await Cart.create({ userId });
      cart = newCart.toObject ? newCart.toObject() : newCart;
      cart.id = cart._id.toString();
      cart.CartItems = [];
    } else {
      cart.id = cart._id.toString();
      const items = await CartItem.find({ cartId: cart._id }).lean();
      const courseIds = items.map((i) => i.courseId);
      const courses = await Course.find({ _id: { $in: courseIds } }).lean();

      const courseMap = new Map(courses.map((c) => [
        c._id.toString(),
        { ...c, id: c._id.toString() }
      ]));

      items.forEach((item) => {
        const courseIdStr = item.courseId ? item.courseId.toString() : "";
        const course = courseMap.get(courseIdStr);
        if (course) {
          const originalPrice = course.originalPrice || 0;
          const discountPercent = course.discountPercent || 0;
          course.price = Math.round(originalPrice * (1 - discountPercent / 100));
        }
        item.id = item._id.toString();
        item.Course = course || null;
      });

      cart.CartItems = items;
    }

    return res.status(200).json({
      success: true,
      data: cart,
    });
  } catch (error) {
    console.error("Error in getCart:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

const addToCart = async (req, res) => {
  try {
    const userId = req.user.id;
    const { courseId } = req.body;

    if (!courseId) {
      return res.status(400).json({ success: false, message: "Thiếu ID khóa học" });
    }

    const mongoose = require("mongoose");
    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({ success: false, message: "ID khóa học không hợp lệ" });
    }

    let cart = await Cart.findOne({ userId });
    if (!cart) {
      cart = await Cart.create({ userId });
    }

    const existingItem = await CartItem.findOne({
      cartId: cart._id,
      courseId: courseId,
    });

    if (existingItem) {
      return res.status(400).json({ success: false, message: "Khóa học đã tồn tại trong giỏ hàng" });
    }

    await CartItem.create({
      cartId: cart._id,
      courseId: courseId,
    });

    return res.status(201).json({ success: true, message: "Đã thêm vào giỏ hàng thành công" });
  } catch (error) {
    console.error("Error in addToCart:", error);
    return res.status(500).json({
      success: false,
      message: "Lỗi hệ thống khi thêm vào giỏ hàng",
    });
  }
};

const removeFromCart = async (req, res) => {
  try {
    const userId = req.user.id;
    const { courseId } = req.params;

    const cart = await Cart.findOne({ userId });
    if (!cart) {
      return res.status(404).json({ success: false, message: "Cart not found" });
    }

    const result = await CartItem.deleteOne({
      cartId: cart._id,
      courseId: courseId,
    });

    if (result.deletedCount > 0) {
      return res.status(200).json({ success: true, message: "Removed from cart" });
    }
    return res.status(404).json({ success: false, message: "Item not found in cart" });
  } catch (error) {
    console.error("Error in removeFromCart:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

const clearCart = async (req, res) => {
  try {
    const userId = req.user.id;
    const cart = await Cart.findOne({ userId });
    if (!cart) {
      return res.status(404).json({ success: false, message: "Cart not found" });
    }

    await CartItem.deleteMany({ cartId: cart._id });
    return res.status(200).json({ success: true, message: "Cart cleared" });
  } catch (error) {
    console.error("Error in clearCart:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

const checkout = async (req, res) => {
  try {
    const userId = req.user.id;
    const { courseIds } = req.body;

    if (!courseIds || courseIds.length === 0) {
      return res.status(400).json({ success: false, message: "No courses selected for checkout" });
    }

    const cart = await Cart.findOne({ userId });
    if (!cart) {
      return res.status(404).json({ success: false, message: "Cart not found" });
    }

    // Lấy thông tin các khóa học để lấy tên
    const courses = await Course.find({
      _id: { $in: courseIds }
    }, 'title').lean();

    const courseNames = courses.map((c) => c.title).join(', ');

    // Tạo bản ghi enrollment cho mỗi khóa học đã mua
    const Enrollment = db.Enrollment;
    // Kiểm tra và tạo enrollment nếu chưa tồn tại
    for (const courseId of courseIds) {
      const existing = await Enrollment.findOne({ userId, courseId });
      if (!existing) {
        await Enrollment.create({ userId, courseId, progress: 0, completedLessons: 0 });
      }
    }

    // Xóa các khóa học đã chọn khỏi giỏ hàng
    await CartItem.deleteMany({
      cartId: cart._id,
      courseId: { $in: courseIds }
    });

    // Tạo thông báo đặt hàng thành công ghi rõ tên khóa học
    await db.Notification.create({
      userId: userId,
      title: "Đặt hàng thành công",
      message: `Bạn đã thanh toán và đăng ký thành công các khóa học: ${courseNames}. Chúc bạn học tốt!`,
      type: "order",
      isRead: false
    });

    return res.status(200).json({ success: true, message: "Checkout successful" });
  } catch (error) {
    console.error("Error in checkout:", error);
    return res.status(500).json({ success: false, message: "Internal server error" });
  }
};

module.exports = {
  getCart,
  addToCart,
  removeFromCart,
  clearCart,
  checkout,
};
