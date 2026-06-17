import React, { useState, useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { verifyPasswordResetOTP, setForgotPasswordStep, sendPasswordResetOTP } from '../../redux/slices/authSlice';
import Input from '../common/Input';
import Button from '../common/Button';

const RESEND_SECONDS = 300;

const formatTime = (seconds) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

/**
 * Component để xác minh OTP
 */
const VerifyOTPForm = () => {
  const dispatch = useDispatch();
  const { loading, error, forgotPasswordUserId, forgotPasswordEmail } = useSelector(state => state.auth);
  const [otp, setOtp] = useState('');
  const [validationError, setValidationError] = useState('');
  
  // Timer states
  const [timer, setTimer] = useState(RESEND_SECONDS);
  const [canResend, setCanResend] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [resendSuccess, setResendSuccess] = useState('');

  // Refs for individual OTP inputs
  const inputsRef = useRef([]);
  const focusTimeoutRef = useRef(null);

  // Countdown effect
  useEffect(() => {
    if (timer <= 0) {
      setCanResend(true);
      return;
    }

    const id = setTimeout(() => {
      setTimer((t) => t - 1);
    }, 1000);

    return () => clearTimeout(id);
  }, [timer]);

  // Cleanup focus timeout on unmount
  useEffect(() => {
    return () => {
      if (focusTimeoutRef.current) {
        clearTimeout(focusTimeoutRef.current);
      }
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setValidationError('');
    setResendSuccess('');

    if (!otp.trim()) {
      setValidationError('Vui lòng nhập OTP');
      return;
    }

    if (otp.length !== 6) {
      setValidationError('OTP phải có 6 chữ số');
      return;
    }

    dispatch(verifyPasswordResetOTP({
      userId: forgotPasswordUserId,
      otp: otp
    }));
  };

  const handleResend = async () => {
    if (!canResend || resendLoading) return;
    setResendLoading(true);
    setValidationError('');
    setResendSuccess('');

    // Clear any pending focus timeout
    if (focusTimeoutRef.current) {
      clearTimeout(focusTimeoutRef.current);
    }

    try {
      const resultAction = await dispatch(sendPasswordResetOTP(forgotPasswordEmail));
      if (sendPasswordResetOTP.fulfilled.match(resultAction)) {
        setResendSuccess('Mã OTP mới đã được gửi thành công!');
        setTimer(RESEND_SECONDS);
        setCanResend(false);
        setOtp('');
        
        // Focus first input after a brief delay to ensure DOM is updated
        focusTimeoutRef.current = setTimeout(() => {
          if (inputsRef.current[0]) {
            inputsRef.current[0].focus();
          }
        }, 0);
      } else {
        setValidationError(resultAction.payload || 'Gửi lại mã OTP thất bại. Vui lòng thử lại.');
      }
    } catch (err) {
      setValidationError('Có lỗi xảy ra khi gửi lại OTP.');
    } finally {
      setResendLoading(false);
    }
  };

  const handleBack = () => {
    dispatch(setForgotPasswordStep('email'));
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="text-center mb-6">
        <h2 className="text-2xl font-bold text-gray-900">Xác minh OTP</h2>
        <p className="text-gray-600 mt-2">
          Nhập mã OTP được gửi vào email của bạn
        </p>
      </div>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          {error}
        </div>
      )}

      {validationError && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          {validationError}
        </div>
      )}

      <div className="flex gap-2 justify-center mb-6">
        {[...Array(6)].map((_, i) => (
          <input
            key={i}
            ref={(el) => {
              if (el) {
                inputsRef.current[i] = el;
              }
            }}
            type="text"
            maxLength="1"
            inputMode="numeric"
            value={otp[i] || ''}
            onChange={(e) => {
              const val = e.target.value.replace(/\D/g, '').slice(0, 1);
              const newOtp = otp.split('');
              newOtp[i] = val;
              const updatedOtp = newOtp.join('');
              setOtp(updatedOtp);
              
              // Auto-focus next input with proper timeout to prevent focus loop
              if (val && i < 5) {
                // Clear existing timeout to prevent multiple focuses
                if (focusTimeoutRef.current) {
                  clearTimeout(focusTimeoutRef.current);
                }
                
                focusTimeoutRef.current = setTimeout(() => {
                  if (inputsRef.current[i + 1]) {
                    inputsRef.current[i + 1].focus();
                  }
                }, 0);
              }
            }}
            onKeyDown={(e) => {
              // Handle backspace - focus previous input
              if (e.key === 'Backspace' && !otp[i] && i > 0) {
                inputsRef.current[i - 1]?.focus();
              }
            }}
            className="w-12 h-12 text-center text-2xl font-bold border-2 border-gray-300 rounded-lg focus:outline-none focus:border-blue-500 transition-colors"
          />
        ))}
      </div>

      <Input
        label="Hoặc nhập OTP dưới đây"
        type="text"
        placeholder="Nhập 6 chữ số"
        value={otp}
        onChange={(e) => {
          const value = e.target.value.replace(/[^0-9]/g, '').slice(0, 6);
          setOtp(value);
          setValidationError('');
        }}
        maxLength="6"
      />

      {resendSuccess && (
        <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded text-center text-sm font-medium">
          {resendSuccess}
        </div>
      )}

      <div className="flex gap-3">
        <Button
          type="button"
          variant="secondary"
          size="lg"
          onClick={handleBack}
          className="w-full"
        >
          Quay lại
        </Button>
        <Button
          type="submit"
          variant="primary"
          size="lg"
          isLoading={loading}
          className="w-full"
        >
          Xác minh
        </Button>
      </div>

      <div className="text-center mt-4">
        <button
          type="button"
          onClick={handleResend}
          disabled={!canResend || resendLoading}
          className={`text-sm font-semibold transition-colors duration-200 ${
            canResend && !resendLoading
              ? 'text-blue-600 hover:text-blue-800 hover:underline cursor-pointer'
              : 'text-gray-400 cursor-not-allowed'
          }`}
        >
          {resendLoading ? (
            <span className="flex items-center justify-center gap-1">
              <svg className="animate-spin h-4 w-4 text-blue-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Đang gửi lại OTP...
            </span>
          ) : (
            canResend ? "Gửi lại OTP" : `Gửi lại OTP (Chờ ${formatTime(timer)})`
          )}
        </button>
      </div>
    </form>
  );
};

export default VerifyOTPForm;
