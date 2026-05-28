const db = require("../models");
const Cart = db.Cart;
const CartItem = db.CartItem;
const Course = db.Course;

const getCart = async (req, res) => {
  try {
    const userId = req.user.id; 
    let cart = await Cart.findOne({
      where: { userId },
      include: [
        {
          model: CartItem,
          include: [Course],
        },
      ],
    });

    if (!cart) {
      cart = await Cart.create({ userId });
      cart.CartItems = []; 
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
      return res.status(400).json({ success: false, message: "Course ID is required" });
    }

    let cart = await Cart.findOne({ where: { userId } });
    if (!cart) {
      cart = await Cart.create({ userId });
    }

    const existingItem = await CartItem.findOne({
      where: { cartId: cart.id, courseId },
    });

    if (existingItem) {
      return res.status(400).json({ success: false, message: "Course already in cart" });
    }

    await CartItem.create({
      cartId: cart.id,
      courseId,
    });

    return res.status(201).json({ success: true, message: "Added to cart" });
  } catch (error) {
    console.error("Error in addToCart:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

const removeFromCart = async (req, res) => {
  try {
    const userId = req.user.id;
    const { courseId } = req.params;

    const cart = await Cart.findOne({ where: { userId } });
    if (!cart) {
      return res.status(404).json({ success: false, message: "Cart not found" });
    }

    const deleted = await CartItem.destroy({
      where: { cartId: cart.id, courseId },
    });

    if (deleted) {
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
    const cart = await Cart.findOne({ where: { userId } });
    if (!cart) {
      return res.status(404).json({ success: false, message: "Cart not found" });
    }

    await CartItem.destroy({ where: { cartId: cart.id } });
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

    const cart = await Cart.findOne({ where: { userId } });
    if (!cart) {
      return res.status(404).json({ success: false, message: "Cart not found" });
    }

    // Lấy thông tin các khóa học để lấy tên
    const courses = await db.Course.findAll({
      where: {
        id: courseIds
      },
      attributes: ['title']
    });

    const courseNames = courses.map(c => c.title).join(', ');

        // Tạo bản ghi enrollment cho mỗi khóa học đã mua
        const Enrollment = db.Enrollment;
        // Kiểm tra và tạo enrollment nếu chưa tồn tại
        for (const courseId of courseIds) {
          const existing = await Enrollment.findOne({ where: { userId, courseId } });
          if (!existing) {
            await Enrollment.create({ userId, courseId, progress: 0, completedLessons: 0 });
          }
        }

    // Xóa các khóa học đã chọn khỏi giỏ hàng
    await CartItem.destroy({
      where: {
        cartId: cart.id,
        courseId: courseIds
      }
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
