const db = require("../models");
const Cart = db.Cart;
const CartItem = db.CartItem;
const Course = db.Course;
const redisService = require("../services/redisService");
const mongoose = require("mongoose");
const { createAndSendNotification } = require("../services/notificationService");

const getCart = async (req, res) => {
  try {
    const userId = req.user.id;

    // 1. Kiểm tra Redis trước
    const cachedCart = await redisService.getCart(userId);

    if (cachedCart) {
      // Redis có dữ liệu -> Trích xuất chi tiết từ MongoDB rồi trả về
      const courseIds = cachedCart.items.map((i) => i.courseId);
      const courses = await Course.find({ _id: { $in: courseIds } }).lean();

      const courseMap = new Map(courses.map((c) => [
        c._id.toString(),
        { ...c, id: c._id.toString() }
      ]));

      const items = cachedCart.items.map((item) => {
        const courseIdStr = item.courseId ? item.courseId.toString() : "";
        const course = courseMap.get(courseIdStr);
        if (course) {
          const originalPrice = course.originalPrice || 0;
          const discountPercent = course.discountPercent || 0;
          course.price = Math.round(originalPrice * (1 - discountPercent / 100));
        }
        return {
          _id: item.cartItemId,
          id: item.cartItemId,
          cartId: cachedCart.cartId,
          courseId: item.courseId,
          createdAt: item.addedAt,
          updatedAt: item.addedAt,
          Course: course || null
        };
      });

      return res.status(200).json({
        success: true,
        data: {
          _id: cachedCart.cartId,
          id: cachedCart.cartId,
          userId,
          CartItems: items,
        },
      });
    }

    // 2. Redis không có -> Đọc MongoDB
    let cart = await Cart.findOne({ userId }).lean();

    if (!cart) {
      const newCart = await Cart.create({ userId });
      cart = newCart.toObject ? newCart.toObject() : newCart;
      cart.id = cart._id.toString();
      cart.CartItems = [];
      // Không cache giỏ hàng rỗng
    } else {
      cart.id = cart._id.toString();
      const items = await CartItem.find({ cartId: cart._id }).lean();

      if (items.length > 0) {
        // Có dữ liệu -> Ghi lại vào Redis với TTL
        await redisService.setCart(userId, cart._id, items);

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
      } else {
        cart.CartItems = [];
      }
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

    if (!mongoose.Types.ObjectId.isValid(courseId)) {
      return res.status(400).json({ success: false, message: "ID khóa học không hợp lệ" });
    }

    // Kiểm tra xem người dùng đã sở hữu khóa học này chưa
    const isEnrolled = await db.Enrollment.exists({ userId, courseId });
    if (isEnrolled) {
      return res.status(400).json({ success: false, message: "Bạn đã sở hữu khóa học này rồi" });
    }

    let cart = await Cart.findOne({ userId });
    if (!cart) {
      cart = await Cart.create({ userId });
    }

    // 1. Kiểm tra cache hiện tại
    const cachedCart = await redisService.getCart(userId);
    let backupItems = null;

    if (cachedCart) {
      backupItems = [...cachedCart.items];
      const isDuplicate = cachedCart.items.some((item) => item.courseId === courseId);
      if (isDuplicate) {
        return res.status(400).json({ success: false, message: "Khóa học đã tồn tại trong giỏ hàng" });
      }
    } else {
      const items = await CartItem.find({ cartId: cart._id }).lean();
      backupItems = items;
      const isDuplicate = items.some((item) => item.courseId.toString() === courseId);
      if (isDuplicate) {
        return res.status(400).json({ success: false, message: "Khóa học đã tồn tại trong giỏ hàng" });
      }
    }

    const newCartItemId = new mongoose.Types.ObjectId();
    const newAddedAt = new Date().toISOString();

    let updatedItems = [];
    if (cachedCart) {
      updatedItems = [
        ...cachedCart.items,
        { courseId, addedAt: newAddedAt, cartItemId: newCartItemId.toString() }
      ];
    } else {
      updatedItems = [
        ...backupItems.map((item) => ({
          courseId: item.courseId.toString(),
          addedAt: item.createdAt || item.addedAt || new Date().toISOString(),
          cartItemId: item._id.toString(),
        })),
        { courseId, addedAt: newAddedAt, cartItemId: newCartItemId.toString() }
      ];
    }

    // 2. Cập nhật Redis trước (Write-Through)
    await redisService.setCart(userId, cart._id, updatedItems);

    // 3. Cập nhật MongoDB ngay sau đó
    try {
      await CartItem.create({
        _id: newCartItemId,
        cartId: cart._id,
        courseId: courseId,
        createdAt: newAddedAt,
        updatedAt: newAddedAt,
      });

      return res.status(201).json({ success: true, message: "Đã thêm vào giỏ hàng thành công" });
    } catch (dbError) {
      // Rollback Redis cache nếu cập nhật MongoDB thất bại
      console.error("Database error in addToCart, rolling back Redis:", dbError);
      if (cachedCart) {
        await redisService.setCart(userId, cart._id, backupItems);
      } else {
        await redisService.deleteCart(userId);
      }
      throw dbError;
    }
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

    // 1. Kiểm tra cache hiện tại
    const cachedCart = await redisService.getCart(userId);
    let backupItems = null;

    if (cachedCart) {
      backupItems = [...cachedCart.items];
    } else {
      const items = await CartItem.find({ cartId: cart._id }).lean();
      backupItems = items;
    }

    let updatedItems = [];
    if (cachedCart) {
      updatedItems = cachedCart.items.filter((item) => item.courseId !== courseId);
    } else {
      updatedItems = backupItems
        .filter((item) => item.courseId.toString() !== courseId)
        .map((item) => ({
          courseId: item.courseId.toString(),
          addedAt: item.createdAt || item.addedAt || new Date().toISOString(),
          cartItemId: item._id.toString(),
        }));
    }

    // 2. Cập nhật Redis (Write-Through)
    await redisService.setCart(userId, cart._id, updatedItems);

    // 3. Đồng bộ MongoDB
    try {
      const result = await CartItem.deleteOne({
        cartId: cart._id,
        courseId: courseId,
      });

      if (result.deletedCount > 0) {
        return res.status(200).json({ success: true, message: "Removed from cart" });
      }

      // Rollback Redis nếu không xóa được phần tử trong DB (không tồn tại trong DB)
      if (cachedCart) {
        await redisService.setCart(userId, cart._id, backupItems);
      } else {
        await redisService.deleteCart(userId);
      }
      return res.status(404).json({ success: false, message: "Item not found in cart" });
    } catch (dbError) {
      // Rollback Redis
      console.error("Database error in removeFromCart, rolling back Redis:", dbError);
      if (cachedCart) {
        await redisService.setCart(userId, cart._id, backupItems);
      } else {
        await redisService.deleteCart(userId);
      }
      throw dbError;
    }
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

    // 1. Cập nhật Redis (Write-Through)
    await redisService.deleteCart(userId);

    // 2. Đồng bộ MongoDB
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
        // Increment sales count in database
        await db.Course.findByIdAndUpdate(courseId, { $inc: { sales: 1 } });
      }
    }

    // Xóa các khóa học đã chọn khỏi giỏ hàng trong MongoDB
    await CartItem.deleteMany({
      cartId: cart._id,
      courseId: { $in: courseIds }
    });

    // Xóa key Redis sau khi thanh toán thành công và xóa cache trang chủ
    await redisService.deleteCart(userId);
    await redisService.deleteHomepageCache();

    // Tạo thông báo đặt hàng thành công ghi rõ tên khóa học và gửi qua Socket.io realtime
    await createAndSendNotification({
      userId: userId,
      title: "Đặt hàng thành công",
      message: `Bạn đã thanh toán và đăng ký thành công các khóa học: ${courseNames}. Chúc bạn học tốt!`,
      type: "order"
    });

    if (global.io) {
      global.io.to("admin_room").emit("admin_notification_update");
    }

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
