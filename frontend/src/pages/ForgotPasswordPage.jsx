import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import { sendPasswordResetOTP, setForgotPasswordEmail } from '../redux/slices/authSlice';
import { InputField } from '../components/ui/auth/input';
import { baseButtonClass } from '../components/ui/auth/button';

/**
 * Page Quên mật khẩu
 */
const ForgotPasswordPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading, error, forgotPasswordEmail } = useSelector(state => state.auth);
  const [email, setEmail] = useState(forgotPasswordEmail);
  const [validationError, setValidationError] = useState('');

  const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setValidationError('');

    if (!email.trim()) {
      setValidationError('Email is required');
      return;
    }

    if (!validateEmail(email)) {
      setValidationError('Invalid email address');
      return;
    }

    dispatch(setForgotPasswordEmail(email));
    const result = await dispatch(sendPasswordResetOTP(email));
    if (sendPasswordResetOTP.fulfilled.match(result)) {
      navigate('/forgot-password/verify-otp');
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#eef2f9] px-4 py-5">
      <div className="w-full max-w-[500px] rounded-[32px] bg-white px-10 pt-10 pb-9 text-left shadow-[0_2px_16px_rgba(0,0,0,0.06)]">
        {/* Header */}
        <p className="mb-1 text-left text-[18px] font-bold uppercase tracking-[5px] text-blue-600">
          Forgot Password
        </p>

        <h1 className="mt-[10px] mb-[10px] font-bold text-left text-[2rem] leading-none text-slate-900">
          Reset your password
        </h1>

        <p className="mb-7 text-left text-[16px] leading-[1.6] text-gray-500">
          Enter your email address and we'll send you an OTP to reset your password.
        </p>

        <form onSubmit={handleSubmit} className="text-left">
          {/* Error */}
          {(validationError || error) && (
            <p className="mb-4 text-sm text-red-500 font-medium">
              {validationError || error}
            </p>
          )}

          <InputField
            id="email"
            type="email"
            label="Email Address"
            placeholder="name@example.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setValidationError('');
            }}
            error={validationError}
          />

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
            {loading ? "Sending OTP..." : "Send OTP"}
          </button>

          {/* Back to Login */}
          <p className="mt-6 text-center text-[15px] text-gray-500">
            Back to{" "}
            <Link to="/login" className="font-bold text-blue-600 hover:underline">
              Login
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;
