import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  updateProfile,
  updateName,
  updatePhone,
  updateAddress,
  clearSuccessMessage,
  clearError,
  setIsEditing
} from '../../redux/slices/profileSlice';
import Input from '../common/Input';
import Button from '../common/Button';
import Alert from '../common/Alert';
import { getImageUrl } from '../../util/imageUrl';

/**
 * Component form chỉnh sửa profile
 */
const ProfileForm = () => {
  const dispatch = useDispatch();
  const { user, loading, error, successMessage } = useSelector(state => state.profile);
  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    address: ''
  });
  const [imagePreview, setImagePreview] = useState(null);
  const [avatarError, setAvatarError] = useState('');
  const [validationErrors, setValidationErrors] = useState({});

  useEffect(() => {
    if (user) {
      setFormData({
        fullName: user.full_name || '',
        phone: user.phone || '',
        address: user.address || ''
      });
      setImagePreview(user.image ? getImageUrl(user.image) : null);
      setAvatarError('');
    }
  }, [user]);

  const validateForm = () => {
    const errors = {};

    if (!formData.fullName.trim()) {
      errors.fullName = 'Vui lòng nhập họ và tên';
    }

    if (formData.phone && !/^[0-9]{10}$/.test(formData.phone.replace(/\D/g, ''))) {
      errors.phone = 'Số điện thoại phải có 10 chữ số';
    }

    if (formData.address && formData.address.length < 5) {
      errors.address = 'Địa chỉ phải có ít nhất 5 ký tự';
    }

    return errors;
  };

  const handleChange = (e) => {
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
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    setAvatarError('');

    if (!file) return;

    // Validate type (must be image)
    if (!file.type.startsWith('image/')) {
      setAvatarError('Tập tin phải là một file ảnh (png, jpeg, webp,...)');
      return;
    }

    // Limit size to 2MB
    const MAX_SIZE = 2 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      setAvatarError('Kích thước ảnh đại diện không được vượt quá 2MB');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errors = validateForm();

    if (avatarError) {
      return;
    }

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return;
    }

    dispatch(updateProfile({
      full_name: formData.fullName,
      phone: formData.phone,
      address: formData.address,
      profile_image: imagePreview
    }));
  };

  const handleQuickUpdate = (field, value) => {
    if (field === 'name') {
      dispatch(updateName(value));
    } else if (field === 'phone') {
      dispatch(updatePhone(value));
    } else if (field === 'address') {
      dispatch(updateAddress(value));
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-900 mb-6">Chỉnh sửa hồ sơ</h2>

      {error && (
        <Alert
          type="error"
          message={error}
          onClose={() => dispatch(clearError())}
        />
      )}

      {successMessage && (
        <Alert
          type="success"
          message={successMessage}
          onClose={() => dispatch(clearSuccessMessage())}
        />
      )}

      {/* Avatar Upload with Preview */}
      <div className="flex flex-col items-center mb-6">
        <div className="w-24 h-24 rounded-full border-2 border-gray-300 bg-gray-100 flex items-center justify-center overflow-hidden mb-3 relative group">
          {imagePreview ? (
            <img src={imagePreview} alt="avatar preview" className="w-full h-full object-cover" />
          ) : (
            <span className="text-gray-400 text-3xl font-bold">
              {(formData.fullName || 'U').charAt(0).toUpperCase()}
            </span>
          )}
        </div>
        <label className="cursor-pointer bg-blue-50 text-blue-600 hover:bg-blue-100 transition-colors font-semibold px-4 py-2 rounded-lg border border-blue-200 text-sm">
          Chọn ảnh đại diện
          <input
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="hidden"
          />
        </label>
        {avatarError && (
          <p className="mt-2 text-sm text-red-500 font-medium">{avatarError}</p>
        )}
        <p className="text-xs text-gray-500 mt-1">Hỗ trợ JPG, PNG, WEBP. Tối đa 2MB.</p>
      </div>

      {/* Name */}
      <div>
        <Input
          label="Họ và tên"
          type="text"
          name="fullName"
          placeholder="Nhập họ và tên"
          value={formData.fullName}
          onChange={handleChange}
          error={validationErrors.fullName}
          required
        />
      </div>

      {/* Phone */}
      <div>
        <Input
          label="Số điện thoại"
          type="tel"
          name="phone"
          placeholder="Nhập số điện thoại"
          value={formData.phone}
          onChange={handleChange}
          error={validationErrors.phone}
        />
        <p className="text-xs text-gray-500 mt-1">Định dạng: 10 chữ số</p>
      </div>

      {/* Address */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Địa chỉ
        </label>
        <textarea
          name="address"
          placeholder="Nhập địa chỉ"
          value={formData.address}
          onChange={handleChange}
          rows="3"
          className={`
            w-full px-4 py-2 border rounded-lg
            focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500
            transition-colors duration-200
            ${validationErrors.address ? 'border-red-500 focus:ring-red-500' : 'border-gray-300'}
          `}
        />
        {validationErrors.address && (
          <p className="mt-1 text-sm text-red-500">{validationErrors.address}</p>
        )}
        <p className="text-xs text-gray-500 mt-1">Tối thiểu 5 ký tự</p>
      </div>

      {/* Buttons */}
      <div className="flex gap-3 justify-end">
        <Button
          type="button"
          variant="secondary"
          size="lg"
          onClick={() => dispatch(setIsEditing(false))}
        >
          Hủy
        </Button>
        <Button
          type="submit"
          variant="primary"
          size="lg"
          isLoading={loading}
        >
          Lưu thay đổi
        </Button>
      </div>
    </form>
  );
};

export default ProfileForm;
