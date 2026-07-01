import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { fetchCart } from "./redux/slices/cartSlice";
import { fetchNotifications } from "./redux/slices/notificationSlice";
import { validateAuthState } from "./redux/slices/authSlice";
import { setUserBanned } from "./redux/slices/authSlice";
import { fetchProfile } from "./redux/slices/profileSlice";
import { Toaster } from "react-hot-toast";
import { useSocketNotifications } from "./hooks/useSocketNotifications";
import { ChatBubble } from "./components/common";
import ProtectedRoute from "./components/common/ProtectedRoute";

import Login from "./pages/Login";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import ProfilePage from "./pages/ProfilePage";
import RegisterPage from "./pages/Register";
import VerifyOTPPage from "./pages/VerifyOTPPage";
import HomePage from "./pages/HomePage";
import CoursesPage from "./pages/CoursesPage";
import MyCoursesPage from "./pages/MyCoursesPage";

import CourseDetailPage from "./pages/CourseDetailPage";
import CourseLearningPage from "./pages/CourseLearningPage";
import CartPage from "./pages/CartPage";
import PaymentResultPage from "./pages/PaymentResultPage";
import BlogsPage from "./pages/BlogsPage";
import BlogDetailPage from "./pages/BlogDetailPage";
import AdminPage from "./pages/admin/AdminPage";
import AdminCourseFormPage from "./pages/admin/AdminCourseFormPage";
import AdminBlogFormPage from "./pages/admin/AdminBlogFormPage";
import TeacherPage from "./pages/teacher/TeacherPage";
import TeacherCourseInfoPage from "./pages/teacher/courses/TeacherCourseInfoPage";
import TeacherCourseContentPage from "./pages/teacher/courses/TeacherCourseContentPage";

function App() {
  const dispatch = useDispatch();
  const { isAuthenticated } = useSelector((state) => state.auth);
  const hasValidated = useRef(false);

  // Setup socket.io notifications
  useSocketNotifications();

  // Validate auth state on app load
  useEffect(() => {
    if (!hasValidated.current) {
      hasValidated.current = true;
      dispatch(validateAuthState());
    }
  }, [dispatch]);

  // Fetch cart, notifications, and profile when authenticated
  useEffect(() => {
    if (isAuthenticated) {
      dispatch(fetchCart());
      dispatch(fetchNotifications());
      dispatch(fetchProfile());
    }
  }, [isAuthenticated, dispatch]);

  // Lắng nghe event khi tài khoản bị khóa (từ axios interceptor)
  useEffect(() => {
    const handleBanned = () => {
      dispatch(setUserBanned({ isBanned: true }));
    };
    window.addEventListener("account_banned", handleBanned);
    return () => window.removeEventListener("account_banned", handleBanned);
  }, [dispatch]);

  return (
    <BrowserRouter>
      <Routes>
        {/* Home */}
        <Route path="/" element={<HomePage />} />

        {/* Register */}
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/register/verify-otp" element={<VerifyOTPPage flow="signup" />} />

        {/* Login */}
        <Route path="/login" element={<Login />} />

        {/* Forgot Password */}
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/forgot-password/verify-otp" element={<VerifyOTPPage flow="forgot-password" />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />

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

        {/* Blogs */}
        <Route path="/blogs" element={<BlogsPage />} />
        <Route path="/blog/:slug" element={<BlogDetailPage />} />

        <Route path="/courses" element={<CoursesPage />} />

        {/* Admin */}
        <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
          <Route path="/admin" element={<Navigate to="/admin/stats" replace />} />
          <Route path="/admin/products/new" element={<AdminCourseFormPage />} />
          <Route path="/admin/products/edit/:slug" element={<AdminCourseFormPage />} />
          <Route path="/admin/:tab" element={<AdminPage />} />
        </Route>

        {/* Teacher */}
        <Route element={<ProtectedRoute allowedRoles={["teacher", "admin"]} />}>
          <Route path="/teacher" element={<Navigate to="/teacher/stats" replace />} />
          <Route path="/teacher/courses/new" element={<TeacherCourseInfoPage />} />
          <Route path="/teacher/courses/edit/:slug" element={<TeacherCourseInfoPage />} />
          <Route path="/teacher/courses/:slug/content" element={<TeacherCourseContentPage />} />
          <Route path="/teacher/blogs/new" element={<AdminBlogFormPage />} />
          <Route path="/teacher/blogs/edit/:id" element={<AdminBlogFormPage />} />
          <Route path="/teacher/:tab" element={<TeacherPage />} />
        </Route>

        {/* Default Route */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <ChatBubble />
      <Toaster position="top-right" />
    </BrowserRouter>
  );
}

export default App;
