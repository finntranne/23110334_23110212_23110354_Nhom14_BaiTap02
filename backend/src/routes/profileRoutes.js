const express = require('express');
const ProfileController = require('../controllers/profileController');
const { authenticate } = require('../middlewares/authMiddleware');

const router = express.Router();

const upload = require('../middlewares/uploadMiddleware');

// Tất cả routes yêu cầu xác thực
router.use(authenticate);

/**
 * @route   GET /api/profile
 * @desc    Lấy thông tin profile
 * @return  { data: user }
 */
router.get('/', ProfileController.getProfile);

/**
 * @route   PUT /api/profile
 * @desc    Cập nhật toàn bộ profile
 * @body    { full_name, phone, address, profile_image }
 * @return  { message, data: user }
 */
router.put('/', ProfileController.updateProfile);

/**
 * @route   PATCH /api/profile/name
 * @desc    Cập nhật tên
 * @body    { full_name }
 * @return  { message, data: user }
 */
router.patch('/name', ProfileController.updateName);

/**
 * @route   PATCH /api/profile/phone
 * @desc    Cập nhật số điện thoại
 * @body    { phone }
 * @return  { message, data: user }
 */
router.patch('/phone', ProfileController.updatePhone);

/**
 * @route   PATCH /api/profile/address
 * @desc    Cập nhật địa chỉ
 * @body    { address }
 * @return  { message, data: user }
 */
router.patch('/address', ProfileController.updateAddress);

/**
 * @route   PATCH /api/profile/image
 * @desc    Cập nhật URL ảnh đại diện đã có sẵn
 * @body    { profile_image }
 * @return  { message, data: user }
 */
router.patch('/image', ProfileController.updateImage);

/**
 * @route   POST /api/profile/upload-avatar
 * @desc    Upload trực tiếp file ảnh avatar lên Cloudflare R2
 * @body    FormData { file }
 * @return  { success, url, message }
 */
router.post('/upload-avatar', (req, res, next) => {
  upload.single('file')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ success: false, message: err.message });
    }
    next();
  });
}, ProfileController.uploadAvatar);

/**
 * @route   POST /api/profile/change-password
 * @desc    Đổi mật khẩu
 * @body    { oldPassword, newPassword, confirmPassword }
 * @return  { success, message }
 */
router.post('/change-password', ProfileController.changePassword);

/**
 * @route   GET /api/profile/coupons
 * @desc    Lấy danh sách mã giảm giá của người dùng
 * @return  { success, data: coupons[] }
 */
router.get('/coupons', ProfileController.getUserCoupons);

/**
 * @route   GET /api/profile/reviews
 * @desc    Lấy lịch sử đánh giá của người dùng
 * @return  { success, data: reviews[] }
 */
router.get('/reviews', ProfileController.getUserReviews);

/**
 * @route   PATCH /api/profile/study-time
 * @desc    Tăng thời gian học tích lũy
 * @body    { duration }
 * @return  { success, data: user }
 */
router.patch('/study-time', ProfileController.addStudyTime);

module.exports = router;
