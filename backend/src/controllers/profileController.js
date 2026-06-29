const ProfileService = require('../services/profileService');

class ProfileController {
  /**
   * Lấy thông tin profile
   * GET /api/profile
   */
  async getProfile(req, res, next) {
    try {
      const userId = req.user.id;
      const result = await ProfileService.getProfile(userId);
      return res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Cập nhật profile
   * PUT /api/profile
   */
  async updateProfile(req, res, next) {
    try {
      const userId = req.user.id;
      const profileData = req.body;

      // Xác thực dữ liệu
      const validatedData = ProfileService.validateProfileData(profileData);

      const result = await ProfileService.updateProfile(userId, validatedData);
      return res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Cập nhật thông tin cơ bản (full_name)
   * PATCH /api/profile/name
   */
  async updateName(req, res, next) {
    try {
      const userId = req.user.id;
      const { full_name } = req.body;

      if (!full_name || full_name.trim().length < 2) {
        return res.status(400).json({
          success: false,
          message: 'Tên phải có ít nhất 2 ký tự'
        });
      }

      const result = await ProfileService.updateProfile(userId, { full_name });
      return res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Cập nhật số điện thoại
   * PATCH /api/profile/phone
   */
  async updatePhone(req, res, next) {
    try {
      const userId = req.user.id;
      const { phone } = req.body;

      if (!phone || !/^[0-9]{10,11}$/.test(phone)) {
        return res.status(400).json({
          success: false,
          message: 'Số điện thoại không hợp lệ (10-11 chữ số)'
        });
      }

      const result = await ProfileService.updateProfile(userId, { phone });
      return res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Cập nhật địa chỉ
   * PATCH /api/profile/address
   */
  async updateAddress(req, res, next) {
    try {
      const userId = req.user.id;
      const { address } = req.body;

      if (!address || address.trim().length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Địa chỉ không được để trống'
        });
      }

      const result = await ProfileService.updateProfile(userId, { address });
      return res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Cập nhật URL ảnh đại diện đã có sẵn
   * PATCH /api/profile/image
   */
  async updateImage(req, res, next) {
    try {
      const userId = req.user.id;
      const { profile_image } = req.body;

      if (!profile_image) {
        return res.status(400).json({
          success: false,
          message: 'URL hình ảnh không được để trống'
        });
      }

      // Lấy thông tin user hiện tại để xóa ảnh cũ
      const { uploadToR2, deleteFromR2, extractFileNameFromUrl } = require('../services/uploadService');
      const db = require('../models');
      const user = await db.User.findById(userId);

      if (user && user.image && user.image.startsWith('/api/r2-file/')) {
        const oldFileName = extractFileNameFromUrl(user.image);
        if (oldFileName) {
          await deleteFromR2(oldFileName);
        }
      }

      const result = await ProfileService.updateProfile(userId, { profile_image });
      return res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Upload file ảnh đại diện trực tiếp lên R2 và xóa ảnh cũ
   * POST /api/profile/upload-avatar
   */
  async uploadAvatar(req, res, next) {
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, message: 'Không có file được chọn' });
      }

      const userId = req.user.id;
      const { uploadToR2, deleteFromR2, extractFileNameFromUrl } = require('../services/uploadService');
      const db = require('../models');
      
      const user = await db.User.findById(userId);
      if (user && user.image && user.image.startsWith('/api/r2-file/')) {
        const oldFileName = extractFileNameFromUrl(user.image);
        if (oldFileName) {
          await deleteFromR2(oldFileName);
        }
      }

      const mimeType = req.file.mimetype;
      const fileName = `avatar-${userId}-${Date.now()}-${req.file.originalname}`;

      const uploadResult = await uploadToR2(req.file.buffer, fileName, mimeType, "avatars");

      if (uploadResult.success) {
        // Đồng thời cập nhật URL ảnh này vào profile của User luôn để tránh gọi 2 lần
        await ProfileService.updateProfile(userId, { profile_image: uploadResult.url });

        return res.status(200).json({
          success: true,
          url: uploadResult.url,
          fileName: uploadResult.fileName,
          message: 'Cập nhật ảnh đại diện thành công'
        });
      } else {
        return res.status(500).json({
          success: false,
          message: `Lỗi tải lên: ${uploadResult.error}`
        });
      }
    } catch (error) {
      next(error);
    }
  }

  /**
   * Lấy mã giảm giá khả dụng của người dùng từ MongoDB
   */
  async getUserCoupons(req, res, next) {
    try {
      const db = require('../models');
      const userId = req.user.id;
      const coupons = await db.Coupon.find({
        $or: [
          { scope: 'all' },
          { userIds: userId }
        ],
        isActive: true
      }).sort({ expiresAt: 1 }).lean();
      
      return res.status(200).json({
        success: true,
        data: coupons
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Lấy lịch sử đánh giá của người dùng từ MongoDB
   */
  async getUserReviews(req, res, next) {
    try {
      const db = require('../models');
      const userId = req.user.id;
      const reviews = await db.Review.find({ userId: userId }).sort({ createdAt: -1 }).lean();
      
      const courseIds = reviews.map(r => r.courseId).filter(Boolean);
      const courses = await db.Course.find({ _id: { $in: courseIds } }, 'title').lean();
      const courseMap = new Map(courses.map(c => [c._id.toString(), c.title]));
      
      const populatedReviews = reviews.map(r => ({
        ...r,
        courseTitle: r.courseId ? (courseMap.get(r.courseId.toString()) || 'Khóa học không tên') : 'Khóa học không tên'
      }));
      
      return res.status(200).json({
        success: true,
        data: populatedReviews
      });
    } catch (error) {
      next(error);
    }
  }

  /**
   * Đổi mật khẩu
   * POST /api/profile/change-password
   */
  async changePassword(req, res, next) {
    try {
      const userId = req.user.id;
      const { oldPassword, newPassword, confirmPassword } = req.body;

      // Kiểm tra các trường bắt buộc
      if (!oldPassword || !newPassword || !confirmPassword) {
        return res.status(400).json({
          success: false,
          message: 'Vui lòng cung cấp mật khẩu cũ, mật khẩu mới và xác nhận mật khẩu'
        });
      }

      // Kiểm tra mật khẩu mới và xác nhận mật khẩu có khớp không
      if (newPassword !== confirmPassword) {
        return res.status(400).json({
          success: false,
          message: 'Mật khẩu mới và xác nhận mật khẩu không khớp'
        });
      }

      const result = await ProfileService.changePassword(userId, oldPassword, newPassword);
      return res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }

  /**
   * Tăng thời gian học tích lũy
   * PATCH /api/profile/study-time
   */
  async addStudyTime(req, res, next) {
    try {
      const userId = req.user.id;
      const { duration } = req.body;

      const result = await ProfileService.addStudyTime(userId, duration);
      return res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new ProfileController();
