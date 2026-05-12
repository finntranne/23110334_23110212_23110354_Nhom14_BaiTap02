import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import authAPI from '../../services/authAPI';

// Async thunks
export const sendPasswordResetOTP = createAsyncThunk(
  'auth/sendPasswordResetOTP',
  async (email, { rejectWithValue }) => {
    try {
      const response = await authAPI.sendPasswordResetOTP(email);
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || 'Có lỗi xảy ra'
      );
    }
  }
);

export const verifyPasswordResetOTP = createAsyncThunk(
  'auth/verifyPasswordResetOTP',
  async ({ userId, otp }, { rejectWithValue }) => {
    try {
      const response = await authAPI.verifyPasswordResetOTP(userId, otp);
      return { ...response.data, otp };
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || 'OTP không hợp lệ'
      );
    }
  }
);

export const resetPasswordWithOTP = createAsyncThunk(
  'auth/resetPasswordWithOTP',
  async ({ userId, otp, newPassword, confirmPassword }, { rejectWithValue }) => {
    try {
      const response = await authAPI.resetPasswordWithOTP(
        userId,
        otp,
        newPassword,
        confirmPassword
      );
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || 'Đặt lại mật khẩu thất bại'
      );
    }
  }
);

export const login = createAsyncThunk(
  'auth/login',
  async ({ email, password }, { rejectWithValue }) => {
    try {
      const response = await authAPI.login(email, password);
      const { token, refreshToken, user } = response.data.data;
      
      // Lưu token vào localStorage
      localStorage.setItem('token', token);
      localStorage.setItem('refreshToken', refreshToken);
      
      return { token, refreshToken, user };
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || 'Đăng nhập thất bại'
      );
    }
  }
);

const initialState = {
  user: null,
  token: localStorage.getItem('token'),
  refreshToken: localStorage.getItem('refreshToken'),
  isAuthenticated: !!localStorage.getItem('token'),
  
  // Forgot Password states
  forgotPasswordStep: 'email', // 'email' | 'otp' | 'password' | 'success'
  forgotPasswordEmail: '',
  forgotPasswordUserId: null,
  forgotPasswordOTP: '',
  
  loading: false,
  error: null,
  successMessage: null
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setForgotPasswordStep: (state, action) => {
      state.forgotPasswordStep = action.payload;
    },
    setForgotPasswordEmail: (state, action) => {
      state.forgotPasswordEmail = action.payload;
    },
    setForgotPasswordUserId: (state, action) => {
      state.forgotPasswordUserId = action.payload;
    },
    setForgotPasswordOTP: (state, action) => {
      state.forgotPasswordOTP = action.payload;
    },
    clearError: (state) => {
      state.error = null;
    },
    clearSuccessMessage: (state) => {
      state.successMessage = null;
    },
    resetForgotPassword: (state) => {
      state.forgotPasswordStep = 'email';
      state.forgotPasswordEmail = '';
      state.forgotPasswordUserId = null;
      state.forgotPasswordOTP = '';
      state.error = null;
      state.successMessage = null;
    },
    logout: (state) => {
      state.user = null;
      state.token = null;
      state.refreshToken = null;
      state.isAuthenticated = false;
      localStorage.removeItem('token');
      localStorage.removeItem('refreshToken');
    }
  },
  extraReducers: (builder) => {
    // Send Password Reset OTP
    builder
      .addCase(sendPasswordResetOTP.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(sendPasswordResetOTP.fulfilled, (state, action) => {
        state.loading = false;
        state.forgotPasswordStep = 'otp';
        state.forgotPasswordUserId = action.payload.userId;
        state.successMessage = action.payload.message;
      })
      .addCase(sendPasswordResetOTP.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // Verify Password Reset OTP
    builder
      .addCase(verifyPasswordResetOTP.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(verifyPasswordResetOTP.fulfilled, (state, action) => {
        state.loading = false;
        state.forgotPasswordStep = 'password';
        // Lưu OTP vào state để không cần nhập lại
        state.forgotPasswordOTP = action.payload.otp;
        state.successMessage = action.payload.message;
      })
      .addCase(verifyPasswordResetOTP.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // Reset Password with OTP
    builder
      .addCase(resetPasswordWithOTP.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(resetPasswordWithOTP.fulfilled, (state, action) => {
        state.loading = false;
        state.forgotPasswordStep = 'success';
        state.successMessage = action.payload.message;
      })
      .addCase(resetPasswordWithOTP.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // Login
    builder
      .addCase(login.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.refreshToken = action.payload.refreshToken;
        state.isAuthenticated = true;
        state.successMessage = 'Đăng nhập thành công';
      })
      .addCase(login.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  }
});

export const {
  setForgotPasswordStep,
  setForgotPasswordEmail,
  setForgotPasswordUserId,
  setForgotPasswordOTP,
  clearError,
  clearSuccessMessage,
  resetForgotPassword,
  logout
} = authSlice.actions;

export default authSlice.reducer;
