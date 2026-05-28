import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { setIsEditing } from '../../redux/slices/profileSlice';
import Button from '../common/Button';
import Loading from '../common/Loading';
import { User, Mail, Phone, MapPin, Calendar, ShieldCheck, Edit3 } from 'lucide-react';

/**
 * Component hiển thị thông tin profile
 */
const ProfileCard = () => {
  const dispatch = useDispatch();
  const { user, loading } = useSelector(state => state.profile);

  if (loading && !user) {
    return <Loading />;
  }

  if (!user) {
    return (
      <div className="bg-white rounded-[16px] border border-[#E8ECF0] shadow-sm p-10 text-center">
        <p className="text-[#718096] text-lg">Không có thông tin hồ sơ</p>
      </div>
    );
  }

  const handleEditClick = () => {
    dispatch(setIsEditing(true));
  };

  return (
    <div className="bg-white rounded-[20px] shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-[#E8ECF0] overflow-hidden">
      {/* Banner */}
      <div className="h-32 bg-gradient-to-r from-[#021B33] via-[#0C447C] to-[#185FA5] relative">
        <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,0.4) 1px, transparent 0)', backgroundSize: '20px 20px' }}></div>
      </div>
      
      <div className="px-8 pb-8">
        {/* Avatar & Action */}
        <div className="flex justify-between items-end -mt-16 mb-8 relative z-10">
          <div className="w-32 h-32 rounded-full border-4 border-white bg-gradient-to-br from-[#378ADD] to-[#185FA5] flex items-center justify-center text-white text-5xl font-bold shadow-md">
            {user.image ? (
              <img src={user.image} alt="avatar" className="w-full h-full rounded-full object-cover" />
            ) : (
              (user.full_name || user.email || 'U').charAt(0).toUpperCase()
            )}
          </div>
          <button
            onClick={handleEditClick}
            className="flex items-center gap-2 bg-[#F4F6FA] text-[#185FA5] hover:bg-[#E6F1FB] hover:text-[#0C447C] transition-colors font-semibold px-5 py-2.5 rounded-[10px] border border-[#DCE4ED] shadow-sm"
          >
            <Edit3 size={18} />
            Chỉnh sửa
          </button>
        </div>

        {/* Header Info */}
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-[#042C53] mb-2">{user.full_name || 'Học viên UTE'}</h2>
          <div className="flex items-center gap-3">
            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
              user.is_active ? 'bg-[#EAF3DE] text-[#3B6D11]' : 'bg-[#FEE2E2] text-[#991B1B]'
            }`}>
              <span className={`w-2 h-2 rounded-full ${user.is_active ? 'bg-[#5DCAA5]' : 'bg-[#EF4444]'}`}></span>
              {user.is_active ? 'Đang hoạt động' : 'Tạm khóa'}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#EEEDFE] text-[#534AB7] rounded-full text-xs font-semibold">
              <ShieldCheck size={14} />
              {user.role_id === 1 ? 'Quản trị viên' : 'Sinh viên'}
            </span>
          </div>
        </div>

        <hr className="border-[#E8ECF0] mb-8" />

        {/* Profile Info Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-y-8 gap-x-12">
          {/* Email */}
          <div className="flex gap-4">
            <div className="w-12 h-12 rounded-[12px] bg-[#F4F6FA] text-[#718096] flex items-center justify-center shrink-0">
              <Mail size={22} />
            </div>
            <div>
              <p className="text-sm font-medium text-[#718096] mb-1">Địa chỉ Email</p>
              <p className="text-[#1A1A2E] font-semibold text-[15px]">{user.email}</p>
            </div>
          </div>

          {/* Phone */}
          <div className="flex gap-4">
            <div className="w-12 h-12 rounded-[12px] bg-[#F4F6FA] text-[#718096] flex items-center justify-center shrink-0">
              <Phone size={22} />
            </div>
            <div>
              <p className="text-sm font-medium text-[#718096] mb-1">Số điện thoại</p>
              <p className="text-[#1A1A2E] font-semibold text-[15px]">{user.phone || 'Chưa cập nhật'}</p>
            </div>
          </div>

          {/* Address */}
          <div className="flex gap-4 md:col-span-2">
            <div className="w-12 h-12 rounded-[12px] bg-[#F4F6FA] text-[#718096] flex items-center justify-center shrink-0">
              <MapPin size={22} />
            </div>
            <div>
              <p className="text-sm font-medium text-[#718096] mb-1">Địa chỉ liên hệ</p>
              <p className="text-[#1A1A2E] font-semibold text-[15px]">{user.address || 'Chưa cập nhật'}</p>
            </div>
          </div>

          {/* Joined Date */}
          <div className="flex gap-4">
            <div className="w-12 h-12 rounded-[12px] bg-[#F4F6FA] text-[#718096] flex items-center justify-center shrink-0">
              <Calendar size={22} />
            </div>
            <div>
              <p className="text-sm font-medium text-[#718096] mb-1">Ngày tham gia</p>
              <p className="text-[#1A1A2E] font-semibold text-[15px]">{new Date(user.createdAt).toLocaleDateString('vi-VN')}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfileCard;
