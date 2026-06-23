import React, { useEffect } from "react";
import { useParams } from "react-router-dom";
import { useSelector, useDispatch } from "react-redux";
import { fetchProfile } from "../../../redux/slices/profileSlice";
import NotificationDropdown from "../../../components/common/NotificationDropdown";
import { getImageUrl } from "../../../util/imageUrl";

const TAB_TITLES = {
  stats: "📊 Thống kê cá nhân",
  courses: "📚 Quản lý khóa học",
  coupons: "🏷️ Quản lý coupon",
  students: "👨‍🎓 Quản lý học viên",
  interaction: "💬 Tương tác & Hỗ trợ",
};

export default function TeacherHeader() {
  const { tab } = useParams();
  const activeTab = tab || "stats";
  const { user } = useSelector((state) => state.auth);
  const { user: profileUser } = useSelector((state) => state.profile);
  const dispatch = useDispatch();

  // Fetch profile if not loaded
  useEffect(() => {
    if (!profileUser) {
      dispatch(fetchProfile());
    }
  }, [profileUser, dispatch]);

  return (
    <header
      className="sticky top-0 z-30 flex items-center justify-between px-8 py-4 bg-white border-b border-gray-100"
      style={{ boxShadow: "0 2px 20px rgba(0,0,0,0.06)" }}
    >
      {/* Title */}
      <div>
        <h1 className="text-xl font-bold text-gray-900">{TAB_TITLES[activeTab] || "Teacher"}</h1>
        <p className="text-xs text-gray-400 mt-0.5">
          Quản lý giảng dạy ·{" "}
          {new Date().toLocaleDateString("vi-VN", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
          })}
        </p>
      </div>

      {/* Right side */}
      <div className="flex items-center gap-4">
        {/* Status badge */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-cyan-50 border border-cyan-200">
          <span className="w-2 h-2 rounded-full bg-cyan-500 animate-pulse" />
          <span className="text-xs font-semibold text-cyan-700">Giảng viên đang hoạt động</span>
        </div>

        {/* Notifications Dropdown */}
        <NotificationDropdown lightBg={true} />

        {/* Avatar */}
        <div className="flex items-center gap-2">
          <div
            className="w-9 h-9 rounded-full flex items-center justify-center text-white text-sm font-bold overflow-hidden"
            style={{ background: "linear-gradient(135deg, #06b6d4, #3b82f6)" }}
          >
            {(user?.image || profileUser?.image) ? (
              <img src={getImageUrl(user?.image || profileUser?.image)} alt="avatar" className="w-full h-full object-cover" />
            ) : (
              (profileUser?.full_name || user?.fullName || user?.email || "T").substring(0, 1).toUpperCase()
            )}
          </div>
          <div className="hidden md:block">
            <p className="text-xs font-semibold text-gray-800 leading-tight">
              {profileUser?.full_name || user?.fullName || "Giảng viên"}
            </p>
            <p className="text-[10px] text-gray-400">Teacher</p>
          </div>
        </div>
      </div>
    </header>
  );
}
