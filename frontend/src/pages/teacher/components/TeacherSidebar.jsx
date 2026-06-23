import React from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { logout } from "../../../redux/slices/authSlice";

const NAV_ITEMS = [
  { key: "stats", icon: "📊", label: "Thống kê cá nhân" },
  { key: "courses", icon: "📚", label: "Quản lý khóa học" },
  { key: "coupons", icon: "🏷️", label: "Quản lý coupon" },
  { key: "students", icon: "👨‍🎓", label: "Quản lý học viên" },
  { key: "interaction", icon: "💬", label: "Tương tác & Hỗ trợ" },
];

export default function TeacherSidebar({ activeTab }) {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  return (
    <aside
      className="w-64 flex-shrink-0 h-screen sticky top-0 flex flex-col"
      style={{
        background: "linear-gradient(180deg, #0a0f1e 0%, #1a1040 50%, #0d1a2e 100%)",
        boxShadow: "4px 0 24px rgba(0,0,0,0.3)",
      }}
    >
      {/* Logo */}
      <div className="px-6 pt-8 pb-6 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center text-white text-lg font-bold shadow-lg"
            style={{ background: "linear-gradient(135deg, #06b6d4, #3b82f6)" }}
          >
            👨‍🏫
          </div>
          <div>
            <p className="text-white font-bold text-sm leading-tight">UTE Tech</p>
            <p className="text-cyan-300 text-xs">Teacher Dashboard</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
        <p className="text-white/30 text-xs font-semibold uppercase tracking-widest px-3 mb-3">
          Chức năng
        </p>
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.key;
          return (
            <button
              key={item.key}
              onClick={() => navigate(`/teacher/${item.key}`)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 group ${isActive
                  ? "text-white shadow-lg"
                  : "text-white/60 hover:text-white hover:bg-white/10"
                }`}
              style={
                isActive
                  ? {
                    background:
                      "linear-gradient(90deg, rgba(6,182,212,0.85), rgba(59,130,246,0.7))",
                    boxShadow: "0 4px 15px rgba(6,182,212,0.35)",
                  }
                  : {}
              }
            >
              <span
                className={`text-lg transition-transform duration-200 ${isActive ? "scale-110" : "group-hover:scale-110"
                  }`}
              >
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
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-white/60 hover:text-white hover:bg-white/10 transition-all duration-200"
        >
          <span className="text-lg">🏠</span>
          <span>Về trang chủ</span>
        </button>
        <button
          onClick={() => {
            dispatch(logout());
            navigate("/login");
          }}
          className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium text-red-400 hover:text-red-300 hover:bg-red-400/10 transition-all duration-200"
        >
          <span className="text-lg">🚪</span>
          <span>Đăng xuất</span>
        </button>
      </div>
    </aside>
  );
}
