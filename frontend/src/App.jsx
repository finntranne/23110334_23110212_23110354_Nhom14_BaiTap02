import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import ForgotPassword from './pages/ForgotPassword'; // Component bạn đã code
import UserProfile from './pages/UserProfile';       // Trang Profile chứa EditProfile
// ... import các component khác

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        
        {/* Thêm Route cho Quên mật khẩu */}
        <Route path="/forgot-password" element={<ForgotPassword />} />
        
        {/* Các trang yêu cầu đăng nhập */}
        <Route path="/user/profile" element={<UserProfile />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;