import React from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useDispatch } from "react-redux";
import { logout } from "../../../redux/slices/authSlice";

const NAV_ITEMS = [
  { key: "stats", icon: "📊", label: "Thống kê & Phân tích" },
  { key: "products", icon: "📚", label: "Quản lý khóa học" },
  { key: "users", icon: "👥", label: "Quản lý người dùng" },
  { key: "coupons", icon: "🎟️", label: "Quản lý khuyến mãi" },
  { key: "orders", icon: "💳", label: "Quản lý giao dịch" },
  { key: "comments", icon: "⭐", label: "Quản lý đánh giá" },
  { key: "blogs", icon: "✍️", label: "Quản lý bài viết Blog" },
  { key: "chat", icon: "🎧", label: "Hỗ trợ học viên" },
];

export default function AdminSidebar({ activeTab }) {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  return (
    <aside className="w-64 flex-shrink-0 h-screen sticky top-0 flex flex-col"
      style={{
        background: "linear-gradient(180deg, #0f0c29 0%, #302b63 50%, #24243e 100%)",
        boxShadow: "4px 0 24px rgba(0,0,0,0.25)"
      }}>
      {/* Logo */}
      <div className="px-6 pt-8 pb-6 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white text-lg font-bold shadow-lg">
            🎓
          </div>
          <div>
            <p className="text-white font-bold text-sm leading-tight">UTE Tech</p>
            <p className="text-indigo-300 text-xs">Admin Dashboard</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
        <p className="text-white/30 text-xs font-semibold uppercase tracking-widest px-3 mb-3">Chức năng</p>
        {NAV_ITEMS.map(item => {
          const isActive = activeTab === item.key;
          return (
            <button
              key={item.key}
              onClick={() => navigate(`/admin/${item.key}`)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 group ${isActive
                ? "text-white shadow-lg"
                : "text-white/60 hover:text-white hover:bg-white/10"
                }`}
              style={isActive ? {
                background: "linear-gradient(90deg, rgba(99,102,241,0.9), rgba(139,92,246,0.7))",
                boxShadow: "0 4px 15px rgba(99,102,241,0.4)"
              } : {}}>
              <span className={`text-lg transition-transform duration-200 ${isActive ? "scale-110" : "group-hover:scale-110"}`}>
                {item.icon}
              </span>
              <span>{item.label}</span>
              {isActive && (
                <span className="ml-auto w-1.5 h-1.5 rounded-full bg-white" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom */}
      <div className="px-3 pb-6 space-y-2 border-t border-white/10 pt-4">
        <button
          onClick={() => navigate("/")}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-white/60 hover:text-white hover:bg-white/10 transition-all duration-200">
          <span className="text-lg">🏠</span>
          <span>Về trang chủ</span>
        </button>
        <button
          onClick={() => { dispatch(logout()); navigate("/login"); }}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-red-400 hover:text-red-300 hover:bg-red-400/10 transition-all duration-200">
          <span className="text-lg">🚪</span>
          <span>Đăng xuất</span>
        </button>
      </div>
    </aside>
  );
}
