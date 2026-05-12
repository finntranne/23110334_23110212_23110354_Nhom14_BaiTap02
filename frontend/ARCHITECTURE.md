# 🏗️ Kiến trúc Frontend Learning API

## 📐 Tổng quan kiến trúc

```
┌─────────────────────────────────────────────────────────────┐
│                    React Application                        │
│  ┌──────────────────────────────────────────────────────┐   │
│  │              App Component (Routing)                 │   │
│  │  - Routes: /forgot-password, /profile, /            │   │
│  └──────────────────────────────────────────────────────┘   │
│                          ↑                                   │
│  ┌──────────────────────────────────────────────────────┐   │
│  │              Redux Store & Slices                    │   │
│  │  - authSlice.js: Auth state & actions              │   │
│  │  - profileSlice.js: Profile state & actions        │   │
│  └──────────────────────────────────────────────────────┘   │
│                          ↑                                   │
│  ┌──────────────────────────────────────────────────────┐   │
│  │           Components Layer                           │   │
│  │  - Common: Button, Input, Modal, Alert, Loading     │   │
│  │  - Auth: ForgotPassword flow                        │   │
│  │  - Profile: ProfileCard, Form, Modal               │   │
│  └──────────────────────────────────────────────────────┘   │
│                          ↑                                   │
│  ┌──────────────────────────────────────────────────────┐   │
│  │           Services Layer (Axios)                     │   │
│  │  - api.js: Axios client with interceptors           │   │
│  │  - authAPI.js: Auth endpoints                       │   │
│  │  - profileAPI.js: Profile endpoints                 │   │
│  └──────────────────────────────────────────────────────┘   │
│                          ↑                                   │
└─────────────────────────────────────────────────────────────┘
                            ↓
                  Backend API Server
              (http://localhost:5000/api)
```

---

## 🔄 Data Flow (Redux Cycle)

### 1️⃣ User Interaction
```
User clicks "Gửi OTP" button
    ↓
handleSubmit() called
    ↓
```

### 2️⃣ Dispatch Action
```
dispatch(sendPasswordResetOTP(email))
    ↓
Redux action payload: { email: "user@example.com" }
    ↓
```

### 3️⃣ Async Thunk
```
createAsyncThunk starts:
  1. Set loading = true
  2. Call API: authAPI.sendPasswordResetOTP(email)
  3. If success: return data
  4. If error: return error message
    ↓
```

### 4️⃣ API Call
```
Axios request to:
POST /api/auth/forgot-password
{
  "email": "user@example.com"
}
    ↓
Backend processes request
    ↓
Returns: {
  "success": true,
  "message": "OTP sent",
  "userId": 1
}
    ↓
```

### 5️⃣ Update Redux State
```
createAsyncThunk.fulfilled:
  - Set loading = false
  - Update forgotPasswordUserId
  - Set forgotPasswordStep = 'otp'
  - Set successMessage
    ↓
```

### 6️⃣ Re-render Component
```
useSelector hooks detect state change
    ↓
Component re-renders with new state
    ↓
UI updates:
  - Hide form
  - Show OTP input
  - Display success message
    ↓
```

---

## 📦 Component Structure

### Common Components
```
common/
├── Button.jsx
│   ├── Props: variant, size, isLoading, onClick
│   ├── Variants: primary, secondary, danger, success, outline
│   └── Features: Loading spinner, disabled state
├── Input.jsx
│   ├── Props: label, type, error, required
│   └── Features: Error display, validation message
├── Modal.jsx
│   ├── Props: isOpen, onClose, title, size
│   └── Features: Backdrop, Close button
├── Alert.jsx
│   ├── Props: type, message, onClose, autoClose
│   └── Features: Auto-dismiss, Icons
└── Loading.jsx
    ├── Props: size, fullScreen
    └── Features: Spinner animation
```

### Auth Components
```
auth/
├── ForgotPasswordFlow.jsx (Main container)
│   └── Manages steps: email → otp → password → success
├── ForgotPasswordForm.jsx
│   └── Step 1: Email input & validation
├── VerifyOTPForm.jsx
│   └── Step 2: OTP input (6 digits)
├── ResetPasswordForm.jsx
│   └── Step 3: New password with validation
└── ForgotPasswordFlow manages state transition
```

### Profile Components
```
profile/
├── ProfileCard.jsx
│   ├── Display user info
│   └── "Edit" button triggers modal
├── ProfileForm.jsx
│   ├── Form for editing profile
│   └── Validation & submit
└── EditProfileModal.jsx
    └── Modal wrapper for ProfileForm
```

---

## 🔐 Authentication Flow

```
┌─────────────────────┐
│   User Login API    │
│ (handled elsewhere) │
└────────┬────────────┘
         │
         ↓
┌─────────────────────────────────────────┐
│ Token received & stored in localStorage │
│ { token, refreshToken, user }           │
└────────┬────────────────────────────────┘
         │
         ↓
┌──────────────────────────────────────────┐
│ API Interceptor:                         │
│ 1. Add token to request headers          │
│ 2. Authorization: Bearer {token}         │
└────────┬─────────────────────────────────┘
         │
         ↓
┌──────────────────────────────────────────┐
│ Protected Request Sent                   │
│ GET /api/profile                         │
└────────┬─────────────────────────────────┘
         │
         ↓
┌──────────────────────────────────────────┐
│ Response Interceptor:                    │
│ 1. If 401 (Unauthorized):               │
│    - Remove token                        │
│    - Redirect to login                   │
│ 2. If 200: Continue                     │
└─────────────────────────────────────────┘
```

---

## 🎯 Redux Slices Structure

### authSlice.js

```javascript
state = {
  // Auth info
  user: null,
  token: null,
  refreshToken: null,
  isAuthenticated: false,
  
  // Forgot Password flow
  forgotPasswordStep: 'email',  // email|otp|password|success
  forgotPasswordEmail: '',
  forgotPasswordUserId: null,
  
  // UI States
  loading: false,
  error: null,
  successMessage: null
}

actions = {
  // Forgot Password actions
  setForgotPasswordStep(step)
  setForgotPasswordEmail(email)
  setForgotPasswordUserId(userId)
  resetForgotPassword()
  
  // General actions
  clearError()
  clearSuccessMessage()
  logout()
  
  // Async thunks
  sendPasswordResetOTP(email) → async
  verifyPasswordResetOTP(userId, otp) → async
  resetPasswordWithOTP(...) → async
  login(email, password) → async
}
```

### profileSlice.js

```javascript
state = {
  user: null,
  loading: false,
  error: null,
  successMessage: null,
  isEditing: false
}

actions = {
  setIsEditing(boolean)
  clearError()
  clearSuccessMessage()
  
  // Async thunks
  fetchProfile() → async
  updateProfile(data) → async
  updateName(name) → async
  updatePhone(phone) → async
  updateAddress(address) → async
}
```

---

## 🔌 API Integration Points

### Axios Interceptors

```
Request Interceptor:
  Add Authorization header
    ↓
  Add token to every request
    ↓
  Add default headers (Content-Type)
    ↓
  Send request
    
Response Interceptor:
  Check status code
    ↓
  If 401: Remove token & redirect
    ↓
  If 200-299: Return data
    ↓
  If 4xx-5xx: Return error
```

### API Service Pattern

```javascript
// authAPI.js
export const authAPI = {
  // Each method returns: Promise<AxiosResponse>
  sendPasswordResetOTP(email),
  verifyPasswordResetOTP(userId, otp),
  resetPasswordWithOTP(...),
  login(email, password),
  register(...)
}

// Called from Redux thunks:
try {
  const response = await authAPI.sendPasswordResetOTP(email);
  return response.data;
} catch (error) {
  return rejectWithValue(error.response?.data?.message);
}
```

---

## 📊 Component Lifecycle

### ForgotPassword Flow

```
Component Mount
    ↓
User enters email → ForgotPasswordForm
    ↓
Click "Gửi OTP"
    ↓
dispatch(sendPasswordResetOTP)
    ↓
API call to /api/auth/forgot-password
    ↓
Success: Step changes to 'otp'
    ↓
VerifyOTPForm renders
    ↓
User enters OTP
    ↓
Click "Xác minh"
    ↓
dispatch(verifyPasswordResetOTP)
    ↓
API call to /api/auth/verify-otp
    ↓
Success: Step changes to 'password'
    ↓
ResetPasswordForm renders
    ↓
User enters new password
    ↓
Click "Đặt lại"
    ↓
dispatch(resetPasswordWithOTP)
    ↓
API call to /api/auth/reset-password
    ↓
Success: Step changes to 'success'
    ↓
Success message displays
    ↓
User can redirect to login
```

### Profile Page Lifecycle

```
Page Mount
    ↓
Component renders
    ↓
useEffect: dispatch(fetchProfile)
    ↓
API call: GET /api/profile
    ↓
Response: User data loaded
    ↓
ProfileCard renders with data
    ↓
User clicks "Chỉnh sửa"
    ↓
dispatch(setIsEditing(true))
    ↓
EditProfileModal opens
    ↓
ProfileForm renders
    ↓
User updates fields
    ↓
User clicks "Lưu thay đổi"
    ↓
dispatch(updateProfile(formData))
    ↓
API call: PUT /api/profile
    ↓
Success: User data updated
    ↓
Modal closes
    ↓
ProfileCard refreshes with new data
```

---

## 🎨 Styling & TailwindCSS

```
├── Global Styles
│   └── index.css (Tailwind directives)
│
├── Component Styles
│   └── Inline TailwindCSS classes
│
└── Configuration
    ├── tailwind.config.js (Colors, fonts)
    └── postcss.config.js (Processing)
```

---

## 🚀 Performance Considerations

### Bundle Size Optimization
- Tree-shaking unused code
- Code splitting with React.lazy()
- PurgeCSS removes unused TailwindCSS

### Runtime Performance
- useSelector memoization
- useCallback for event handlers
- Avoid unnecessary re-renders
- Debounce/throttle rapid API calls

### Caching Strategies
- localStorage for tokens
- Redux for state caching
- HTTP caching with axios

---

## 🔄 Error Handling Strategy

```
Level 1: Input Validation
  ↓ (Client-side validation failed)
  ↓ Show error in component
  ↓
Level 2: API Request
  ↓ (Request failed)
  ↓ Axios interceptor catch
  ↓ Return rejection
  ↓
Level 3: Redux Thunk
  ↓ (Thunk rejected)
  ↓ rejectWithValue(error message)
  ↓
Level 4: Redux State
  ↓ (Reducer handles rejected)
  ↓ Set error state
  ↓
Level 5: Component Display
  ↓ (Component reads error state)
  ↓ Show Alert component
```

---

## 🧩 Integration Checklist

- ✅ Redux store configured
- ✅ Axios client with interceptors
- ✅ API services created
- ✅ Redux thunks for async calls
- ✅ React components with hooks
- ✅ Error handling throughout
- ✅ Loading states implemented
- ✅ Validation logic added
- ✅ TailwindCSS styling applied
- ✅ Responsive design

---

## 📈 Scaling Considerations

**For larger applications**:

1. **Code Splitting**
   - Separate chunks per route
   - Lazy load components

2. **State Management**
   - Consider Redux Persist
   - Normalize data structure
   - Use selectors with reselect

3. **API Management**
   - RTK Query instead of axios
   - Automatic caching & sync
   - Optimistic updates

4. **UI Components**
   - Use UI library (Material-UI, Chakra)
   - Create component library
   - Storybook for documentation

5. **Testing**
   - Unit tests (Jest)
   - Integration tests (Testing Library)
   - E2E tests (Cypress, Playwright)

---

## 🔗 Related Documentation

- [Redux Architecture Guide](./GUIDE.md)
- [Installation Guide](./INSTALLATION.md)
- [README](./README.md)

---

**Cập nhật**: 2026-05-12
