# 📁 Project Structure & File Tree

## Complete File Structure

```
frontend/
├── 📄 package.json                    # Project dependencies & scripts
├── 📄 README.md                       # Main documentation
├── 📄 GUIDE.md                        # Detailed Redux & Axios guide
├── 📄 INSTALLATION.md                 # Step-by-step installation
├── 📄 ARCHITECTURE.md                 # System architecture & data flow
├── 📄 FILE_STRUCTURE.md               # This file
│
├── 📄 tailwind.config.js              # TailwindCSS configuration
├── 📄 postcss.config.js               # PostCSS configuration
├── 📄 .env.example                    # Environment variables template
├── 📄 .gitignore                      # Git ignore rules
│
├── public/
│   └── 📄 index.html                  # HTML entry point
│
└── src/
    ├── 📄 index.js                    # React app entry point
    ├── 📄 index.css                   # Global styles & Tailwind
    ├── 📄 App.jsx                     # Main app component & routing
    │
    ├── components/
    │   ├── common/
    │   │   ├── 📄 Button.jsx          # Reusable button component
    │   │   ├── 📄 Input.jsx           # Reusable input component
    │   │   ├── 📄 Modal.jsx           # Reusable modal component
    │   │   ├── 📄 Alert.jsx           # Reusable alert component
    │   │   ├── 📄 Loading.jsx         # Loading spinner component
    │   │   └── 📄 index.js            # Exports for common components
    │   │
    │   ├── auth/
    │   │   ├── 📄 ForgotPasswordForm.jsx      # Step 1: Email input
    │   │   ├── 📄 VerifyOTPForm.jsx          # Step 2: OTP verification
    │   │   ├── 📄 ResetPasswordForm.jsx      # Step 3: Password reset
    │   │   ├── 📄 ForgotPasswordFlow.jsx     # Main flow manager
    │   │   └── 📄 index.js                   # Exports for auth components
    │   │
    │   └── profile/
    │       ├── 📄 ProfileCard.jsx            # Display profile info
    │       ├── 📄 ProfileForm.jsx            # Edit profile form
    │       ├── 📄 EditProfileModal.jsx       # Modal wrapper
    │       └── 📄 index.js                   # Exports for profile components
    │
    ├── pages/
    │   ├── 📄 ForgotPasswordPage.jsx  # Forgot password page
    │   └── 📄 ProfilePage.jsx         # Profile page
    │
    ├── redux/
    │   ├── slices/
    │   │   ├── 📄 authSlice.js        # Redux slice for auth
    │   │   │   ├── State: user, token, forgotPasswordStep, etc.
    │   │   │   ├── Actions: setForgotPasswordStep, logout, etc.
    │   │   │   └── Thunks: sendPasswordResetOTP, resetPasswordWithOTP
    │   │   │
    │   │   └── 📄 profileSlice.js     # Redux slice for profile
    │   │       ├── State: user, loading, error
    │   │       ├── Actions: setIsEditing, clearError
    │   │       └── Thunks: fetchProfile, updateProfile, updateName
    │   │
    │   └── 📄 store.js                # Redux store configuration
    │
    └── services/
        ├── 📄 api.js                  # Axios instance with interceptors
        │   ├── Request interceptor: Add token to headers
        │   └── Response interceptor: Handle 401 errors
        │
        ├── 📄 authAPI.js              # Auth API endpoints
        │   ├── sendPasswordResetOTP(email)
        │   ├── verifyPasswordResetOTP(userId, otp)
        │   ├── resetPasswordWithOTP(...)
        │   ├── login(email, password)
        │   └── register(...)
        │
        └── 📄 profileAPI.js           # Profile API endpoints
            ├── getProfile()
            ├── updateProfile(data)
            ├── updateName(fullName)
            ├── updatePhone(phone)
            ├── updateAddress(address)
            └── updateProfileImage(image)
```

---

## 📊 File Count Summary

| Folder | Files | Purpose |
|--------|-------|---------|
| components/common | 5 | Reusable UI components |
| components/auth | 4 | Forgot password flow |
| components/profile | 3 | Profile management |
| pages | 2 | Page components |
| redux/slices | 2 | Redux state management |
| services | 3 | API integration |
| root | 8 | Config & documentation |
| public | 1 | HTML template |
| **Total** | **31** | **Complete frontend** |

---

## 🔍 Key Files Explained

### Core Files

| File | Lines | Purpose |
|------|-------|---------|
| src/index.js | 15 | React app entry point |
| src/App.jsx | 35 | Routing & main layout |
| redux/store.js | 10 | Redux store setup |

### Redux Files

| File | Lines | Purpose |
|------|-------|---------|
| redux/slices/authSlice.js | 180+ | Auth state & thunks |
| redux/slices/profileSlice.js | 150+ | Profile state & thunks |

### Component Files

| File | Lines | Purpose |
|------|-------|---------|
| components/auth/ForgotPasswordFlow.jsx | 50 | Main flow controller |
| components/auth/ForgotPasswordForm.jsx | 80 | Email input form |
| components/auth/VerifyOTPForm.jsx | 100 | OTP verification |
| components/auth/ResetPasswordForm.jsx | 120 | Password reset form |
| components/profile/ProfileCard.jsx | 100 | Profile display |
| components/profile/ProfileForm.jsx | 150 | Profile edit form |

### Service Files

| File | Lines | Purpose |
|------|-------|---------|
| services/api.js | 35 | Axios configuration |
| services/authAPI.js | 50 | Auth endpoints |
| services/profileAPI.js | 45 | Profile endpoints |

---

## 🎯 Component Dependencies

### ForgotPassword Flow

```
ForgotPasswordFlow
├── ForgotPasswordForm
│   └── (Button, Input components)
├── VerifyOTPForm
│   └── (Button, Input components)
├── ResetPasswordForm
│   └── (Button, Input components)
└── Success Message
```

### Profile Page

```
ProfilePage
├── ProfileCard
│   └── (Button component)
└── EditProfileModal
    └── ProfileForm
        └── (Button, Input, Alert components)
```

---

## 🔄 Import/Export Patterns

### Barrel Exports (index.js files)

```javascript
// components/common/index.js
export { default as Button } from './Button';
export { default as Input } from './Input';
// ... etc

// Usage in other files:
import { Button, Input, Modal } from '../../components/common';
```

### Redux Hooks

```javascript
import { useDispatch, useSelector } from 'react-redux';
import { sendPasswordResetOTP } from '../../redux/slices/authSlice';

// In component:
const dispatch = useDispatch();
const { loading, error } = useSelector(state => state.auth);

dispatch(sendPasswordResetOTP(email));
```

### API Services

```javascript
import authAPI from '../../services/authAPI';

// In async thunk:
const response = await authAPI.sendPasswordResetOTP(email);
```

---

## 📝 File Naming Conventions

### Components (JSX)
- **PascalCase**: `Button.jsx`, `ProfileCard.jsx`
- **Descriptive**: Describe what component does
- **Functional**: Use functional components (hooks)

### Redux (JS)
- **camelCase**: `authSlice.js`, `store.js`
- **Slice pattern**: `{feature}Slice.js`
- **Services**: `api.js`, `authAPI.js`

### Folders
- **lowercase**: `components/`, `redux/`, `services/`
- **Descriptive**: `auth/`, `profile/`, `common/`
- **Feature-based**: Group by feature

---

## 🚀 Adding New Features

### Template for New Component

```javascript
// components/feature/MyComponent.jsx
import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Button, Input } from '../common';

/**
 * Description of component
 */
const MyComponent = () => {
  const dispatch = useDispatch();
  const state = useSelector(state => state.myFeature);
  
  return (
    <div>
      {/* JSX */}
    </div>
  );
};

export default MyComponent;
```

### Template for New Redux Slice

```javascript
// redux/slices/myFeatureSlice.js
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';

export const fetchMyData = createAsyncThunk(
  'myFeature/fetchMyData',
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get('/endpoint');
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message);
    }
  }
);

const initialState = {
  data: null,
  loading: false,
  error: null
};

const myFeatureSlice = createSlice({
  name: 'myFeature',
  initialState,
  extraReducers: (builder) => {
    builder
      .addCase(fetchMyData.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchMyData.fulfilled, (state, action) => {
        state.loading = false;
        state.data = action.payload;
      })
      .addCase(fetchMyData.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  }
});

export default myFeatureSlice.reducer;
```

### Template for New Page

```javascript
// pages/MyPage.jsx
import React, { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import MyComponent from '../components/feature/MyComponent';

const MyPage = () => {
  const dispatch = useDispatch();

  useEffect(() => {
    // Fetch data on page load
  }, [dispatch]);

  return (
    <div className="min-h-screen bg-gray-100 p-4">
      <MyComponent />
    </div>
  );
};

export default MyPage;
```

---

## 📦 Dependencies Map

```
frontend/
├── React (UI)
│   ├── react-dom (DOM rendering)
│   └── react-router-dom (Routing)
│
├── State Management (Redux)
│   ├── @reduxjs/toolkit (Redux Toolkit)
│   └── react-redux (React bindings)
│
├── HTTP Client (Axios)
│   └── axios (API calls)
│
└── Styling (TailwindCSS)
    ├── tailwindcss (CSS framework)
    ├── postcss (CSS processing)
    └── autoprefixer (Browser prefixes)
```

---

## 🔐 Security Files

- ✅ `.env.example` - Template for environment variables
- ✅ `.gitignore` - Prevents committing sensitive files
- ✅ `services/api.js` - Secure token handling
- ✅ `redux/slices/authSlice.js` - Token management

---

## 📚 Documentation Files

| File | Content |
|------|---------|
| README.md | Overview & features |
| GUIDE.md | Redux & Axios detailed guide |
| INSTALLATION.md | Setup & troubleshooting |
| ARCHITECTURE.md | System design & data flow |
| FILE_STRUCTURE.md | This file |

---

## ✅ Checklist for New Features

- [ ] Create component file (components/)
- [ ] Add Redux slice (redux/slices/)
- [ ] Add API service (services/)
- [ ] Update store.js if new slice
- [ ] Create page component (pages/)
- [ ] Update App.jsx routing
- [ ] Add export to index.js files
- [ ] Test component
- [ ] Update documentation

---

## 🎨 File Organization Best Practices

✅ **DO**:
- Keep files focused (single responsibility)
- Group related files together
- Use descriptive names
- Export barrel files (index.js)
- Keep components < 300 lines

❌ **DON'T**:
- Mix concerns in one file
- Use generic names (Component1.jsx)
- Create deeply nested folders (>3 levels)
- Have circular dependencies
- Create huge components

---

**Last Updated**: 2026-05-12
