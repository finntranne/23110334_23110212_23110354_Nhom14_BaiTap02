import {
  createSlice,
  createAsyncThunk,
} from "@reduxjs/toolkit";

import authAPI from "../../services/authAPI";

// ======================
// ASYNC THUNKS
// ======================

// Login
export const login = createAsyncThunk(
  "auth/login",
  async ({ email, password }, { rejectWithValue }) => {
    try {
      const data = await authAPI.login(
        email,
        password
      );

      const {
        token,
        refreshToken,
        user,
      } = data.data;

      localStorage.setItem("token", token);

      if (refreshToken) {
        localStorage.setItem(
          "refreshToken",
          refreshToken
        );
      }

      return {
        token,
        refreshToken,
        user,
      };
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message ||
          "Đăng nhập thất bại"
      );
    }
  }
);

// Forgot Password
export const sendPasswordResetOTP =
  createAsyncThunk(
    "auth/sendPasswordResetOTP",
    async (email, { rejectWithValue }) => {
      try {
        const data =
          await authAPI.sendPasswordResetOTP(
            email
          );

        return data;
      } catch (error) {
        return rejectWithValue(
          error.response?.data?.message ||
            "Có lỗi xảy ra"
        );
      }
    }
  );

// Verify OTP
export const verifyPasswordResetOTP =
  createAsyncThunk(
    "auth/verifyPasswordResetOTP",
    async (
      { userId, otp },
      { rejectWithValue }
    ) => {
      try {
        const data =
          await authAPI.verifyPasswordResetOTP(
            userId,
            otp
          );

        return {
          ...data,
          otp,
        };
      } catch (error) {
        return rejectWithValue(
          error.response?.data?.message ||
            "OTP không hợp lệ"
        );
      }
    }
  );

// Reset Password
export const resetPasswordWithOTP =
  createAsyncThunk(
    "auth/resetPasswordWithOTP",
    async (
      {
        userId,
        otp,
        newPassword,
        confirmPassword,
      },
      { rejectWithValue }
    ) => {
      try {
        const data =
          await authAPI.resetPasswordWithOTP(
            userId,
            otp,
            newPassword,
            confirmPassword
          );

        return data;
      } catch (error) {
        return rejectWithValue(
          error.response?.data?.message ||
            "Đặt lại mật khẩu thất bại"
        );
      }
    }
  );

// ======================
// INITIAL STATE
// ======================

const initialState = {
  user: null,
  token: localStorage.getItem("token"),
  refreshToken:
    localStorage.getItem("refreshToken"),

  isAuthenticated:
    !!localStorage.getItem("token"),

  loading: false,
  error: null,
  successMessage: null,

  // Forgot password states
  forgotPasswordStep: "email",
  forgotPasswordEmail: "",
  forgotPasswordUserId: null,
  forgotPasswordOTP: "",
};

// ======================
// SLICE
// ======================

const authSlice = createSlice({
  name: "auth",
  initialState,

  reducers: {
    clearError: (state) => {
      state.error = null;
    },

    clearSuccessMessage: (state) => {
      state.successMessage = null;
    },

    setForgotPasswordStep: (
      state,
      action
    ) => {
      state.forgotPasswordStep =
        action.payload;
    },

    setForgotPasswordEmail: (
      state,
      action
    ) => {
      state.forgotPasswordEmail =
        action.payload;
    },

    resetForgotPassword: (state) => {
      state.forgotPasswordStep = "email";
      state.forgotPasswordEmail = "";
      state.forgotPasswordUserId = null;
      state.forgotPasswordOTP = "";
      state.error = null;
      state.successMessage = null;
    },

    logout: (state) => {
      state.user = null;
      state.token = null;
      state.refreshToken = null;
      state.isAuthenticated = false;

      localStorage.removeItem("token");
      localStorage.removeItem(
        "refreshToken"
      );
    },
  },

  extraReducers: (builder) => {
    // LOGIN
    builder
      .addCase(login.pending, (state) => {
        state.loading = true;
        state.error = null;
      })

      .addCase(
        login.fulfilled,
        (state, action) => {
          state.loading = false;

          state.user =
            action.payload.user;

          state.token =
            action.payload.token;

          state.refreshToken =
            action.payload.refreshToken;

          state.isAuthenticated = true;

          state.successMessage =
            "Đăng nhập thành công";
        }
      )

      .addCase(
        login.rejected,
        (state, action) => {
          state.loading = false;
          state.error = action.payload;
        }
      );

    // SEND OTP
    builder
      .addCase(
        sendPasswordResetOTP.pending,
        (state) => {
          state.loading = true;
          state.error = null;
        }
      )

      .addCase(
        sendPasswordResetOTP.fulfilled,
        (state, action) => {
          state.loading = false;

          state.forgotPasswordStep =
            "otp";

          state.forgotPasswordUserId =
            action.payload.userId;

          state.successMessage =
            action.payload.message;
        }
      )

      .addCase(
        sendPasswordResetOTP.rejected,
        (state, action) => {
          state.loading = false;
          state.error = action.payload;
        }
      );

    // VERIFY OTP
    builder
      .addCase(
        verifyPasswordResetOTP.pending,
        (state) => {
          state.loading = true;
          state.error = null;
        }
      )

      .addCase(
        verifyPasswordResetOTP.fulfilled,
        (state, action) => {
          state.loading = false;

          state.forgotPasswordStep =
            "password";

          state.forgotPasswordOTP =
            action.payload.otp;

          state.successMessage =
            action.payload.message;
        }
      )

      .addCase(
        verifyPasswordResetOTP.rejected,
        (state, action) => {
          state.loading = false;
          state.error = action.payload;
        }
      );

    // RESET PASSWORD
    builder
      .addCase(
        resetPasswordWithOTP.pending,
        (state) => {
          state.loading = true;
          state.error = null;
        }
      )

      .addCase(
        resetPasswordWithOTP.fulfilled,
        (state, action) => {
          state.loading = false;

          state.forgotPasswordStep =
            "success";

          state.successMessage =
            action.payload.message;
        }
      )

      .addCase(
        resetPasswordWithOTP.rejected,
        (state, action) => {
          state.loading = false;
          state.error = action.payload;
        }
      );
  },
});

export const {
  clearError,
  clearSuccessMessage,
  setForgotPasswordStep,
  setForgotPasswordEmail,
  resetForgotPassword,
  logout,
} = authSlice.actions;

export default authSlice.reducer;