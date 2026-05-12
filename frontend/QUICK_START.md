# ⚡ Quick Start Guide

## 🚀 Bắt đầu trong 5 phút

### 1. Cài đặt (2 phút)

```bash
# Vào thư mục frontend
cd frontend

# Cài dependencies
npm install

# Copy environment template
cp .env.example .env.local
```

### 2. Chạy ứng dụng (1 phút)

```bash
# Chạy development server
npm start
```

✅ Ứng dụng sẽ mở tại `http://localhost:3000`

### 3. Truy cập các trang (2 phút)

**Forgot Password**: `http://localhost:3000/forgot-password`
- Nhập email → OTP → Mật khẩu mới

**Profile**: `http://localhost:3000/profile`
- Xem & chỉnh sửa thông tin cá nhân

---

## 📁 File cần biết

```
frontend/
├── src/
│   ├── components/          # UI components
│   ├── pages/               # Page components
│   ├── redux/               # State management
│   ├── services/            # API calls
│   ├── App.jsx              # Main app & routing
│   └── index.js             # Entry point
├── README.md                # Full documentation
├── GUIDE.md                 # Redux & Axios guide
└── INSTALLATION.md          # Detailed setup
```

---

## 🛠️ Các lệnh thường dùng

```bash
npm start       # Chạy dev server
npm run build   # Build production
npm test        # Chạy tests
```

---

## 🎯 Forgot Password Flow

1. **Email** → Click "Gửi OTP"
2. **OTP** → Nhập 6 chữ số, click "Xác minh"
3. **Password** → Nhập mật khẩu mới, click "Đặt lại"
4. **Success** → Hiển thị thông báo thành công

---

## 👤 Profile Features

- ✅ Xem thông tin hồ sơ
- ✅ Chỉnh sửa họ tên, số điện thoại, địa chỉ
- ✅ Validation dữ liệu
- ✅ Error handling

---

## 🔌 API Requirements

Backend API phải chạy tại: `http://localhost:5000`

Endpoints cần có:
- `POST /api/auth/forgot-password`
- `POST /api/auth/verify-otp`
- `POST /api/auth/reset-password`
- `GET /api/profile`
- `PUT /api/profile`
- `PATCH /api/profile/name`
- `PATCH /api/profile/phone`

---

## 🚨 Troubleshooting

### API không kết nối?
```bash
# Kiểm tra backend chạy hay không
# Mở: http://localhost:5000

# Kiểm tra .env.local
REACT_APP_API_URL=http://localhost:5000/api
```

### Lỗi npm install?
```bash
rm -rf node_modules
npm install
```

### Port 3000 đã dùng?
```bash
# React sẽ tự chọn port khác
npm start -- --port 3001
```

---

## 📚 Tài liệu đầy đủ

- [README.md](./README.md) - Overview
- [GUIDE.md](./GUIDE.md) - Redux & Axios
- [INSTALLATION.md](./INSTALLATION.md) - Setup chi tiết
- [ARCHITECTURE.md](./ARCHITECTURE.md) - Kiến trúc hệ thống

---

## ✅ Checklist

- [ ] Node.js & npm cài đặt
- [ ] Backend API chạy trên port 5000
- [ ] Frontend cài dependencies: `npm install`
- [ ] Frontend chạy: `npm start`
- [ ] Mở `http://localhost:3000`
- [ ] Thử Forgot Password
- [ ] Thử Profile

---

**Good luck! 🚀**
