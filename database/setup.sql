-- ============================================================
-- DATABASE SETUP - Website Học Lập Trình
-- ============================================================
-- Dùng file này để nhập vào MySQL Workbench
-- Cách dùng: Copy toàn bộ nội dung → Paste vào Workbench → Execute
-- ============================================================

-- DROP DATABASE IF EXISTS learning_website;

CREATE DATABASE IF NOT EXISTS learning_website;
USE learning_website;

-- ============================================================
-- TABLE: users
-- Lưu thông tin người dùng
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  email VARCHAR(255) UNIQUE NOT NULL COMMENT 'Email đăng nhập (duy nhất)',
  password VARCHAR(255) NOT NULL COMMENT 'Mật khẩu mã hóa bcryptjs',
  full_name VARCHAR(255) DEFAULT NULL COMMENT 'Họ và tên',
  phone VARCHAR(20) DEFAULT NULL COMMENT 'Số điện thoại',
  address TEXT DEFAULT NULL COMMENT 'Địa chỉ',
  profile_image VARCHAR(500) DEFAULT NULL COMMENT 'URL ảnh đại diện',
  role VARCHAR(50) DEFAULT 'user' COMMENT 'Vai trò: user, admin',
  is_active BOOLEAN DEFAULT true COMMENT 'Tài khoản có hoạt động không',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Ngày tạo',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Ngày cập nhật',
  INDEX idx_email (email),
  INDEX idx_role (role),
  INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Bảng người dùng';

-- ============================================================
-- TABLE: password_reset_tokens
-- Lưu OTP để đặt lại mật khẩu
-- ============================================================
CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL COMMENT 'ID người dùng',
  token VARCHAR(10) NOT NULL COMMENT 'Mã OTP (6 chữ số)',
  expires_at DATETIME NOT NULL COMMENT 'Thời gian hết hạn OTP',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Thời gian tạo OTP',
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user_id (user_id),
  INDEX idx_expires_at (expires_at),
  UNIQUE KEY unique_user_reset (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Bảng OTP đặt lại mật khẩu';

-- ============================================================
-- TABLE: audit_logs
-- Ghi log các thay đổi trong hệ thống
-- ============================================================
CREATE TABLE IF NOT EXISTS audit_logs (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT COMMENT 'ID người dùng thực hiện hành động',
  action VARCHAR(100) NOT NULL COMMENT 'Hành động (UPDATE_PROFILE, CHANGE_PASSWORD, etc)',
  description TEXT COMMENT 'Mô tả chi tiết thay đổi',
  ip_address VARCHAR(45) DEFAULT NULL COMMENT 'Địa chỉ IP',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Thời gian hành động',
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_user_id (user_id),
  INDEX idx_action (action),
  INDEX idx_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Bảng ghi log hệ thống';

-- ============================================================
-- TABLE: login_history
-- Ghi lịch sử đăng nhập
-- ============================================================
CREATE TABLE IF NOT EXISTS login_history (
  id INT PRIMARY KEY AUTO_INCREMENT,
  user_id INT NOT NULL COMMENT 'ID người dùng',
  login_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT 'Thời gian đăng nhập',
  ip_address VARCHAR(45) DEFAULT NULL COMMENT 'Địa chỉ IP',
  user_agent TEXT COMMENT 'Thông tin trình duyệt',
  status ENUM('success', 'failed') DEFAULT 'success' COMMENT 'Trạng thái đăng nhập',
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user_id (user_id),
  INDEX idx_login_time (login_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Bảng lịch sử đăng nhập';

-- ============================================================
-- SAMPLE DATA
-- ============================================================

-- Insert user demo
-- Email: admin@example.com
-- Password: Admin@123456 (đã mã hóa bcryptjs)
-- Bcrypt hash: $2a$10$exAU.0AkWqJ0FiWuSiThwOzxquqZyYmAvej86Y6KDDDmARd29ANhW
INSERT IGNORE INTO users (id, email, password, full_name, phone, address, role) VALUES (
  1,
  'admin@example.com',
  '$2a$10$exAU.0AkWqJ0FiWuSiThwOzxquqZyYmAvej86Y6KDDDmARd29ANhW',
  'Quản Trị Viên',
  '0123456789',
  'Hà Nội, Việt Nam',
  'admin'
);

-- Insert user thường
-- Email: user@example.com
-- Password: User@123456
-- Bcrypt hash: $2a$10$exAU.0AkWqJ0FiWuSiThwOzxquqZyYmAvej86Y6KDDDmARd29ANhW
INSERT IGNORE INTO users (id, email, password, full_name, phone, address, role) VALUES (
  2,
  'user@example.com',
  '$2a$10$exAU.0AkWqJ0FiWuSiThwOzxquqZyYmAvej86Y6KDDDmARd29ANhW',
  'Nguyễn Văn A',
  '0987654321',
  'TP Hồ Chí Minh, Việt Nam',
  'user'
);

-- ============================================================
-- VERIFICATION QUERIES
-- Dùng các lệnh dưới để kiểm tra sau khi import
-- ============================================================

-- Xem danh sách bảng
-- SHOW TABLES;

-- Xem cấu trúc bảng users
-- DESCRIBE users;

-- Xem số lượng users
-- SELECT COUNT(*) as total_users FROM users;

-- Xem tất cả users
-- SELECT id, email, full_name, phone, role, created_at FROM users;

-- ============================================================
-- END OF SETUP
-- ============================================================
