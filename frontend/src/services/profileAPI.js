import api from "./api";

export const profileAPI = {
  // Get profile
  getProfile: async () => {
    const response = await api.get("/profile");

    return response.data;
  },

  // Update full profile
  updateProfile: async (data) => {
    const response = await api.put("/profile", data);

    return response.data;
  },

  // Update name
  updateName: async (fullName) => {
    const response = await api.patch(
      "/profile/name",
      {
        full_name: fullName,
      }
    );

    return response.data;
  },

  // Update phone
  updatePhone: async (phone) => {
    const response = await api.patch(
      "/profile/phone",
      {
        phone,
      }
    );

    return response.data;
  },

  // Update address
  updateAddress: async (address) => {
    const response = await api.patch(
      "/profile/address",
      {
        address,
      }
    );

    return response.data;
  },

  // Update avatar URL (base64 or string URL)
  updateProfileImage: async (
    profileImage
  ) => {
    const response = await api.patch(
      "/profile/image",
      {
        profile_image: profileImage,
      }
    );

    return response.data;
  },

  // Upload avatar file directly to R2 (under avatars folder)
  uploadAvatar: async (file) => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("fileType", "thumbnail"); // image validation filter

    const response = await api.post("/profile/upload-avatar", formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });

    return response.data;
  },

  // Get user's available coupons
  getUserCoupons: async () => {
    const response = await api.get("/profile/coupons");
    return response.data;
  },

  // Get user's review history
  getUserReviews: async () => {
    const response = await api.get("/profile/reviews");
    return response.data;
  },

  // Change password
  changePassword: async (oldPassword, newPassword, confirmPassword) => {
    const response = await api.post("/profile/change-password", {
      oldPassword,
      newPassword,
      confirmPassword,
    });
    return response.data;
  },
};

export default profileAPI;