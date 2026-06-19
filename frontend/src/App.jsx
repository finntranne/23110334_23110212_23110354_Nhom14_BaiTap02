import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchCart } from "./redux/slices/cartSlice";
import { fetchNotifications } from "./redux/slices/notificationSlice";
import { validateAuthState } from "./redux/slices/authSlice";
import { Toaster } from "react-hot-toast";

import Login from "./pages/Login";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import ProfilePage from "./pages/ProfilePage";
import RegisterPage from "./pages/Register";
import VerifySignUpOTPPage from "./pages/VerifySignUpOTP";
import HomePage from "./pages/HomePage";
import CoursesPage from "./pages/CoursesPage";
import MyCoursesPage from "./pages/MyCoursesPage";

import CourseDetailPage from "./pages/CourseDetailPage";
import CourseLearningPage from "./pages/CourseLearningPage";
import CartPage from "./pages/CartPage";
import PaymentResultPage from "./pages/PaymentResultPage";
import AdminPage from "./pages/admin/AdminPage";
import TeacherPage from "./pages/teacher/TeacherPage";

function App() {
  const dispatch = useDispatch();
  const { isAuthenticated } = useSelector((state) => state.auth);
  const hasValidated = useRef(false);

  // Validate auth state on app load
  useEffect(() => {
    if (!hasValidated.current) {
      hasValidated.current = true;
      dispatch(validateAuthState());
    }
  }, [dispatch]);

  // Fetch cart and notifications when authenticated
  useEffect(() => {
    if (isAuthenticated) {
      dispatch(fetchCart());
      dispatch(fetchNotifications());
    }
  }, [isAuthenticated, dispatch]);

  return (
    <BrowserRouter>
      <Routes>
        {/* Home */}
        <Route path="/" element={<HomePage />} />
        
        {/* Register */}
        <Route path="/register" element={<RegisterPage />} />

        {/* Verify Sign Up OTP */}
        <Route path="/verify-signup-otp" element={<VerifySignUpOTPPage />} />

        {/* Login */}
        <Route path="/login" element={<Login />} />

        {/* Forgot Password */}
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />

        {/* Profile */}
        <Route path="/profile" element={<ProfilePage />} />

        {/* My Courses */}
        <Route path="/my-courses" element={<MyCoursesPage />} />

        {/* Course Learn workspace */}
        <Route path="/learn/:courseId" element={<CourseLearningPage />} />

        {/* Course Detail */}
        <Route path="/course/:slug" element={<CourseDetailPage />} />

        {/* Cart */}
        <Route path="/cart" element={<CartPage />} />

        {/* Payment Result */}
        <Route path="/payment-result" element={<PaymentResultPage />} />

        <Route path="/courses" element={<CoursesPage />} />

        {/* Admin */}
        <Route path="/admin" element={<AdminPage />} />

        {/* Teacher */}
        <Route path="/teacher" element={<TeacherPage />} />

        {/* Default Route */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Toaster position="top-right" />
    </BrowserRouter>
  );
}

export default App;
