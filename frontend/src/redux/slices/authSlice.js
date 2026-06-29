import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import authAPI from "../../services/authAPI"; // <-- Sá»­a import náº¿u cáº§n
import { createUserApi } from "../../util/api"; // giá»¯ náº¿u báº¡n váº«n dÃ¹ng file nÃ y

// ======================
// ASYNC THUNKS
// ======================

export const registerUser = createAsyncThunk(
  "auth/register",
  async (userData, { rejectWithValue }) => {
    try {
      const res = await authAPI.register(userData);

      const data = res?.data || res; // Má»™t sá»‘ API tráº£ vá» response.data

      console.log("ðŸ“¨ Cleaned Response:", data);

      return {
        errCode: data.errCode,
        message: data.message,
        expiresAt: data.expiresAt,
      };
    } catch (error) {
      const errorData = error.response?.data || error;

      return rejectWithValue({
        message:
          errorData.message || errorData.errMessage || "ÄÄƒng kÃ½ tháº¥t báº¡i",
      });
    }
  },
);

export const verifySignUpOTP = createAsyncThunk(
  "auth/verifySignUpOTP",
  async ({ email, code }, { rejectWithValue }) => {
    try {
      const res = await authAPI.verifySignUpOTP(email, code);
      const data = res?.data || res;
      if (data && data.errCode !== 0 && data.errCode !== undefined) {
        return rejectWithValue(data.message || "Xác thực OTP thất bại");
      }
      return data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "XÃ¡c thá»±c OTP tháº¥t báº¡i",
      );
    }
  },
);

export const resendSignUpOTP = createAsyncThunk(
  "auth/resendSignUpOTP",
  async (email, { rejectWithValue }) => {
    try {
      const res = await authAPI.resendSignUpOTP(email);
      const data = res?.data || res;
      if (data && data.errCode !== 0 && data.errCode !== undefined) {
        return rejectWithValue(data.message || "Gửi lại OTP thất bại");
      }
      return data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Gửi lại OTP thất bại",
      );
    }
  },
);

// Login, Forgot Password... 
export const login = createAsyncThunk(
  "auth/login",
  async ({ email, password }, { rejectWithValue }) => {
    try {
      const response = await authAPI.login(email, password);
      const data = response?.data || response;

      if (!data.token || !data.user) {
        return rejectWithValue(data.message || "Pháº£n há»“i tá»« mÃ¡y chá»§ khÃ´ng há»£p lá»‡");
      }

      const { token, user, redirectUrl } = data;

      localStorage.setItem("token", token);

      return { token, user, redirectUrl };
    } catch (error) {
      console.error("Login error:", error);
      const errorMessage =
        error.response?.data?.message ||
        error.message ||
        "Đăng nhập thất bại";
      return rejectWithValue(errorMessage);
    }
  },
);

export const googleLogin = createAsyncThunk(
  "auth/googleLogin",
  async (idToken, { rejectWithValue }) => {
    try {
      const response = await authAPI.googleLogin(idToken);
      const data = response?.data || response;

      if (!data.token || !data.user) {
        return rejectWithValue(data.message || "Invalid server response");
      }

      const { token, user, redirectUrl } = data;

      localStorage.setItem("token", token);

      return { token, user, redirectUrl };
    } catch (error) {
      console.error("Google login error:", error);
      const errorMessage =
        error.response?.data?.message ||
        error.message ||
        "Google login failed";
      return rejectWithValue(errorMessage);
    }
  },
);

// Forgot Password
export const sendPasswordResetOTP = createAsyncThunk(
  "auth/sendPasswordResetOTP",
  async (email, { rejectWithValue }) => {
    try {
      const data = await authAPI.sendPasswordResetOTP(email);

      return data?.data || data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || "CÃ³ lá»—i xáº£y ra");
    }
  },
);

// Verify OTP
export const verifyPasswordResetOTP = createAsyncThunk(
  "auth/verifyPasswordResetOTP",
  async ({ userId, otp }, { rejectWithValue }) => {
    try {
      const data = await authAPI.verifyPasswordResetOTP(userId, otp);
      const resData = data?.data || data;
      if (resData && resData.success === false) {
        return rejectWithValue(resData.message || "OTP không hợp lệ");
      }

      return {
        ...resData,
        otp,
      };
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "OTP khÃ´ng há»£p lá»‡",
      );
    }
  },
);

// Reset Password
export const resetPasswordWithOTP = createAsyncThunk(
  "auth/resetPasswordWithOTP",
  async (
    { userId, otp, newPassword, confirmPassword },
    { rejectWithValue },
  ) => {
    try {
      const data = await authAPI.resetPasswordWithOTP(
        userId,
        otp,
        newPassword,
        confirmPassword,
      );

      return data?.data || data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Äáº·t láº¡i máº­t kháº©u tháº¥t báº¡i",
      );
    }
  },
);

// Validate/Restore Auth State - gá»i khi app load
export const validateAuthState = createAsyncThunk(
  "auth/validateAuthState",
  async (_, { rejectWithValue }) => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        return null; // KhÃ´ng cÃ³ token, khÃ´ng cáº§n validate
      }

      // Fetch user profile tá»« API Ä‘á»ƒ validate token
      const response = await authAPI.validateToken();
      const data = response?.data || response;

      return data;
    } catch (error) {
      console.error("Token validation failed:", error);
      // Náº¿u lá»—i 401, xÃ³a token
      if (error.response?.status === 401) {
        localStorage.removeItem("token");
        localStorage.removeItem("refreshToken");
        localStorage.removeItem("user");
      }
      return rejectWithValue(
        error.response?.data?.message || "XÃ¡c thá»±c token tháº¥t báº¡i"
      );
    }
  },
);

// ======================
// INITIAL STATE
// ======================

// Helper function to safely get user from localStorage
const getUserFromLocalStorage = () => {
  try {
    const userStr = localStorage.getItem("user");
    return userStr ? JSON.parse(userStr) : null;
  } catch (error) {
    console.error("Error parsing user from localStorage:", error);
    return null;
  }
};

const initialState = {
  user: getUserFromLocalStorage(),
  token: localStorage.getItem("token"),
  refreshToken: localStorage.getItem("refreshToken"),
  isAuthenticated: !!localStorage.getItem("token"),

  loading: false,
  error: null,
  successMessage: null,

  // Register specific
  registerSuccess: false,
  registeredEmail: null,

  // Forgot password states
  forgotPasswordStep: "email",
  forgotPasswordEmail: localStorage.getItem("forgotPasswordEmail") || "",
  forgotPasswordUserId: localStorage.getItem("forgotPasswordUserId") || null,
  forgotPasswordOTP: localStorage.getItem("forgotPasswordOTP") || "",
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

    resetRegisterState: (state) => {
      state.registerSuccess = false;
      state.registeredEmail = null;
      state.error = null;
    },

    setForgotPasswordStep: (state, action) => {
      state.forgotPasswordStep = action.payload;
    },

    setForgotPasswordEmail: (state, action) => {
      state.forgotPasswordEmail = action.payload;
    },

    resetForgotPassword: (state) => {
      state.forgotPasswordStep = "email";
      state.forgotPasswordEmail = "";
      state.forgotPasswordUserId = null;
      state.forgotPasswordOTP = "";
      state.error = null;
      state.successMessage = null;

      localStorage.removeItem("forgotPasswordEmail");
      localStorage.removeItem("forgotPasswordUserId");
      localStorage.removeItem("forgotPasswordOTP");
      localStorage.removeItem("otpExpiresAt");
    },

    logout: (state) => {
      state.user = null;
      state.token = null;
      state.refreshToken = null;
      state.isAuthenticated = false;
      state.registerSuccess = false;
      state.registeredEmail = null;

      localStorage.removeItem("token");
      localStorage.removeItem("refreshToken");
      localStorage.removeItem("user");
    },

    setUserBanned: (state, action) => {
      // action.payload: { isBanned: true|false }
      if (state.user) {
        state.user = { ...state.user, isBanned: action.payload.isBanned };
        localStorage.setItem("user", JSON.stringify(state.user));
      }
    },
  },

  extraReducers: (builder) => {
    builder
      // ==================== REGISTER ====================
      // ==================== REGISTER ====================
      .addCase(registerUser.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.registerSuccess = false;
      })

      .addCase(registerUser.fulfilled, (state, action) => {
        state.loading = false;

        const payload = action.payload;

        if (payload?.errCode === 0 || payload?.errCode === "0") {
          state.registerSuccess = true;
          state.registeredEmail = action.meta.arg.email;
          state.error = null;
          state.successMessage = payload.message || "Đăng ký thành công!";
          if (payload.expiresAt) {
            localStorage.setItem("otpExpiresAt", payload.expiresAt);
          }
        } else {
          state.registerSuccess = false;
          state.error = payload?.message || "Ä Äƒng kÃ½ tháº¥t báº¡i";
        }
      })

      .addCase(registerUser.rejected, (state, action) => {
        state.loading = false;
        state.registerSuccess = false;
        state.error = action.payload?.message || "CÃ³ lá»—i xáº£y ra khi Ä‘Äƒng kÃ½";
      });

    // ==================== VERIFY SIGN UP OTP ====================
    builder
      .addCase(verifySignUpOTP.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(verifySignUpOTP.fulfilled, (state, action) => {
        state.loading = false;
        state.successMessage = action.payload.message || "XÃ¡c thá»±c thÃ nh cÃ´ng";
        // CÃ³ thá»ƒ set user hoáº·c redirect á»Ÿ component
      })
      .addCase(verifySignUpOTP.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // ==================== RESEND SIGN UP OTP ====================
    builder
      .addCase(resendSignUpOTP.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(resendSignUpOTP.fulfilled, (state, action) => {
        state.loading = false;
        state.successMessage = action.payload.message || "Gửi lại OTP thành công";
        if (action.payload.expiresAt) {
          localStorage.setItem("otpExpiresAt", action.payload.expiresAt);
        }
      })
      .addCase(resendSignUpOTP.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // ==================== LOGIN ====================
    builder
      .addCase(login.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.isAuthenticated = true;
        state.successMessage = "ÄÄƒng nháº­p thÃ nh cÃ´ng";
        // Save user to localStorage to persist across page refresh
        localStorage.setItem("user", JSON.stringify(action.payload.user));
      })
      .addCase(login.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // ==================== GOOGLE LOGIN ====================
    builder
      .addCase(googleLogin.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(googleLogin.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.isAuthenticated = true;
        state.successMessage = "Đăng nhập thành công";
        localStorage.setItem("user", JSON.stringify(action.payload.user));
      })
      .addCase(googleLogin.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // SEND OTP
    builder
      .addCase(sendPasswordResetOTP.pending, (state) => {
        state.loading = true;
        state.error = null;
      })

      .addCase(sendPasswordResetOTP.fulfilled, (state, action) => {
        state.loading = false;
        state.forgotPasswordStep = "otp";
        state.forgotPasswordUserId = action.payload.userId;
        state.forgotPasswordEmail = action.meta.arg;
        state.successMessage = action.payload.message;

        localStorage.setItem("forgotPasswordUserId", action.payload.userId);
        localStorage.setItem("forgotPasswordEmail", action.meta.arg);
        if (action.payload.expiresAt) {
          localStorage.setItem("otpExpiresAt", action.payload.expiresAt);
        }
      })

      .addCase(sendPasswordResetOTP.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // VERIFY OTP
    builder
      .addCase(verifyPasswordResetOTP.pending, (state) => {
        state.loading = true;
        state.error = null;
      })

      .addCase(verifyPasswordResetOTP.fulfilled, (state, action) => {
        state.loading = false;
        state.forgotPasswordStep = "password";
        state.forgotPasswordOTP = action.payload.otp;
        state.successMessage = action.payload.message;

        localStorage.setItem("forgotPasswordOTP", action.payload.otp);
      })

      .addCase(verifyPasswordResetOTP.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // RESET PASSWORD
    builder
      .addCase(resetPasswordWithOTP.pending, (state) => {
        state.loading = true;
        state.error = null;
      })

      .addCase(resetPasswordWithOTP.fulfilled, (state, action) => {
        state.loading = false;
        state.forgotPasswordStep = "success";
        state.successMessage = action.payload.message;

        localStorage.removeItem("forgotPasswordEmail");
        localStorage.removeItem("forgotPasswordUserId");
        localStorage.removeItem("forgotPasswordOTP");
        localStorage.removeItem("otpExpiresAt");
      })

      .addCase(resetPasswordWithOTP.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });

    // VALIDATE AUTH STATE
    builder
      .addCase(validateAuthState.pending, (state) => {
        state.loading = true;
      })
      .addCase(validateAuthState.fulfilled, (state, action) => {
        state.loading = false;
        if (action.payload) {
          const userData = action.payload.data || action.payload;
          state.user = userData;
          state.isAuthenticated = true;
          localStorage.setItem("user", JSON.stringify(userData));
        }
      })
      .addCase(validateAuthState.rejected, (state) => {
        state.loading = false;
        state.user = null;
        state.token = null;
        state.refreshToken = null;
        state.isAuthenticated = false;
      });
  },
});

export const {
  clearError,
  clearSuccessMessage,
  resetRegisterState,
  setForgotPasswordStep,
  setForgotPasswordEmail,
  resetForgotPassword,
  logout,
  setUserBanned,
} = authSlice.actions;

export default authSlice.reducer;


