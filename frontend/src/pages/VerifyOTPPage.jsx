import { useState, useRef, useEffect, useCallback } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";

import { baseButtonClass } from "../components/ui/auth/button";
import {
  verifySignUpOTP,
  resendSignUpOTP,
  verifyPasswordResetOTP,
  sendPasswordResetOTP,
  clearError,
} from "../redux/slices/authSlice";

const RESEND_SECONDS = 300;
const OTP_LENGTH = 6;

const formatTime = (seconds) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
};

const parseDate = (dateStr) => {
  if (!dateStr) return null;
  if (/^\d+$/.test(dateStr)) {
    return new Date(parseInt(dateStr, 10));
  }
  return new Date(dateStr);
};

const VerifyOTPPage = ({ flow: propFlow }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();

  // Detect flow
  const flow = propFlow || (location.pathname.includes("/forgot-password") ? "forgot-password" : "signup");

  // redux state
  const { loading, error, forgotPasswordEmail, forgotPasswordUserId } = useSelector((state) => state.auth);

  // Resolve email and userId based on flow
  const email = flow === "signup"
    ? localStorage.getItem("email")
    : (forgotPasswordEmail || localStorage.getItem("forgotPasswordEmail"));

  const userId = flow === "signup"
    ? null
    : (forgotPasswordUserId || localStorage.getItem("forgotPasswordUserId"));

  // otp state
  const [otp, setOtp] = useState(Array(OTP_LENGTH).fill(""));

  // calculate remaining time
  const getRemainingTime = useCallback(() => {
    const expiresAt = localStorage.getItem("otpExpiresAt");
    if (!expiresAt) return RESEND_SECONDS;
    const parsedDate = parseDate(expiresAt);
    if (!parsedDate || isNaN(parsedDate.getTime())) return RESEND_SECONDS;
    const diff = Math.floor((parsedDate.getTime() - Date.now()) / 1000);
    return diff > 0 ? diff : 0;
  }, []);

  // resend timer
  const [timer, setTimer] = useState(getRemainingTime);
  const [canResend, setCanResend] = useState(() => getRemainingTime() <= 0);

  // local validation
  const [errors, setErrors] = useState({});

  // refs
  const inputsRef = useRef([]);
  const focusTimeoutRef = useRef(null);

  // Redirect if no email exists
  useEffect(() => {
    if (!email) {
      if (flow === "signup") {
        navigate("/register");
      } else {
        navigate("/forgot-password");
      }
    }
  }, [email, flow, navigate]);

  // countdown timer
  useEffect(() => {
    if (timer <= 0) {
      setCanResend(true);
      return;
    }

    const id = setTimeout(() => {
      const expiresAt = localStorage.getItem("otpExpiresAt");
      if (expiresAt) {
        const parsedDate = parseDate(expiresAt);
        if (parsedDate && !isNaN(parsedDate.getTime())) {
          const diff = Math.max(0, Math.floor((parsedDate.getTime() - Date.now()) / 1000));
          setTimer(diff);
        } else {
          setTimer((t) => t - 1);
        }
      } else {
        setTimer((t) => t - 1);
      }
    }, 1000);

    return () => clearTimeout(id);
  }, [timer]);

  // cleanup focus timeout on unmount
  useEffect(() => {
    return () => {
      if (focusTimeoutRef.current) {
        clearTimeout(focusTimeoutRef.current);
      }
    };
  }, []);

  // handle input change
  const handleChange = (index, e) => {
    const val = e.target.value.replace(/\D/g, "").slice(-1);
    const newOtp = [...otp];
    newOtp[index] = val;
    setOtp(newOtp);

    // clear local error
    if (errors.api) {
      setErrors({});
    }

    // clear redux error
    if (error) {
      dispatch(clearError());
    }

    // next input - with timeout to ensure DOM is updated
    if (val && index < OTP_LENGTH - 1) {
      if (focusTimeoutRef.current) {
        clearTimeout(focusTimeoutRef.current);
      }

      focusTimeoutRef.current = setTimeout(() => {
        if (inputsRef.current[index + 1]) {
          inputsRef.current[index + 1].focus();
        }
      }, 0);
    }
  };

  // backspace
  const handleKeyDown = (index, e) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
  };

  // paste otp
  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, OTP_LENGTH);

    if (focusTimeoutRef.current) {
      clearTimeout(focusTimeoutRef.current);
    }

    const newOtp = [...otp];
    pasted.split("").forEach((ch, i) => {
      newOtp[i] = ch;
    });
    setOtp(newOtp);

    const nextIndex = Math.min(pasted.length, OTP_LENGTH - 1);

    focusTimeoutRef.current = setTimeout(() => {
      if (inputsRef.current[nextIndex]) {
        inputsRef.current[nextIndex].focus();
      }
    }, 0);
  };

  // resend otp
  const handleResend = async () => {
    if (!canResend) return;

    if (focusTimeoutRef.current) {
      clearTimeout(focusTimeoutRef.current);
    }

    setOtp(Array(OTP_LENGTH).fill(""));

    let resultAction;
    if (flow === "signup") {
      resultAction = await dispatch(resendSignUpOTP(email));
    } else {
      resultAction = await dispatch(sendPasswordResetOTP(email));
    }

    if (
      (flow === "signup" && resendSignUpOTP.fulfilled.match(resultAction)) ||
      (flow === "forgot-password" && sendPasswordResetOTP.fulfilled.match(resultAction))
    ) {
      const expiresAt = resultAction.payload.expiresAt;
      if (expiresAt) {
        const parsedDate = parseDate(expiresAt);
        if (parsedDate && !isNaN(parsedDate.getTime())) {
          const diff = Math.max(0, Math.floor((parsedDate.getTime() - Date.now()) / 1000));
          setTimer(diff);
          setCanResend(false);
        } else {
          setTimer(RESEND_SECONDS);
          setCanResend(false);
        }
      } else {
        setTimer(RESEND_SECONDS);
        setCanResend(false);
      }
    }

    setTimeout(() => {
      if (inputsRef.current[0]) {
        inputsRef.current[0].focus();
      }
    }, 0);
  };

  // verify otp
  const handleVerify = async (e) => {
    e.preventDefault();
    const code = otp.join("");
    setErrors({});

    if (code.length < OTP_LENGTH) {
      setErrors({
        api: "Please enter the full 6-digit OTP code!",
      });
      return;
    }

    let resultAction;
    if (flow === "signup") {
      resultAction = await dispatch(verifySignUpOTP({ email, code }));
      if (verifySignUpOTP.fulfilled.match(resultAction)) {
        localStorage.removeItem("email");
        localStorage.removeItem("otpExpiresAt");
        navigate("/login");
      }
    } else {
      resultAction = await dispatch(verifyPasswordResetOTP({ userId, otp: code }));
      if (verifyPasswordResetOTP.fulfilled.match(resultAction)) {
        navigate("/reset-password");
      }
    }
  };

  const isComplete = otp.every((digit) => digit !== "");

  // Customized texts
  const tagText = flow === "signup" ? "Verify Your Account" : "Verify OTP";
  const titleText = flow === "signup" ? "Enter 6-digit code" : "Enter 6-digit code";
  const descText = flow === "signup"
    ? `We sent an OTP to your email address ${email ? `(${email})` : ""}.`
    : `We have sent the password reset OTP code to your email ${email ? `(${email})` : ""}.`;

  const backToLink = flow === "signup" ? "/register" : "/forgot-password";
  const backToText = flow === "signup" ? "Register" : "Forgot password";

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#eef2f9] px-4 py-5">
      <div className="w-full max-w-[500px] rounded-[32px] bg-white px-10 pt-10 pb-9 text-left shadow-[0_2px_16px_rgba(0,0,0,0.06)]">
        {/* Header */}
        <p className="mb-1 text-left text-[18px] font-bold uppercase tracking-[5px] text-blue-600">
          {tagText}
        </p>

        <h1 className="mt-[10px] mb-[10px] text-left text-[2rem] font-bold leading-none text-slate-900">
          {titleText}
        </h1>

        <p className="mb-7 text-left text-[16px] leading-[1.6] text-gray-500">
          {descText}
        </p>

        {/* Form */}
        <form onSubmit={handleVerify} className="text-left">
          {/* Error */}
          {(errors.api || error) && (
            <p className="mt-2 mb-4 text-sm text-red-500 text-center font-medium">
              {errors.api || error}
            </p>
          )}

          {/* OTP Inputs */}
          <div className="mb-[28px] flex justify-center gap-[10px]">
            {otp.map((digit, i) => (
              <input
                key={i}
                ref={(el) => {
                  if (el) {
                    inputsRef.current[i] = el;
                  }
                }}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleChange(i, e)}
                onKeyDown={(e) => handleKeyDown(i, e)}
                onPaste={handlePaste}
                className={`box-border h-[60px] w-[52px] rounded-[14px] border-2 bg-white text-center text-[22px] font-bold text-slate-800 outline-none transition-colors ${digit ? "border-blue-500" : "border-slate-200"
                  }`}
              />
            ))}
          </div>

          {/* Verify Button */}
          <button
            type="submit"
            disabled={!isComplete || loading}
            className={`
              ${baseButtonClass}
              bg-blue-600
              font-bold
              text-white
              shadow-[0_4px_14px_rgba(37,99,235,0.25)]
              hover:bg-blue-700
              hover:shadow-[0_8px_20px_rgba(37,99,235,0.35)]
              disabled:opacity-60
            `}
          >
            {loading ? "Verifying..." : "Verify OTP"}
          </button>

          {/* Resend Button */}
          <button
            type="button"
            onClick={handleResend}
            disabled={!canResend}
            className={`
              ${baseButtonClass}
              mt-4
              flex
              items-center
              justify-center
              gap-3
              border
              border-gray-300
              bg-white
              font-bold
              transition-all
              ${canResend
                ? "cursor-pointer text-black hover:bg-blue-50"
                : "cursor-not-allowed text-gray-400 opacity-70"
              }
            `}
          >
            <span>
              {canResend ? "Resend OTP" : `Resend OTP (${formatTime(timer)})`}
            </span>
          </button>
        </form>

        {/* Footer */}
        <p className="mt-6 text-center text-[15px] text-gray-500">
          Back to{" "}
          <Link to={backToLink} className="font-bold text-blue-600 hover:underline">
            {backToText}
          </Link>
        </p>
      </div>
    </div>
  );
};

export default VerifyOTPPage;
