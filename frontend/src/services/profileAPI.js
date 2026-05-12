import api from './api';

// Profile APIs
export const profileAPI = {
  /**
   * Lấy thông tin profile
   */
  getProfile: () => {
    return api.get('/profile');
  },

  /**
   * Cập nhật toàn bộ profile
   */
  updateProfile: (data) => {
    return api.put('/profile', data);
  },

  /**
   * Cập nhật tên
   */
  updateName: (fullName) => {
    return api.patch('/profile/name', { full_name: fullName });
  },

  /**
   * Cập nhật số điện thoại
   */
  updatePhone: (phone) => {
    return api.patch('/profile/phone', { phone });
  },

  /**
   * Cập nhật địa chỉ
   */
  updateAddress: (address) => {
    return api.patch('/profile/address', { address });
  },

  /**
   * Cập nhật ảnh đại diện
   */
  updateProfileImage: (profileImage) => {
    return api.patch('/profile/image', { profile_image: profileImage });
  }
};

export default profileAPI;
