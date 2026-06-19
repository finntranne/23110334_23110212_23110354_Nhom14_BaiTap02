import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { resetPasswordWithOTP } from '../redux/slices/authSlice';
import { InputField } from '../components/ui/auth/input';
import { baseButtonClass } from '../components/ui/auth/button';

/**
 * Page Đặt lại mật khẩu
 */
const ResetPasswordPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading, error, forgotPasswordUserId, forgotPasswordOTP } = useSelector(state => state.auth);
  const [formData, setFormData] = useState({
    newPassword: '',
    confirmPassword: ''
  });
  const [validationError, setValidationError] = useState('');
  const [showPassword, setShowPassword] = useState({
    newPassword: false,
    confirmPassword: false
  });

  const validatePassword = (password) => {
    const errors = [];
    if (password.length < 8) errors.push('at least 8 characters');
    if (!/[A-Z]/.test(password)) errors.push('1 uppercase letter');
    if (!/[a-z]/.test(password)) errors.push('1 lowercase letter');
    if (!/[0-9]/.test(password)) errors.push('1 number');
    return errors;
  };

  const handleChange = (name) => (e) => {
    setFormData(prev => ({
      ...prev,
      [name]: e.target.value
    }));
    setValidationError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setValidationError('');

    const { newPassword, confirmPassword } = formData;

    if (!newPassword.trim()) {
      setValidationError('Password is required');
      return;
    }

    const passwordErrors = validatePassword(newPassword);
    if (passwordErrors.length > 0) {
      setValidationError(`Password must contain: ${passwordErrors.join(', ')}`);
      return;
    }

    if (newPassword !== confirmPassword) {
      setValidationError('Passwords do not match');
      return;
    }

    const result = await dispatch(resetPasswordWithOTP({
      userId: forgotPasswordUserId,
      otp: forgotPasswordOTP,
      newPassword,
      confirmPassword
    }));
    if (resetPasswordWithOTP.fulfilled.match(result)) {
      navigate('/login');
    }
  };

  const handleBack = () => {
    navigate('/forgot-password/verify-otp');
  };

  const togglePasswordVisibility = (field) => {
    setShowPassword(prev => ({
      ...prev,
      [field]: !prev[field]
    }));
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#eef2f9] px-4 py-5">
      <div className="w-full max-w-[500px] rounded-[32px] bg-white px-10 pt-10 pb-9 text-left shadow-[0_2px_16px_rgba(0,0,0,0.06)]">
        {/* Header */}
        <p className="mb-1 text-left text-[18px] font-bold uppercase tracking-[5px] text-blue-600">
          Reset Password
        </p>

        <h1 className="mt-[10px] mb-[10px] font-bold text-left text-[2rem] leading-none text-slate-900">
          Choose new password
        </h1>

        <p className="mb-7 text-left text-[16px] leading-[1.6] text-gray-500">
          Please create a strong password that you don't use elsewhere.
        </p>

        <form onSubmit={handleSubmit} className="text-left">
          {/* Error */}
          {(validationError || error) && (
            <p className="mb-4 text-sm text-red-500 font-medium">
              {validationError || error}
            </p>
          )}

          <InputField
            id="newPassword"
            label="New Password"
            placeholder="Enter your new password"
            value={formData.newPassword}
            onChange={handleChange("newPassword")}
            error={validationError && validationError.includes("Password") && !validationError.includes("match") ? validationError : ""}
            showToggle
            showPassword={showPassword.newPassword}
            onToggle={() => togglePasswordVisibility('newPassword')}
          />

          <InputField
            id="confirmPassword"
            label="Confirm Password"
            placeholder="Confirm your new password"
            value={formData.confirmPassword}
            onChange={handleChange("confirmPassword")}
            error={validationError && validationError.includes("match") ? validationError : ""}
            showToggle
            showPassword={showPassword.confirmPassword}
            onToggle={() => togglePasswordVisibility('confirmPassword')}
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
            {loading ? "Resetting..." : "Reset Password"}
          </button>

          <button
            type="button"
            onClick={handleBack}
            className={`
              ${baseButtonClass}
              mt-4
              flex
              items-center
              justify-center
              border
              border-gray-300
              bg-white
              font-bold
              transition-all
              cursor-pointer text-black hover:bg-blue-50
            `}
          >
            Back
          </button>
        </form>
      </div>
    </div>
  );
};

export default ResetPasswordPage;
