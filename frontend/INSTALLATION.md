# 🚀 Hướng dẫn Cài đặt & Chạy Frontend

## 📋 Yêu cầu Hệ thống

- **Node.js**: v14.0 trở lên
- **npm**: v6.0 trở lên (hoặc yarn)
- **Backend API**: Chạy tại `http://localhost:5000`

### Kiểm tra phiên bản

```bash
node --version    # v14.0.0 hoặc cao hơn
npm --version     # v6.0.0 hoặc cao hơn
```

---

## 📦 Cài đặt

### Bước 1: Vào thư mục frontend

```bash
cd frontend
```

### Bước 2: Cài đặt tất cả dependencies

```bash
npm install
```

**Điều này sẽ cài đặt**:
- React 18.2.0
- Redux Toolkit & React Redux
- Axios
- React Router DOM
- TailwindCSS
- Và các package khác

### Bước 3: Tạo file .env.local

Copy từ template:
```bash
cp .env.example .env.local
```

### Bước 4: Cấu hình environment (nếu cần)

Mở `.env.local` và sửa lại nếu API backend chạy trên URL khác:

```bash
# .env.local
REACT_APP_API_URL=http://localhost:5000/api
```

---

## 🏃 Chạy Ứng dụng

### Development Server

```bash
npm start
```

**Kết quả**:
- Ứng dụng sẽ mở tại: `http://localhost:3000`
- Tự động reload khi file thay đổi
- Console hiển thị lỗi và warnings

### Build Production

```bash
npm run build
```

**Kết quả**:
- Tạo thư mục `build/` chứa file production
- Tối ưu hóa kích thước bundle
- Sẵn sàng để deploy

---

## 📱 Các URL trong ứng dụng

| URL | Mô tả |
|-----|-------|
| `/` | Trang chủ |
| `/forgot-password` | Quên mật khẩu |
| `/profile` | Hồ sơ cá nhân |

### Truy cập Forgot Password

```
http://localhost:3000/forgot-password
```

**Flow**:
1. Nhập email
2. Nhập OTP (được gửi vào email)
3. Đặt lại mật khẩu
4. Hoàn thành

### Truy cập Profile

```
http://localhost:3000/profile
```

**Lưu ý**: Cần có token JWT hợp lệ trong localStorage

---

## 🔌 Kiểm tra kết nối API

Mở DevTools (F12) và kiểm tra:

### 1. Xem Network requests

- Click tab "Network"
- Thực hiện action (ví dụ: nhấn "Gửi OTP")
- Kiểm tra requests được gửi đi

### 2. Xem Console

- Click tab "Console"
- Tìm lỗi hoặc warnings
- Check logs nếu bạn đã thêm console.log()

### 3. Xem Redux DevTools

- Cài đặt [Redux DevTools Extension](https://chrome.google.com/webstore/detail/redux-devtools/lmjabcargo-hnbkhkgdbckm)
- Click icon "Redux DevTools" để xem state tree
- Time-travel debug: xem tất cả actions đã dispatch

---

## 🚨 Troubleshooting

### ❌ Lỗi: "npm: command not found"

**Giải pháp**:
```bash
# Windows
# Cài đặt Node.js từ https://nodejs.org/

# macOS
brew install node

# Linux
sudo apt-get install nodejs npm
```

### ❌ Lỗi: "ENOENT: no such file or directory"

**Giải pháp**:
```bash
# Xóa node_modules
rm -rf node_modules

# Cài lại
npm install
```

### ❌ Lỗi: "Cannot find module 'react'"

**Giải pháp**:
```bash
npm install
```

### ❌ Lỗi: "CORS error"

**Nguyên nhân**: Backend API không cho phép request từ frontend

**Giải pháp**:
1. Kiểm tra backend có enable CORS không
2. Kiểm tra URL API có đúng không (.env)
3. Kiểm tra backend có chạy không

```bash
# Kiểm tra backend chạy trên cổng nào
# Mặc định: http://localhost:5000
```

### ❌ Lỗi: "API endpoint not working"

**Kiểm tra**:
```bash
# 1. API backend có chạy không?
# Mở http://localhost:5000 trong browser

# 2. Endpoint có chính xác không?
# Ví dụ: http://localhost:5000/api/auth/forgot-password

# 3. Method có đúng không?
# POST, GET, PUT, PATCH, DELETE

# 4. Headers có đúng không?
# Content-Type: application/json
# Authorization: Bearer <token>
```

### ❌ Lỗi: "Token expired - 401"

**Giải pháp**:
```bash
# Login lại để lấy token mới
# Token sẽ được lưu vào localStorage
```

### ❌ Ứng dụng load chậm

**Giải pháp**:
```bash
# Xóa cache browser: Ctrl+Shift+Delete
# Hoặc hard reload: Ctrl+Shift+R
```

---

## 🧪 Testing các tính năng

### Test Forgot Password

1. Truy cập: `http://localhost:3000/forgot-password`
2. Nhập email: `test@example.com`
3. Click "Gửi OTP"
4. Kiểm tra terminal backend có log hay không
5. Nhập OTP (thường là 123456 nếu dev)
6. Nhập mật khẩu mới: `NewPassword123`
7. Click "Đặt lại mật khẩu"

### Test Profile

1. Truy cập: `http://localhost:3000/profile`
2. Nếu không có token, sẽ bị lỗi 401
3. Cần login trước để lấy token
4. Sau đó truy cập lại profile
5. Click "Chỉnh sửa" để mở modal
6. Thay đổi thông tin
7. Click "Lưu thay đổi"

---

## 🔒 Security Checklist

- ✅ Token được lưu an toàn trong localStorage
- ✅ Token tự động thêm vào request headers
- ✅ Token expired (401) tự động redirect login
- ✅ Validate dữ liệu trước khi gửi API
- ✅ Hiển thị error message rõ ràng
- ✅ Không log password hoặc token

---

## 📊 Performance Tips

1. **Lazy Loading**: Tải component khi cần
   ```javascript
   const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage'));
   ```

2. **Memoization**: Tránh re-render không cần thiết
   ```javascript
   const MemoComponent = memo(Component);
   ```

3. **Code Splitting**: Tách code thành chunks nhỏ

4. **TailwindCSS PurgeCSS**: Loại bỏ CSS không dùng

---

## 📚 Thư mục dữ liệu

Dữ liệu được lưu ở:

- **localStorage**: Token, session data
- **Redux store**: Global state
- **Component state**: Local state

---

## 🔄 Cập nhật dependencies

```bash
# Kiểm tra cập nhật
npm outdated

# Cập nhật tất cả
npm update

# Cập nhật cụ thể package
npm install package-name@latest
```

---

## 💡 Một số lệnh hữu ích

```bash
# Chạy ứng dụng
npm start

# Build production
npm run build

# Test
npm test

# Eject (⚠️ không nên làm)
npm eject

# Xóa cache npm
npm cache clean --force

# Install từ lock file
npm ci
```

---

## 📞 Hỗ trợ

Nếu vẫn gặp vấn đề:

1. Kiểm tra [README.md](./README.md)
2. Kiểm tra [GUIDE.md](./GUIDE.md)
3. Đọc console errors trong DevTools
4. Kiểm tra backend logs
5. Xem Redux DevTools state

---

**Cập nhật**: 2026-05-12
