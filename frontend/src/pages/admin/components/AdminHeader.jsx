import React from "react";
import { useParams } from "react-router-dom";
import NotificationDropdown from "../../../components/common/NotificationDropdown";

const TAB_TITLES = {
  stats: "📊 Thống kê & Phân tích",
  products: "📚 Quản lý khóa học",
  coupons: "🎟️ Quản lý khuyến mãi",
  orders: "💳 Quản lý giao dịch",
  chat: "💬 Hỗ trợ học viên",
  comments: "⭐ Quản lý đánh giá",
  users: "👤 Quản lý người dùng",
};

export default function AdminHeader() {
  const { tab } = useParams();
  const activeTab = tab || "stats";

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between px-8 py-4 bg-white border-b border-gray-100"
      style={{ boxShadow: "0 2px 20px rgba(0,0,0,0.06)" }}>
      {/* Title */}
      <div>
        <h1 className="text-xl font-bold text-gray-900">{TAB_TITLES[activeTab] || "Admin"}</h1>
        <p className="text-xs text-gray-400 mt-0.5">Quản trị hệ thống · {new Date().toLocaleDateString("vi-VN", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</p>
      </div>

      {/* Right side */}
      <div className="flex items-center gap-4">
        {/* Status badge */}
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-xs font-semibold text-emerald-700">Admin đang hoạt động</span>
        </div>

        {/* Notifications Dropdown (Reused) */}
        <NotificationDropdown lightBg={true} isAdmin={true} />
      </div>
    </header>
  );
}
