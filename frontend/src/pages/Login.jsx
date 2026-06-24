import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, Link } from "react-router-dom";
import { FcGoogle } from "react-icons/fc";

import { EyeIcon, EyeOffIcon } from "../components/ui/auth/icons";
import { InputField } from "../components/ui/auth/input";
import { baseButtonClass } from "../components/ui/auth/button";

import { login, googleLogin, clearError } from "../redux/slices/authSlice";

const Login = () => {
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [errors, setErrors] = useState({});
  const [showPwd, setShowPwd] = useState(false);

  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { loading, error } = useSelector((state) => state.auth);

  // Clear auth error when page loads (mount)
  useEffect(() => {
    dispatch(clearError());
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

  const handleChange = (field) => (e) => {
    setFormData((prev) => ({ ...prev, [field]: e.target.value }));

    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  const validate = () => {
    const errs = {};

    if (!formData.email.trim()) {
      errs.email = "Email is required";
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      errs.email = "Invalid email address";
    }

    if (!formData.password) {
      errs.password = "Password is required";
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

    const resultAction = await dispatch(
      login({
        email: formData.email.trim(),
        password: formData.password,
      })
    );

    if (login.fulfilled.match(resultAction)) {
      const redirectUrl = resultAction.payload.redirectUrl || "/";
      navigate(redirectUrl);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#eef2f9] px-4 py-5">
      <div className="w-full max-w-[500px] rounded-[32px] bg-white px-10 pt-10 pb-9 text-left shadow-[0_2px_16px_rgba(0,0,0,0.06)]">
        {/* Header */}
        <p className="mb-1 text-left text-[18px] font-bold uppercase tracking-[5px] text-blue-600">
          Welcome Back
        </p>

        <h1 className="mt-[10px] mb-[10px] font-bold text-left text-[2rem] leading-none text-slate-900">
          Login to your account
        </h1>

        <p className="mb-7 text-left text-[16px] leading-[1.6] text-gray-500">
          Access your courses, track your progress, and continue learning.
        </p>

        <form onSubmit={handleSubmit} className="text-left">
          {/* API Error */}
          {error && (
            <p className="mb-4 text-sm text-red-500 font-medium">{error}</p>
          )}

          <InputField
            id="email"
            type="email"
            label="Email"
            placeholder="name@example.com"
            value={formData.email}
            onChange={handleChange("email")}
            error={errors.email}
          />

          {/* Password */}
          <div className="mb-5">
            <div className="flex justify-between items-center mb-[6px]">
              <label className="block text-[14px] font-bold text-slate-900">
                Password
              </label>
              <Link
                to="/forgot-password"
                className="text-[13px] font-semibold text-blue-600 hover:underline"
              >
                Forgot Password?
              </Link>
            </div>
            <div className="relative">
              <input
                type={showPwd ? "text" : "password"}
                placeholder="Enter your password"
                value={formData.password}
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
          </div>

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
            {loading ? "Logging in..." : "Login"}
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
          Don't have an account?{" "}
          <Link to="/register" className="font-bold text-blue-600 hover:underline">
            Register
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Login;