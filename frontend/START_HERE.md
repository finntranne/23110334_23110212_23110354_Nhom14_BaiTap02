# 🚀 START HERE - Frontend React Learning API

> Chào mừng! Đây là frontend React hoàn chỉnh cho Forgot Password và Profile.

---

## ⚡ Bắt đầu trong 3 bước

### 1️⃣ Cài đặt (2 phút)

```bash
cd frontend
npm install
cp .env.example .env.local
```

### 2️⃣ Chạy (1 phút)

```bash
npm start
```

Ứng dụng sẽ mở tự động tại `http://localhost:3000`

### 3️⃣ Truy cập tính năng

- **Forgot Password**: `http://localhost:3000/forgot-password`
- **Profile**: `http://localhost:3000/profile`

---

## 📚 Chọn tài liệu phù hợp với bạn

### 🏃 Bạn vội vàng? (5 phút)
→ Đọc **[QUICK_START.md](./QUICK_START.md)**

### 📖 Bạn muốn hiểu rõ? (30 phút)
→ Đọc **[README.md](./README.md)** → **[GUIDE.md](./GUIDE.md)**

### 🏗️ Bạn muốn học kiến trúc? (1 giờ)
→ Đọc **[ARCHITECTURE.md](./ARCHITECTURE.md)** → **[FILE_STRUCTURE.md](./FILE_STRUCTURE.md)**

### 🔧 Bạn gặp vấn đề? (15 phút)
→ Xem **[INSTALLATION.md](./INSTALLATION.md)** (Troubleshooting section)

---

## ✨ Tính năng có sẵn

### ✅ Forgot Password
- Nhập email → Nhận OTP → Đặt lại mật khẩu
- Validation dữ liệu
- Error handling

### ✅ Profile
- Xem thông tin hồ sơ
- Chỉnh sửa thông tin
- Modal popup
- Validation

### ✅ State Management
- Redux Toolkit
- Async thunks
- Interceptors

### ✅ UI/UX
- TailwindCSS
- Responsive design
- Loading states
- Error alerts

---

## 🗂️ Cấu trúc thư mục

```
frontend/
├── public/              # HTML template
├── src/
│   ├── components/      # React components
│   ├── pages/          # Pages
│   ├── redux/          # Redux store
│   ├── services/       # API calls
│   ├── App.jsx         # Main app
│   └── index.js        # Entry point
├── package.json        # Dependencies
└── README.md          # Documentation
```

---

## 🎯 Những gì cần biết

### 1. Redux State Management
```javascript
// Sử dụng Redux hooks
const dispatch = useDispatch();
const state = useSelector(state => state.auth);

// Dispatch action
dispatch(sendPasswordResetOTP(email));
```

### 2. Axios API Integration
```javascript
// API calls thông qua Redux thunks
// Token tự động được thêm vào headers
// 401 errors tự động redirect login
```

### 3. TailwindCSS Styling
```javascript
// Sử dụng utility classes
<button className="bg-blue-600 text-white hover:bg-blue-700">
  Click me
</button>
```

---

## 🔑 Tệp quan trọng nhất

| File | Mục đích |
|------|---------|
| `src/App.jsx` | Main app & routing |
| `redux/store.js` | Redux configuration |
| `services/api.js` | Axios setup |
| `components/` | React components |
| `README.md` | Documentation |

---

## 🚨 Trước khi bắt đầu

- ✅ Backend API chạy trên `http://localhost:5000`
- ✅ Node.js v14+ đã cài đặt
- ✅ npm v6+ đã cài đặt

---

## 📞 Cần giúp đỡ?

1. **Lỗi install**: Xem [INSTALLATION.md](./INSTALLATION.md)
2. **Muốn học**: Xem [GUIDE.md](./GUIDE.md)
3. **Hiểu kiến trúc**: Xem [ARCHITECTURE.md](./ARCHITECTURE.md)
4. **Tìm file**: Xem [FILE_STRUCTURE.md](./FILE_STRUCTURE.md)
5. **Tóm tắt**: Xem [PROJECT_SUMMARY.md](./PROJECT_SUMMARY.md)

---

## 📊 Statistics

- **Files**: 38+
- **Lines of Code**: 7500+
- **Components**: 15
- **Documentation**: 8 files
- **Build Size**: ~50-100KB

---

## 🎓 Learning Path (Recommended)

### Day 1: Setup & Run
1. Run `npm install`
2. Run `npm start`
3. Test features

### Day 2: Understand Components
1. Read README.md
2. Check components/ folder
3. Test UI interactions

### Day 3: Learn Redux
1. Read GUIDE.md
2. Check redux/ folder
3. Understand async thunks

### Day 4: Understand API
1. Read GUIDE.md (Axios section)
2. Check services/ folder
3. Test API calls

### Day 5: Customize
1. Change colors
2. Add features
3. Deploy

---

## ✅ Verification Checklist

After running `npm start`:

- [ ] App opens at `http://localhost:3000`
- [ ] No console errors
- [ ] Forgot Password page loads
- [ ] Profile page loads (needs login)
- [ ] Redux DevTools work

---

## 🚀 Next: Pick Your Path

### Path A: Quick Demo 📱
```bash
npm start
# Visit: http://localhost:3000/forgot-password
# Test the flow
```

### Path B: Learn Code 📖
```bash
# Read: GUIDE.md
# Check: components/ & redux/
# Understand: How it works
```

### Path C: Customize 🎨
```bash
# Modify: tailwind.config.js
# Change colors/fonts
# Add new features
```

### Path D: Deploy 🚀
```bash
npm run build
# Deploy to: Vercel/Netlify/Server
```

---

## 💡 Pro Tips

1. **Use Redux DevTools** - Install browser extension for debugging
2. **Read component comments** - They explain the logic
3. **Check GUIDE.md for patterns** - Redux & Axios examples
4. **Start small** - Test one feature at a time

---

## 📦 What You Get

- ✅ Complete React frontend
- ✅ Redux state management
- ✅ Axios API integration
- ✅ TailwindCSS styling
- ✅ Validation & error handling
- ✅ Full documentation
- ✅ Reusable components
- ✅ Best practices

---

## 🎉 Ready?

**Just run:**

```bash
cd frontend
npm install
npm start
```

**Then visit:**
- Forgot Password: http://localhost:3000/forgot-password
- Profile: http://localhost:3000/profile

---

## 📞 Questions?

**Quick answers:**
- "How do I start?" → [QUICK_START.md](./QUICK_START.md)
- "What is Redux?" → [GUIDE.md](./GUIDE.md)
- "Where is X file?" → [FILE_STRUCTURE.md](./FILE_STRUCTURE.md)
- "How do I install?" → [INSTALLATION.md](./INSTALLATION.md)

---

## 🏁 Summary

```
1. npm install       ✅ Install dependencies
2. npm start        ✅ Run development server
3. Open browser     ✅ Visit http://localhost:3000
4. Test features    ✅ Forgot Password & Profile
5. Read docs        ✅ Understand how it works
6. Customize        ✅ Make it yours
7. Deploy           ✅ Go live!
```

---

**Status**: ✅ Ready to Use  
**Version**: 1.0.0  
**Last Updated**: 2026-05-12

**👉 NOW: Run `npm install` & `npm start` to begin! 🚀**
