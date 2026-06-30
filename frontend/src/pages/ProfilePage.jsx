import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import {
  User, Mail, Phone, MapPin, Edit3,
  ArrowLeft, Ticket, MessageSquare, BookOpen, X, Save, Lock
} from 'lucide-react';
import {
  fetchProfile,
  updateProfile,
  clearSuccessMessage,
  clearError
} from '../redux/slices/profileSlice';
import { getMyCourses } from '../services/enrollmentAPI';
import profileAPI from '../services/profileAPI';
import Loading from '../components/common/Loading';
import Alert from '../components/common/Alert';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import { ChangePasswordForm } from '../components/profile';
import { getImageUrl } from '../util/imageUrl';
import { Navbar, Footer } from '../components/common';

const ProfilePage = () => {
  const dispatch = useDispatch();
  const { user, loading, error, successMessage } = useSelector(state => state.profile);

  const [activeTab, setActiveTab] = useState('info');
  const [isEditing, setIsEditing] = useState(false);

  // Stats
  const [purchasedCount, setPurchasedCount] = useState(0);

  // Coupons
  const [coupons, setCoupons] = useState([]);
  const [couponsLoading, setCouponsLoading] = useState(false);

  // Reviews
  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);

  // Form
  const [formData, setFormData] = useState({ fullName: '', phone: '', address: '' });
  const [imagePreview, setImagePreview] = useState(null);
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarError, setAvatarError] = useState('');
  const [validationErrors, setValidationErrors] = useState({});

  // Initial data fetch
  useEffect(() => {
    dispatch(fetchProfile());

    const fetchStats = async () => {
      try {
        const res = await getMyCourses();
        if (res.data?.success) {
          setPurchasedCount(res.data.data.filter(e => e.course).length);
        }
      } catch (err) {
        console.error('Lỗi khi tải số lượng khóa học:', err);
      }
    };
    fetchStats();
  }, [dispatch]);

  // Fetch coupons/reviews lazily when tab changes
  useEffect(() => {
    if (activeTab === 'vouchers' && coupons.length === 0) {
      setCouponsLoading(true);
      profileAPI.getUserCoupons()
        .then(res => { if (res.success) setCoupons(res.data); })
        .catch(err => console.error('Lỗi khi tải mã giảm giá:', err))
        .finally(() => setCouponsLoading(false));
    }

    if (activeTab === 'reviews' && reviews.length === 0) {
      setReviewsLoading(true);
      profileAPI.getUserReviews()
        .then(res => { if (res.success) setReviews(res.data); })
        .catch(err => console.error('Lỗi khi tải đánh giá:', err))
        .finally(() => setReviewsLoading(false));
    }
  }, [activeTab]);

  // Sync form with profile user data
  useEffect(() => {
    if (user) {
      setFormData({
        fullName: user.full_name || '',
        phone: user.phone || '',
        address: user.address || ''
      });
      setImagePreview(user.image ? getImageUrl(user.image) : null);
      setAvatarFile(null);
      setAvatarError('');
      setValidationErrors({});
    }
  }, [user]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (validationErrors[name]) {
      setValidationErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    setAvatarError('');
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setAvatarError('Tập tin phải là một file ảnh (png, jpeg, webp,...)');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setAvatarError('Kích thước ảnh không được vượt quá 2MB');
      return;
    }
    setAvatarFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setImagePreview(reader.result);
    reader.readAsDataURL(file);
  };

  const validateForm = () => {
    const errors = {};
    if (!formData.fullName.trim()) errors.fullName = 'Vui lòng nhập họ và tên';
    if (formData.phone && !/^[0-9]{10}$/.test(formData.phone.replace(/\D/g, '')))
      errors.phone = 'Số điện thoại phải có 10 chữ số';
    if (formData.address && formData.address.length < 5)
      errors.address = 'Địa chỉ phải có ít nhất 5 ký tự';
    return errors;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (avatarError) return;
    const errors = validateForm();
    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return;
    }

    try {
      let finalAvatarUrl = imagePreview;

      // Upload directly to Cloudflare R2 if a new file was selected
      if (avatarFile) {
        const uploadRes = await profileAPI.uploadAvatar(avatarFile);
        if (uploadRes.success) {
          finalAvatarUrl = uploadRes.url;
        } else {
          setAvatarError('Lỗi khi tải ảnh lên R2: ' + uploadRes.message);
          return;
        }
      }

      const resultAction = await dispatch(updateProfile({
        full_name: formData.fullName,
        phone: formData.phone,
        address: formData.address,
        profile_image: finalAvatarUrl
      }));

      if (updateProfile.fulfilled.match(resultAction)) {
        setIsEditing(false);
        // Refresh profile data to sync images everywhere
        dispatch(fetchProfile());
      }
    } catch (err) {
      console.error("Save profile error:", err);
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    if (user) {
      setFormData({ fullName: user.full_name || '', phone: user.phone || '', address: user.address || '' });
      setImagePreview(user.image ? getImageUrl(user.image) : null);
      setAvatarFile(null);
      setAvatarError('');
      setValidationErrors({});
    }
  };

  if (loading && !user) {
    return <div className="min-h-screen bg-[#F4F6FA] flex items-center justify-center"><Loading /></div>;
  }

  const formatDiscount = (coupon) => {
    if (coupon.type === 'percent') return `${coupon.value}%`;
    return `${coupon.value.toLocaleString('vi-VN')}đ`;
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return 'Không giới hạn';
    return new Date(dateStr).toLocaleDateString('vi-VN');
  };

  const isCouponExpired = (coupon) => {
    if (!coupon.expiresAt) return false;
    return new Date(coupon.expiresAt) < new Date();
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] font-[Be_Vietnam_Pro,sans-serif] pt-[76px] flex flex-col justify-between">
      <div className="flex-grow pb-16">
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 pt-8">

          {user && (
            <>
              {/* Header Banner */}
              <div className="bg-gradient-to-r from-[#0f172a] to-[#1e293b] rounded-3xl p-8 mb-8 text-white shadow-[0_8px_30px_rgba(15,23,42,0.15)] flex flex-col md:flex-row justify-between items-center gap-6 relative overflow-hidden border border-slate-800">
                <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,0.4) 1px, transparent 0)', backgroundSize: '16px 16px' }}></div>

                <div className="flex items-center gap-6 relative z-10">
                  <div className="w-24 h-24 rounded-full border-4 border-white bg-white/20 flex items-center justify-center text-white text-4xl font-bold overflow-hidden shadow-lg shrink-0">
                    {imagePreview ? (
                      <img src={getImageUrl(imagePreview)} alt="avatar" className="w-full h-full object-cover" />
                    ) : (
                      (user.full_name || user.email || 'U').charAt(0).toUpperCase()
                    )}
                  </div>
                  <div>
                    <h1 className="text-2xl font-bold tracking-wide mb-1">{user.full_name || 'Học viên UTE'}</h1>
                    <p className="text-white/80 text-sm font-medium">{user.email}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3 bg-white/10 px-6 py-4 rounded-2xl border border-white/10 relative z-10 shrink-0">
                  <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center text-white">
                    <BookOpen size={20} />
                  </div>
                  <div>
                    <p className="text-xs text-white/70 uppercase font-semibold tracking-wider">Khóa học đã mua</p>
                    <p className="text-2xl font-black">{purchasedCount}</p>
                  </div>
                </div>
              </div>

              {/* Tabs */}
              <div className="flex gap-1 border-b border-slate-200 mb-8 overflow-x-auto pb-0">
                {[
                  { key: 'info', icon: <User size={15} />, label: 'Thông Tin' },
                  { key: 'password', icon: <Lock size={15} />, label: 'Đổi Mật Khẩu' },
                  { key: 'vouchers', icon: <Ticket size={15} />, label: 'Phiếu Giảm Giá' },
                  { key: 'reviews', icon: <MessageSquare size={15} />, label: 'Đánh Giá' },
                ].map(tab => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => { setActiveTab(tab.key); if (tab.key !== 'info') setIsEditing(false); }}
                    className={`flex items-center gap-2 px-5 py-3 text-sm font-bold border-b-2 transition-all shrink-0 ${activeTab === tab.key
                        ? 'border-[#ff4f5a] text-[#ff4f5a]'
                        : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-200'
                      }`}
                  >
                    {tab.icon}
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Alerts */}
              {error && (
                <div className="mb-6">
                  <Alert type="error" message={error} onClose={() => dispatch(clearError())} />
                </div>
              )}
              {successMessage && (
                <div className="mb-6">
                  <Alert type="success" message={successMessage} onClose={() => dispatch(clearSuccessMessage())} />
                </div>
              )}

              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-8">

                {/* ─── TAB: THÔNG TIN ─── */}
                {activeTab === 'info' && (
                  <form onSubmit={handleSave} className="space-y-5">
                    <div className="flex justify-between items-center mb-6">
                      <div>
                        <h2 className="text-xl font-bold text-slate-900">Thông Tin Cá Nhân</h2>
                        <p className="text-slate-500 text-sm mt-0.5">Cập nhật thông tin tài khoản của bạn</p>
                      </div>
                      {!isEditing ? (
                        <button
                          type="button"
                          onClick={() => setIsEditing(true)}
                          className="flex items-center gap-1.5 px-4 py-2 bg-gradient-to-r from-[#ff4f5a] to-[#ff7e86] text-white hover:opacity-90 transition-all font-semibold rounded-xl text-sm shadow-sm"
                        >
                          <Edit3 size={15} /> Chỉnh sửa
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={handleCancel}
                          className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-600 transition-colors font-medium rounded-lg text-sm"
                        >
                          <X size={15} /> Hủy
                        </button>
                      )}
                    </div>

                    {/* Avatar section (only in edit mode) */}
                    {isEditing && (
                      <div className="flex flex-col items-center p-4 bg-slate-50 rounded-2xl border border-dashed border-slate-200 mb-4">
                        <div className="w-20 h-20 rounded-full border border-slate-200 overflow-hidden mb-3 bg-slate-100 flex items-center justify-center">
                          {imagePreview
                            ? <img src={getImageUrl(imagePreview)} alt="preview" className="w-full h-full object-cover" />
                            : <User size={30} className="text-slate-400" />}
                        </div>
                        <label className="cursor-pointer bg-white border border-slate-200 text-[#ff4f5a] hover:bg-slate-50 font-semibold px-4 py-2 rounded-xl text-xs shadow-sm transition-colors">
                          Thay đổi ảnh đại diện
                          <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                        </label>
                        {avatarError && <p className="text-xs text-red-500 font-bold mt-2">{avatarError}</p>}
                        <p className="text-slate-400 text-[10px] mt-1">Hỗ trợ JPG, PNG, WEBP. Tối đa 2MB.</p>
                      </div>
                    )}

                    {/* Họ và tên */}
                    <div className="p-4 rounded-xl border border-slate-100 bg-[#FFF1F2]/30 flex items-start gap-4">
                      <div className="w-10 h-10 rounded-xl bg-[#FFEAEB] text-[#ff4f5a] flex items-center justify-center shrink-0 mt-0.5">
                        <User size={18} />
                      </div>
                      <div className="w-full">
                        <span className="text-[10px] font-bold text-slate-400 tracking-widest uppercase block mb-1">Họ và tên</span>
                        {!isEditing
                          ? <p className="text-slate-800 font-bold text-base">{user.full_name || 'Chưa cập nhật'}</p>
                          : <Input type="text" name="fullName" placeholder="Nhập họ và tên" value={formData.fullName} onChange={handleChange} error={validationErrors.fullName} required />}
                      </div>
                    </div>

                    {/* Email */}
                    <div className="p-4 rounded-xl border border-slate-100 bg-[#FFF1F2]/30 flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-[#FFEAEB] text-[#ff4f5a] flex items-center justify-center shrink-0">
                        <Mail size={18} />
                      </div>
                      <div className="w-full flex items-center justify-between gap-4">
                        <div>
                          <span className="text-[10px] font-bold text-slate-400 tracking-widest uppercase block mb-1">Email</span>
                          <p className="text-slate-800 font-bold text-base">{user.email}</p>
                        </div>
                        <span className="px-2.5 py-1 bg-green-50 text-green-600 border border-green-200/60 rounded-full text-xs font-semibold shrink-0">Đã xác thực</span>
                      </div>
                    </div>

                    {/* Số điện thoại */}
                    <div className="p-4 rounded-xl border border-slate-100 bg-[#FFF1F2]/30 flex items-start gap-4">
                      <div className="w-10 h-10 rounded-xl bg-[#FFEAEB] text-[#ff4f5a] flex items-center justify-center shrink-0 mt-0.5">
                        <Phone size={18} />
                      </div>
                      <div className="w-full">
                        <span className="text-[10px] font-bold text-slate-400 tracking-widest uppercase block mb-1">Số điện thoại</span>
                        {!isEditing
                          ? <p className="text-slate-800 font-bold text-base">{user.phone || 'Chưa cập nhật'}</p>
                          : <Input type="tel" name="phone" placeholder="Nhập số điện thoại" value={formData.phone} onChange={handleChange} error={validationErrors.phone} />}
                      </div>
                    </div>

                    {/* Địa chỉ */}
                    <div className="p-4 rounded-xl border border-slate-100 bg-[#FFF1F2]/30 flex items-start gap-4">
                      <div className="w-10 h-10 rounded-xl bg-[#FFEAEB] text-[#ff4f5a] flex items-center justify-center shrink-0 mt-0.5">
                        <MapPin size={18} />
                      </div>
                      <div className="w-full">
                        <span className="text-[10px] font-bold text-slate-400 tracking-widest uppercase block mb-1">Địa chỉ liên hệ</span>
                        {!isEditing
                          ? <p className="text-slate-800 font-bold text-base">{user.address || 'Chưa cập nhật'}</p>
                          : (
                            <>
                              <textarea
                                name="address"
                                placeholder="Nhập địa chỉ"
                                value={formData.address}
                                onChange={handleChange}
                                rows="2"
                                className={`w-full px-3 py-2 border rounded-lg text-sm focus:outline-none focus:ring-1 focus:ring-[#ff4f5a] focus:border-[#ff4f5a] transition-colors ${validationErrors.address ? 'border-red-500' : 'border-slate-200'}`}
                              />
                              {validationErrors.address && <p className="mt-1 text-xs text-red-500 font-bold">{validationErrors.address}</p>}
                            </>
                          )}
                      </div>
                    </div>

                    {isEditing && (
                      <div className="pt-4 border-t border-slate-100">
                        <Button
                          type="submit"
                          variant="primary"
                          isLoading={loading}
                          className="w-full flex justify-center items-center gap-2 !py-3 !rounded-xl !font-bold !bg-gradient-to-r from-[#ff4f5a] to-[#ff7e86] hover:opacity-90 shadow-md shadow-red-200"
                        >
                          <Save size={18} />
                          Lưu Thay Đổi
                        </Button>
                      </div>
                    )}
                  </form>
                )}

                {/* ─── TAB: ĐỔI MẬT KHẨU ─── */}
                {activeTab === 'password' && (
                  <div>
                    <ChangePasswordForm />
                  </div>
                )}

                {/* ─── TAB: PHIẾU GIẢM GIÁ ─── */}
                {activeTab === 'vouchers' && (
                  <div>
                    <h2 className="text-xl font-bold text-slate-900 mb-1">Phiếu Giảm Giá Của Tôi</h2>
                    <p className="text-slate-500 text-sm mb-6">Danh sách mã giảm giá bạn có thể sử dụng</p>

                    {couponsLoading ? (
                      <div className="flex justify-center py-12"><Loading /></div>
                    ) : coupons.length === 0 ? (
                      <div className="text-center py-16">
                        <div className="w-16 h-16 bg-[#FFEAEB] rounded-full flex items-center justify-center mx-auto mb-4">
                          <Ticket size={28} className="text-[#ff7e86]" />
                        </div>
                        <p className="text-slate-500 font-medium">Bạn chưa có phiếu giảm giá nào</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {coupons.map((coupon) => {
                          const expired = isCouponExpired(coupon);
                          return (
                            <div
                              key={coupon._id}
                              className={`flex border rounded-2xl overflow-hidden relative ${!expired ? 'border-red-100 bg-[#FFF1F2]/50' : 'border-slate-200 bg-slate-50 opacity-55'
                                }`}
                            >
                              {/* Left badge */}
                              <div className={`w-28 flex flex-col justify-center items-center text-white p-4 shrink-0 ${!expired ? 'bg-gradient-to-br from-[#ff4f5a] to-[#ff7e86]' : 'bg-slate-400'
                                }`}>
                                <Ticket size={22} className="mb-1" />
                                <span className="text-xl font-black">{formatDiscount(coupon)}</span>
                                <span className="text-[10px] opacity-75 uppercase">Giảm</span>
                              </div>

                              {/* Right info */}
                              <div className="p-4 flex flex-col justify-between w-full">
                                <div>
                                  <div className="flex justify-between items-start gap-2 mb-2">
                                    <span className={`text-[11px] font-black font-mono border px-2 py-0.5 rounded-md tracking-wider ${!expired ? 'bg-[#FFEAEB] text-[#ff4f5a] border-[#FFE2E4]' : 'bg-slate-200 text-slate-500 border-slate-300'
                                      }`}>
                                      {coupon.code}
                                    </span>
                                    <span className={`text-[10px] font-bold shrink-0 ${!expired ? 'text-green-600' : 'text-red-400'}`}>
                                      {expired ? 'Hết hạn' : 'Khả dụng'}
                                    </span>
                                  </div>
                                  {coupon.minOrderAmount > 0 && (
                                    <p className="text-[11px] text-slate-500 font-medium">
                                      Đơn tối thiểu: {coupon.minOrderAmount.toLocaleString('vi-VN')}đ
                                    </p>
                                  )}
                                </div>
                                <p className="text-[10px] text-slate-400 mt-2 font-medium">
                                  Hạn dùng: {formatDate(coupon.expiresAt)}
                                </p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* ─── TAB: ĐÁNH GIÁ ─── */}
                {activeTab === 'reviews' && (
                  <div>
                    <h2 className="text-xl font-bold text-slate-900 mb-1">Đánh Giá Của Tôi</h2>
                    <p className="text-slate-500 text-sm mb-6">Các nhận xét bạn đã viết trên các khóa học</p>

                    {reviewsLoading ? (
                      <div className="flex justify-center py-12"><Loading /></div>
                    ) : reviews.length === 0 ? (
                      <div className="text-center py-16">
                        <div className="w-16 h-16 bg-[#FFEAEB] rounded-full flex items-center justify-center mx-auto mb-4">
                          <MessageSquare size={28} className="text-[#ff7e86]" />
                        </div>
                        <p className="text-slate-500 font-medium">Bạn chưa có đánh giá nào</p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {reviews.map((review) => (
                          <div key={review._id || review.id} className="p-5 border border-slate-100 bg-[#FFF1F2]/30 rounded-2xl flex gap-4">
                            <div className="w-10 h-10 rounded-xl bg-[#FFEAEB] text-[#ff4f5a] flex items-center justify-center shrink-0">
                              <MessageSquare size={18} />
                            </div>
                            <div className="w-full">
                              <div className="flex justify-between items-start flex-wrap gap-2 mb-2">
                                <h4 className="text-slate-800 font-bold text-[15px]">{review.courseTitle}</h4>
                                <span className="text-[11px] text-slate-400 font-medium shrink-0">
                                  {new Date(review.createdAt).toLocaleDateString('vi-VN')}
                                </span>
                              </div>

                              {/* Star rating */}
                              <div className="flex items-center gap-0.5 mb-2.5">
                                {[...Array(5)].map((_, i) => (
                                  <svg key={i}
                                    className={`w-3.5 h-3.5 ${i < review.rating ? 'text-amber-400 fill-amber-400' : 'text-slate-200 fill-slate-200'}`}
                                    xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
                                    <path d="M12 .587l3.668 7.431 8.2 1.191-5.934 5.787 1.4 8.168L12 18.896l-7.334 3.857 1.4-8.168L.132 9.209l8.2-1.191L12 .587z" />
                                  </svg>
                                ))}
                                <span className="ml-1.5 text-xs text-slate-500 font-semibold">{review.rating}/5</span>
                              </div>

                              {review.comment && (
                                <p className="text-sm text-slate-600 font-medium leading-relaxed">{review.comment}</p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

              </div>
            </>
          )}
        </div>
      </div>
      <Footer />
    </div>
  );
};

export default ProfilePage;
