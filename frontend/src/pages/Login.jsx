import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom'; // Bổ sung useNavigate và Link
import { loginStart, loginSuccess, loginFailure } from '../redux/authSlice';
import { loginApi } from '../services/authService';
import InputField from '../components/InputField';
import Button from '../components/Button';

const Login = () => {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const dispatch = useDispatch();
  const navigate = useNavigate(); // Khởi tạo hàm điều hướng
  const { loading, error } = useSelector((state) => state.auth);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    dispatch(loginStart());
    try {
      const data = await loginApi(formData.email, formData.password);
      dispatch(loginSuccess(data)); 
      
      // Xóa thông báo alert nếu không cần thiết để trải nghiệm mượt hơn
      // alert('Đăng nhập thành công!');

      // KIỂM TRA QUYỀN VÀ ĐIỀU HƯỚNG
      // Giả sử API trả về data chứa thông tin role của user
      const userRole = data.user?.role || data.role; 

      if (userRole === 'admin') {
        navigate('/admin/profile'); // Chuyển đến trang Admin
      } else {
        navigate('/user/profile');  // Chuyển đến trang User
      }

    } catch (err) {
      dispatch(loginFailure(err.message || 'Đăng nhập thất bại'));
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <div className="bg-white p-8 rounded-lg shadow-lg w-full max-w-md">
        <h2 className="text-2xl font-bold text-center text-gray-800 mb-6">Đăng Nhập</h2>
        
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <InputField
            label="Email"
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            placeholder="Nhập email của bạn"
          />
          <InputField
            label="Mật khẩu"
            type="password"
            name="password"
            value={formData.password}
            onChange={handleChange}
            placeholder="Nhập mật khẩu"
          />

          {/* Bổ sung phần Quên mật khẩu & Ghi nhớ đăng nhập */}
          <div className="flex items-center justify-between mb-4 mt-2">
            <div className="flex items-center">
              <input type="checkbox" id="remember" className="mr-2 cursor-pointer" />
              <label htmlFor="remember" className="text-sm text-gray-600 cursor-pointer">Nhớ mật khẩu</label>
            </div>
            <Link 
              to="/forgot-password" 
              className="inline-block align-baseline font-bold text-sm text-blue-500 hover:text-blue-800 transition-colors"
            >
              Quên mật khẩu?
            </Link>
          </div>

          <div className="mt-6">
            <Button type="submit" isLoading={loading}>
              Đăng Nhập
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Login;