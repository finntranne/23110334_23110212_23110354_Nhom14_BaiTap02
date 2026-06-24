import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { FcGoogle } from "react-icons/fc";

import { EyeIcon, EyeOffIcon } from "../components/ui/auth/icons";
import { InputField } from "../components/ui/auth/input";
import { PasswordStrength } from "../components/ui/auth/password-strength";
import { baseButtonClass } from "../components/ui/auth/button";

import {
  registerUser,
  googleLogin,
  clearError,
  resetRegisterState,
} from "../redux/slices/authSlice";

const RegisterPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  // Redux state
  const { loading, error, registerSuccess } = useSelector(
    (state) => state.auth,
  );

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [errors, setErrors] = useState({});
  const [showPwd, setShowPwd] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  // Xóa lỗi khi người dùng gõ
  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));

    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }

    if (error) {
      dispatch(clearError());
    }
  };

  const validate = () => {
    const errs = {};

    if (!form.fullName.trim()) {
      errs.fullName = "Full name is required";
    }

    if (!form.email.trim()) {
      errs.email = "Email is required";
    } else if (!/\S+@\S+\.\S+/.test(form.email)) {
      errs.email = "Invalid email address";
    }

    if (!form.password) {
      errs.password = "Password is required";
    } else if (form.password.length < 8) {
      errs.password = "Password must be at least 8 characters";
    }

    if (form.confirmPassword !== form.password) {
      errs.confirmPassword = "Confirm Password does not match";
    }

    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    dispatch(
      registerUser({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        password: form.password,
      }),
    );
  };

  // Xử lý sau khi đăng ký thành công
  useEffect(() => {
    if (registerSuccess) {
      const emailToSave = form.email.trim(); // Lưu giá trị trước khi reset

      if (emailToSave) {
        localStorage.setItem("email", emailToSave);
      }

      // Reset form
      setForm({
        fullName: "",
        email: "",
        password: "",
        confirmPassword: "",
      });
      setErrors({});

      navigate("/register/verify-otp");
    }
  }, [registerSuccess, navigate, form.email]);

  // Cleanup khi component unmount
  useEffect(() => {
    return () => {
      dispatch(resetRegisterState());
    };
  }, [dispatch]);

  const handleGoogleCallback = async (response) => {
    const resultAction = await dispatch(googleLogin(response.credential));
    if (googleLogin.fulfilled.match(resultAction)) {
      const redirectUrl = resultAction.payload.redirectUrl || "/";
      navigate(redirectUrl);
    }
  };

  useEffect(() => {
    const scriptId = "google-jssdk";
    let script = document.getElementById(scriptId);

    const initializeGoogle = () => {
      if (window.google) {
        window.google.accounts.id.initialize({
          client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID || "YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com",
          callback: handleGoogleCallback,
        });

        const btnElement = document.getElementById("google-signin-btn");
        if (btnElement) {
          window.google.accounts.id.renderButton(
            btnElement,
            {
              theme: "outline",
              size: "large",
              width: 420,
              text: "signin_with",
              shape: "rectangular"
            }
          );
        }
      }
    };

    if (!script) {
      script = document.createElement("script");
      script.id = scriptId;
      script.src = "https://accounts.google.com/gsi/client";
      script.async = true;
      script.defer = true;
      document.body.appendChild(script);
      script.onload = initializeGoogle;
    } else {
      initializeGoogle();
    }
  }, [dispatch, navigate]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#eef2f9] px-4 py-5">
      <div className="w-full max-w-[500px] rounded-[32px] bg-white px-10 pt-10 pb-9 text-left shadow-[0_2px_16px_rgba(0,0,0,0.06)]">
        {/* Header */}
        <p className="mb-1 text-left text-[18px] font-bold uppercase tracking-[5px] text-blue-600">
          Create Account
        </p>

        <h1 className="mt-[10px] mb-[10px] font-bold text-left text-[2rem] leading-none text-slate-900">
          Start learning today
        </h1>

        <p className="mb-7 text-left text-[16px] leading-[1.6] text-gray-500">
          Create your account to save progress and access premium courses.
        </p>

        <form onSubmit={handleSubmit} className="text-left">
          {/* API Error */}
          {error && (
            <p className="mb-4 text-sm text-red-500 font-medium">{error}</p>
          )}

          <InputField
            id="fullName"
            label="Full Name"
            placeholder="Nguyen Van A"
            value={form.fullName}
            onChange={handleChange("fullName")}
            error={errors.fullName}
          />

          <InputField
            id="email"
            type="email"
            label="Email"
            placeholder="name@example.com"
            value={form.email}
            onChange={handleChange("email")}
            error={errors.email}
          />

          {/* Password */}
          <div className="mb-5">
            <label className="mb-[6px] block text-[14px] font-bold text-slate-900">
              Password
            </label>
            <div className="relative">
              <input
                type={showPwd ? "text" : "password"}
                placeholder="Create a password"
                value={form.password}
                onChange={handleChange("password")}
                className={`block h-[40px] w-full rounded-[14px] border-[1.5px] pl-4 pr-[44px] text-[15px] outline-none transition-all
                  ${errors.password ? "border-red-500" : "border-slate-200 focus:border-blue-500"}`}
              />
              <button
                type="button"
                onClick={() => setShowPwd(!showPwd)}
                className="absolute right-[14px] top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                {showPwd ? <EyeOffIcon /> : <EyeIcon />}
              </button>
            </div>
            {errors.password && (
              <p className="mt-[5px] text-[12px] text-red-500">
                {errors.password}
              </p>
            )}
            <PasswordStrength password={form.password} />
          </div>

          {/* Confirm Password */}
          <InputField
            id="confirmPassword"
            label="Confirm Password"
            placeholder="Confirm your password"
            type={showConfirm ? "text" : "password"}
            value={form.confirmPassword}
            onChange={handleChange("confirmPassword")}
            error={errors.confirmPassword}
            showToggle
            showPassword={showConfirm}
            onToggle={() => setShowConfirm(!showConfirm)}
          />

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading}
            className={`
              ${baseButtonClass} mt-2 font-bold text-white bg-blue-600
              shadow-[0_4px_14px_rgba(37,99,235,0.25)]
              hover:bg-blue-700 hover:shadow-[0_8px_20px_rgba(37,99,235,0.35)]
              disabled:opacity-60 disabled:cursor-not-allowed
            `}
          >
            {loading ? "Đang đăng ký..." : "Register"}
          </button>

          {/* Divider */}
          <div className="flex items-center gap-3 my-6">
            <div className="h-[1px] flex-1 bg-gray-200" />
            <span className="text-sm text-gray-400">or</span>
            <div className="h-[1px] flex-1 bg-gray-200" />
          </div>

          {/* Google Sign In */}
          <div id="google-signin-btn" className="w-full flex justify-center"></div>
        </form>

        <p className="mt-6 text-center text-[15px] text-gray-500">
          Already have an account?{" "}
          <Link to="/login" className="font-bold text-blue-600 hover:underline">
            Login
          </Link>
        </p>
      </div>
    </div>
  );
};

export default RegisterPage;
