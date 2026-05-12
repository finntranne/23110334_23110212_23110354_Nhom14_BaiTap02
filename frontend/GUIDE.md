# 📚 Hướng dẫn sử dụng React + Redux + Axios

## 1️⃣ Redux State Management

### Cấu trúc Redux

```
redux/
├── slices/
│   ├── authSlice.js        # Quản lý trạng thái Auth
│   └── profileSlice.js     # Quản lý trạng thái Profile
└── store.js                # Redux store
```

### Sử dụng Redux Hooks

#### `useSelector` - Lấy dữ liệu từ store

```javascript
import { useSelector } from 'react-redux';

function MyComponent() {
  // Lấy toàn bộ auth state
  const auth = useSelector(state => state.auth);
  
  // Lấy một giá trị cụ thể
  const isAuthenticated = useSelector(state => state.auth.isAuthenticated);
  const user = useSelector(state => state.auth.user);
}
```

#### `useDispatch` - Gửi actions

```javascript
import { useDispatch } from 'react-redux';
import { sendPasswordResetOTP } from '../../redux/slices/authSlice';

function ForgotPasswordForm() {
  const dispatch = useDispatch();
  
  const handleSubmit = (email) => {
    // Gửi async action
    dispatch(sendPasswordResetOTP(email));
  };
}
```

### Async Thunks (Xử lý API)

Tất cả các API call được thực hiện thông qua async thunks:

```javascript
// authSlice.js
export const sendPasswordResetOTP = createAsyncThunk(
  'auth/sendPasswordResetOTP',
  async (email, { rejectWithValue }) => {
    try {
      const response = await authAPI.sendPasswordResetOTP(email);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message);
    }
  }
);
```

**Lifecycle các states**:
1. `pending` - Đang xử lý request
2. `fulfilled` - Request thành công
3. `rejected` - Request thất bại

```javascript
// Sử dụng trong component
const { loading, error, successMessage } = useSelector(state => state.auth);

{loading && <p>Đang xử lý...</p>}
{error && <p>Lỗi: {error}</p>}
{successMessage && <p>Thành công: {successMessage}</p>}
```

---

## 2️⃣ Axios API Integration

### API Client Setup (api.js)

```javascript
import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:5000/api',
  timeout: 10000
});

// Interceptor: Thêm token vào mọi request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Interceptor: Xử lý lỗi 401
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
```

### API Service (authAPI.js)

```javascript
import api from './api';

export const authAPI = {
  sendPasswordResetOTP: (email) => {
    return api.post('/auth/forgot-password', { email });
  },

  verifyPasswordResetOTP: (userId, otp) => {
    return api.post('/auth/verify-otp', { userId, otp });
  },

  resetPasswordWithOTP: (userId, otp, newPassword, confirmPassword) => {
    return api.post('/auth/reset-password', {
      userId, otp, newPassword, confirmPassword
    });
  }
};
```

### Sử dụng API trong Component

```javascript
import { useDispatch, useSelector } from 'react-redux';
import { sendPasswordResetOTP } from '../../redux/slices/authSlice';

function Component() {
  const dispatch = useDispatch();
  const { loading, error } = useSelector(state => state.auth);
  
  const handleSubmit = (email) => {
    // Dispatch async thunk
    dispatch(sendPasswordResetOTP(email))
      .then(() => console.log('Success'))
      .catch(() => console.log('Failed'));
  };

  return (
    <>
      {loading && <p>Loading...</p>}
      {error && <p>Error: {error}</p>}
      <button onClick={() => handleSubmit('email@example.com')}>
        Submit
      </button>
    </>
  );
}
```

---

## 3️⃣ Component Pattern

### Reusable Components

Tất cả common components được tạo tại `components/common/`:

```javascript
// Button.jsx
<Button 
  variant="primary"      // primary, secondary, danger, success, outline
  size="md"              // sm, md, lg
  isLoading={loading}    // Hiển thị loading spinner
  disabled={disabled}
  onClick={handleClick}
>
  Gửi
</Button>

// Input.jsx
<Input
  label="Email"
  type="email"
  placeholder="Nhập email"
  error={validationError}  // Hiển thị lỗi nếu có
  value={value}
  onChange={handleChange}
  required
/>

// Modal.jsx
<Modal
  isOpen={isOpen}
  onClose={handleClose}
  title="Tiêu đề"
  size="md"  // sm, md, lg, xl, 2xl
>
  {/* Content */}
</Modal>

// Alert.jsx
<Alert
  type="success"         // success, error, warning, info
  message="Thành công"
  onClose={handleClose}
  autoClose={true}       // Tự động đóng sau 5s
  duration={5000}
/>

// Loading.jsx
<Loading 
  size="md"              // sm, md, lg
  fullScreen={false}     // Hiển thị toàn màn hình nếu true
/>
```

### Feature Components

#### Forgot Password Flow

```
ForgotPasswordFlow (main)
├── ForgotPasswordForm (step: email)
├── VerifyOTPForm (step: otp)
├── ResetPasswordForm (step: password)
└── Success Message (step: success)
```

**Trạng thái chuyển đổi**:
```
email → OTP → Password → Success
  ↓      ↓
Quay lại (back button)
```

#### Profile Management

```
ProfilePage
├── ProfileCard (xem)
├── EditProfileModal (chỉnh sửa)
└── ProfileForm
```

---

## 4️⃣ Form Validation

### Client-side Validation

```javascript
const validateEmail = (email) => {
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return regex.test(email);
};

const validatePhone = (phone) => {
  const digits = phone.replace(/\D/g, '');
  return digits.length === 10;
};

const validatePassword = (password) => {
  const errors = [];
  if (password.length < 8) errors.push('ít nhất 8 ký tự');
  if (!/[A-Z]/.test(password)) errors.push('1 chữ hoa');
  if (!/[a-z]/.test(password)) errors.push('1 chữ thường');
  if (!/[0-9]/.test(password)) errors.push('1 chữ số');
  return errors;
};
```

### Hiển thị lỗi trong Form

```javascript
const [errors, setErrors] = useState({});

const handleSubmit = (e) => {
  e.preventDefault();
  const newErrors = {};
  
  if (!email) newErrors.email = 'Email là bắt buộc';
  if (!validateEmail(email)) newErrors.email = 'Email không hợp lệ';
  
  if (Object.keys(newErrors).length > 0) {
    setErrors(newErrors);
    return;
  }
  
  // Submit form
};

// Trong JSX
<Input
  error={errors.email}
  value={email}
  onChange={(e) => setErrors({ ...errors, email: '' })}
/>
```

---

## 5️⃣ Error Handling

### API Error Handling

```javascript
// Trong axios interceptor
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Unauthorized - token expired
      localStorage.removeItem('token');
      window.location.href = '/login';
    } else if (error.response?.status === 403) {
      // Forbidden - không có quyền
    } else if (error.response?.status === 404) {
      // Not found
    } else if (error.response?.status === 500) {
      // Server error
    }
    return Promise.reject(error);
  }
);
```

### Component Error State

```javascript
const { error } = useSelector(state => state.auth);
const [showError, setShowError] = useState(false);

useEffect(() => {
  if (error) setShowError(true);
}, [error]);

{showError && (
  <Alert
    type="error"
    message={error}
    onClose={() => setShowError(false)}
  />
)}
```

---

## 6️⃣ Performance Optimization

### useSelector Optimization

```javascript
// ❌ Không tối ưu - tạo object mới mỗi lần render
const { user, loading, error } = useSelector(state => ({
  user: state.profile.user,
  loading: state.profile.loading,
  error: state.profile.error
}));

// ✅ Tối ưu - lấy từng giá trị riêng biệt
const user = useSelector(state => state.profile.user);
const loading = useSelector(state => state.profile.loading);
const error = useSelector(state => state.profile.error);
```

### useCallback Optimization

```javascript
import { useCallback } from 'react';

function Component() {
  const dispatch = useDispatch();
  
  // Tạo callback memoized
  const handleSubmit = useCallback((data) => {
    dispatch(sendPasswordResetOTP(data.email));
  }, [dispatch]);
  
  return <Form onSubmit={handleSubmit} />;
}
```

---

## 7️⃣ Best Practices

### ✅ Làm tốt
- ✔️ Sử dụng Redux cho state toàn ứng dụng
- ✔️ Dùng Redux Hooks thay vì `connect()` HOC
- ✔️ Tạo slice nhỏ, có trách nhiệm rõ ràng
- ✔️ Validate dữ liệu cả client và server
- ✔️ Handle loading, error, success states
- ✔️ Lưu token an toàn (localStorage hoặc cookie)
- ✔️ Dùng async thunks cho API calls
- ✔️ Tạo reusable components

### ❌ Tránh
- ❌ Lưu API response trực tiếp vào localStorage
- ❌ Sử dụng `any` type (nếu dùng TypeScript)
- ❌ Gọi API trong component effect mà không cleanup
- ❌ Tạo component quá lớn (>300 dòng)
- ❌ Props drilling quá sâu (>3 cấp)
- ❌ Không handle error cases
- ❌ Hard code URLs và values

---

## 8️⃣ Debugging

### Redux DevTools

```javascript
// store.js - DevTools sẽ tự động bật trong development mode
```

Cài đặt Redux DevTools browser extension để debug state

### Console Logging

```javascript
// authSlice.js
export const sendPasswordResetOTP = createAsyncThunk(
  'auth/sendPasswordResetOTP',
  async (email, { rejectWithValue }) => {
    console.log('Sending OTP to:', email);
    try {
      const response = await authAPI.sendPasswordResetOTP(email);
      console.log('Response:', response.data);
      return response.data;
    } catch (error) {
      console.error('Error:', error);
      return rejectWithValue(error.response?.data?.message);
    }
  }
);
```

---

## 9️⃣ Common Issues & Solutions

### Issue 1: Token không được gửi trong request

**Giải pháp**:
```javascript
// Kiểm tra interceptor
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  console.log('Token:', token); // Debug
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});
```

### Issue 2: Infinite loop trong useEffect

**Giải pháp**:
```javascript
// ❌ Sai
useEffect(() => {
  dispatch(fetchProfile());
}, [dispatch]); // Tạo infinite loop

// ✅ Đúng
useEffect(() => {
  if (!user) {
    dispatch(fetchProfile());
  }
}, [dispatch, user]);
```

### Issue 3: State không cập nhật

**Giải pháp**:
```javascript
// Kiểm tra Redux DevTools
// Kiểm tra các actions được dispatch
// Kiểm tra reducers có xử lý action không
```

---

## 🔟 Useful Links

- [Redux Toolkit Documentation](https://redux-toolkit.js.org/)
- [React Redux Hooks](https://react-redux.js.org/api/hooks)
- [Axios Documentation](https://axios-http.com/)
- [TailwindCSS Documentation](https://tailwindcss.com/)

---

**Cập nhật**: 2026-05-12
