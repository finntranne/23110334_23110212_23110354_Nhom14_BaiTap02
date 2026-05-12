# Frontend React - Learning API

Frontend React với Redux Hook, Axios, TailwindCSS cho Forgot Password và Profile

## 📋 Yêu cầu

- Node.js 14.0 trở lên
- npm hoặc yarn

## 🚀 Cài đặt

### 1. Clone repository và vào thư mục frontend
```bash
cd frontend
```

### 2. Cài đặt dependencies
```bash
npm install
```

### 3. Cấu hình environment
```bash
cp .env.example .env.local
```

Cập nhật `REACT_APP_API_URL` nếu API backend của bạn chạy trên URL khác:
```
REACT_APP_API_URL=http://localhost:5000/api
```

### 4. Chạy development server
```bash
npm start
```

Ứng dụng sẽ mở tại `http://localhost:3000`

## 📁 Cấu trúc thư mục

```
frontend/
├── public/
│   └── index.html
├── src/
│   ├── components/
│   │   ├── auth/
│   │   │   ├── ForgotPasswordForm.jsx      # Form nhập email
│   │   │   ├── VerifyOTPForm.jsx          # Form xác minh OTP
│   │   │   ├── ResetPasswordForm.jsx      # Form đặt lại mật khẩu
│   │   │   └── ForgotPasswordFlow.jsx     # Flow chính Forgot Password
│   │   ├── profile/
│   │   │   ├── ProfileCard.jsx            # Hiển thị thông tin profile
│   │   │   ├── ProfileForm.jsx            # Form chỉnh sửa profile
│   │   │   └── EditProfileModal.jsx       # Modal chỉnh sửa
│   │   └── common/
│   │       ├── Button.jsx                 # Button component
│   │       ├── Input.jsx                  # Input component
│   │       ├── Modal.jsx                  # Modal component
│   │       ├── Alert.jsx                  # Alert component
│   │       └── Loading.jsx                # Loading component
│   ├── pages/
│   │   ├── ForgotPasswordPage.jsx         # Page Quên mật khẩu
│   │   └── ProfilePage.jsx                # Page Profile
│   ├── redux/
│   │   ├── slices/
│   │   │   ├── authSlice.js               # Redux slice cho Auth
│   │   │   └── profileSlice.js            # Redux slice cho Profile
│   │   └── store.js                       # Redux store
│   ├── services/
│   │   ├── api.js                         # Axios config
│   │   ├── authAPI.js                     # Auth API calls
│   │   └── profileAPI.js                  # Profile API calls
│   ├── App.jsx                            # Main App component
│   ├── index.js                           # Entry point
│   └── index.css                          # Global styles
├── .env.example                           # Environment template
├── .gitignore
├── package.json
├── tailwind.config.js                     # TailwindCSS config
└── postcss.config.js                      # PostCSS config
```

## 🎯 Tính năng

### Forgot Password
- ✅ Nhập email để yêu cầu reset mật khẩu
- ✅ Xác minh OTP 6 chữ số
- ✅ Đặt lại mật khẩu với validation mạnh
- ✅ Hiển thị thông báo thành công/lỗi

### Profile
- ✅ Xem thông tin profile đầy đủ
- ✅ Chỉnh sửa thông tin profile
- ✅ Validation dữ liệu
- ✅ Loading states
- ✅ Error handling

## 🛠️ Công nghệ sử dụng

- **React** - UI library
- **Redux Toolkit** - State management
- **React Redux** - Redux bindings
- **Axios** - HTTP client
- **React Router DOM** - Routing
- **TailwindCSS** - CSS framework
- **React Hook Form** - Form management (optional)

## 🔌 API Integration

### Auth API
```javascript
// Gửi OTP reset mật khẩu
POST /api/auth/forgot-password
{
  "email": "user@example.com"
}

// Xác minh OTP
POST /api/auth/verify-otp
{
  "userId": 1,
  "otp": "123456"
}

// Đặt lại mật khẩu
POST /api/auth/reset-password
{
  "userId": 1,
  "otp": "123456",
  "newPassword": "NewPassword123",
  "confirmPassword": "NewPassword123"
}
```

### Profile API
```javascript
// Lấy thông tin profile
GET /api/profile

// Cập nhật profile
PUT /api/profile
{
  "full_name": "John Doe",
  "phone": "0123456789",
  "address": "123 Main St"
}

// Cập nhật tên
PATCH /api/profile/name
{
  "full_name": "John Doe"
}

// Cập nhật số điện thoại
PATCH /api/profile/phone
{
  "phone": "0123456789"
}
```

## 📦 Build

```bash
npm run build
```

Tạo build production tại thư mục `build/`

## 🧪 Testing

```bash
npm test
```

## 📝 Ghi chú

1. **Token Management**: Token được lưu vào `localStorage` và tự động thêm vào header của mọi request
2. **Error Handling**: Nếu token hết hạn (401), tự động redirect về trang login
3. **Validation**: Có validation client-side trước khi gửi request
4. **Responsive Design**: Tất cả components đều responsive trên mobile, tablet, desktop

## 📞 Hỗ trợ

Nếu có vấn đề, vui lòng kiểm tra:
1. API backend có chạy không?
2. URL API có chính xác không (.env)?
3. Browser console có lỗi gì không?

---

**Tác giả**: Learning API Team
**Ngày tạo**: 2026-05-12
