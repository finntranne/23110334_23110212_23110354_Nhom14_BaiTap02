import React, { useState, useCallback } from 'react';
import { Lock, Eye, EyeOff } from 'lucide-react';
import profileAPI from '../../services/profileAPI';
import Button from '../common/Button';
import Alert from '../common/Alert';

const PasswordInput = ({ name, label, value, error, placeholder, showPassword, onToggleVisibility, onChange }) => (
  <div className="mb-4">
    <label className="block text-sm font-medium text-gray-700 mb-2">
      {label}
    </label>
    <div className="relative">
      <input
        type={showPassword ? 'text' : 'password'}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 transition-colors ${
          error
            ? 'border-red-500 focus:ring-red-500'
            : 'border-gray-300 focus:ring-[#ff4f5a]/30 focus:border-[#ff4f5a]'
        }`}
      />
      <button
        type="button"
        onClick={onToggleVisibility}
        className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700 transition-colors"
      >
        {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
      </button>
    </div>
    {error && <p className="text-red-500 text-sm mt-1">{error}</p>}
  </div>
);

const ChangePasswordForm = () => {
  const [formData, setFormData] = useState({
    oldPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  
  const [showPasswords, setShowPasswords] = useState({
    oldPassword: false,
    newPassword: false,
    confirmPassword: false
  });
  
  const [validationErrors, setValidationErrors] = useState({});
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const validateForm = useCallback(() => {
    const errors = {};

    if (!formData.oldPassword) {
      errors.oldPassword = 'Vui lòng nhập mật khẩu hiện tại';
    }

    if (!formData.newPassword) {
      errors.newPassword = 'Vui lòng nhập mật khẩu mới';
    }

    if (!formData.confirmPassword) {
      errors.confirmPassword = 'Vui lòng xác nhận mật khẩu mới';
    }

    if (formData.newPassword && formData.confirmPassword && formData.newPassword !== formData.confirmPassword) {
      errors.confirmPassword = 'Mật khẩu xác nhận không khớp với mật khẩu mới';
    }

    if (formData.newPassword && formData.newPassword.length < 8) {
      errors.newPassword = 'Mật khẩu mới phải có ít nhất 8 ký tự';
    }

    if (formData.newPassword && !/[A-Z]/.test(formData.newPassword)) {
      errors.newPassword = 'Mật khẩu phải chứa ít nhất 1 chữ hoa';
    }

    if (formData.newPassword && !/[a-z]/.test(formData.newPassword)) {
      errors.newPassword = 'Mật khẩu phải chứa ít nhất 1 chữ thường';
    }

    if (formData.newPassword && !/[0-9]/.test(formData.newPassword)) {
      errors.newPassword = 'Mật khẩu phải chứa ít nhất 1 chữ số';
    }

    if (formData.newPassword && !/[!@#$%^&*]/.test(formData.newPassword)) {
      errors.newPassword = 'Mật khẩu phải chứa ít nhất 1 ký tự đặc biệt (!@#$%^&*)';
    }

    return errors;
  }, [formData]);

  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    if (validationErrors[name]) {
      setValidationErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  }, [validationErrors]);

  const togglePasswordVisibility = useCallback((field) => {
    setShowPasswords(prev => ({
      ...prev,
      [field]: !prev[field]
    }));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return;
    }

    setIsLoading(true);
    try {
      const response = await profileAPI.changePassword(
        formData.oldPassword,
        formData.newPassword,
        formData.confirmPassword
      );

      if (response.success) {
        setSuccessMessage(response.message || 'Mật khẩu đã được thay đổi thành công');
        setFormData({
          oldPassword: '',
          newPassword: '',
          confirmPassword: ''
        });
        setValidationErrors({});
      } else {
        setErrorMessage(response.message || 'Có lỗi xảy ra, vui lòng thử lại');
      }
    } catch (error) {
      const errorMsg = error.response?.data?.message || error.message || 'Có lỗi xảy ra khi đổi mật khẩu';
      setErrorMessage(errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow p-6 max-w-md mx-auto">
      <div className="flex items-center mb-6">
        <Lock className="text-blue-600 mr-3" size={24} />
        <h2 className="text-2xl font-bold text-gray-800">Đổi Mật Khẩu</h2>
      </div>

      {successMessage && (
        <Alert type="success" message={successMessage} />
      )}
      {errorMessage && (
        <Alert type="error" message={errorMessage} />
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <PasswordInput
          name="oldPassword"
          label="Mật khẩu hiện tại"
          value={formData.oldPassword}
          error={validationErrors.oldPassword}
          placeholder="Nhập mật khẩu hiện tại"
          showPassword={showPasswords.oldPassword}
          onToggleVisibility={() => togglePasswordVisibility('oldPassword')}
          onChange={handleChange}
        />

        <PasswordInput
          name="newPassword"
          label="Mật khẩu mới"
          value={formData.newPassword}
          error={validationErrors.newPassword}
          placeholder="Nhập mật khẩu mới"
          showPassword={showPasswords.newPassword}
          onToggleVisibility={() => togglePasswordVisibility('newPassword')}
          onChange={handleChange}
        />

        <PasswordInput
          name="confirmPassword"
          label="Xác nhận mật khẩu mới"
          value={formData.confirmPassword}
          error={validationErrors.confirmPassword}
          placeholder="Xác nhận mật khẩu mới"
          showPassword={showPasswords.confirmPassword}
          onToggleVisibility={() => togglePasswordVisibility('confirmPassword')}
          onChange={handleChange}
        />

        <div className="bg-[#FFF1F2]/50 border border-red-100 rounded-lg p-4 mt-4">
          <p className="text-sm text-gray-700 font-semibold mb-2">Yêu cầu mật khẩu:</p>
          <ul className="text-sm text-gray-600 space-y-1">
            <li>✓ Ít nhất 8 ký tự</li>
            <li>✓ Chứa ít nhất 1 chữ hoa (A-Z)</li>
            <li>✓ Chứa ít nhất 1 chữ thường (a-z)</li>
            <li>✓ Chứa ít nhất 1 chữ số (0-9)</li>
            <li>✓ Chứa ít nhất 1 ký tự đặc biệt (!@#$%^&*)</li>
            <li>✓ Không trùng với mật khẩu hiện tại</li>
          </ul>
        </div>

        <div className="flex gap-2 mt-6">
          <Button
            type="submit"
            disabled={isLoading}
            className="flex-1 bg-gradient-to-r from-[#ff4f5a] to-[#ff7e86] hover:opacity-90 text-white shadow-md shadow-red-200"
          >
            {isLoading ? 'Đang xử lý...' : 'Đổi Mật Khẩu'}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default ChangePasswordForm;
