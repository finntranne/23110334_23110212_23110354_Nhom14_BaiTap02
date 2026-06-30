import React, { useState, useEffect, useRef, useCallback } from "react";
import { useParams } from "react-router-dom";
import { fetchNotificationsSummary } from "../../../services/adminAPI";

const TAB_TITLES = {
  stats: "📊 Thống kê & Phân tích",
  products: "📚 Quản lý khóa học",
  coupons: "🎟️ Quản lý khuyến mãi",
  orders: "💳 Quản lý giao dịch",
  chat: "💬 Hỗ trợ học viên",
};

function timeAgo(date) {
  const now = Date.now();
  const d = new Date(date).getTime();
  const diff = Math.floor((now - d) / 1000);
  if (diff < 60) return `${diff} giây trước`;
  if (diff < 3600) return `${Math.floor(diff / 60)} phút trước`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} giờ trước`;
  return new Date(date).toLocaleDateString("vi-VN");
}

const TYPE_ICON = { order: "🛍️", cancel: "⚠️", review: "⭐", pending_course: "📝" };

export default function AdminHeader() {
  const { tab } = useParams();
  const activeTab = tab || "stats";

  const [showDropdown, setShowDropdown] = useState(false);
  const [summary, setSummary] = useState(null);
  const dropdownRef = useRef(null);
  const pollRef = useRef(null);

  const loadSummary = useCallback(async () => {
    try {
      const res = await fetchNotificationsSummary();
      setSummary(res.data.data);
    } catch (e) {
      console.error("Notification fetch failed:", e);
    }
  }, []);

  useEffect(() => {
    loadSummary();

    const handleUpdate = () => {
      loadSummary();
    };
    window.addEventListener("admin-notification-update", handleUpdate);

    pollRef.current = setInterval(loadSummary, 30000);
    return () => {
      clearInterval(pollRef.current);
      window.removeEventListener("admin-notification-update", handleUpdate);
    };
  }, [loadSummary]);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const totalBadge = summary ? (summary.newOrders + summary.cancelRequests + summary.newReviews + (summary.pendingCourses || 0)) : 0;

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

        {/* Bell */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setShowDropdown(!showDropdown)}
            className="relative w-10 h-10 rounded-xl bg-gray-50 border border-gray-200 flex items-center justify-center hover:bg-indigo-50 hover:border-indigo-300 transition-all">
            <span className="text-lg">🔔</span>
            {totalBadge > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[1.25rem] h-5 px-1 bg-red-500 text-white rounded-full text-xs font-bold flex items-center justify-center leading-none">
                {totalBadge > 99 ? "99+" : totalBadge}
              </span>
            )}
          </button>

          {/* Dropdown */}
          {showDropdown && (
            <div className="absolute right-0 top-14 w-96 rounded-2xl bg-white border border-gray-100 overflow-hidden z-50"
              style={{ boxShadow: "0 20px 60px rgba(0,0,0,0.15), 0 0 30px rgba(99,102,241,0.1)" }}>
              {/* Summary Stats */}
              <div className="px-5 py-4 bg-gradient-to-r from-indigo-600 to-violet-600">
                <p className="text-white font-bold text-sm mb-3">📋 Tổng quan thông báo</p>
                <div className="grid grid-cols-4 gap-2">
                  <div className="bg-white/20 rounded-xl px-2 py-1.5 text-center">
                    <p className="text-white text-base font-bold">{summary?.newOrders || 0}</p>
                    <p className="text-white/80 text-[10px]">Đơn mới</p>
                  </div>
                  <div className="bg-white/20 rounded-xl px-2 py-1.5 text-center">
                    <p className="text-white text-base font-bold">{summary?.cancelRequests || 0}</p>
                    <p className="text-white/80 text-[10px]">Yêu cầu hủy</p>
                  </div>
                  <div className="bg-white/20 rounded-xl px-2 py-1.5 text-center">
                    <p className="text-white text-base font-bold">{summary?.newReviews || 0}</p>
                    <p className="text-white/80 text-[10px]">Đánh giá</p>
                  </div>
                  <div className="bg-white/20 rounded-xl px-2 py-1.5 text-center border border-yellow-300/25 bg-yellow-500/10">
                    <p className="text-yellow-200 text-base font-bold">{summary?.pendingCourses || 0}</p>
                    <p className="text-yellow-100/90 text-[10px] font-semibold">Cần duyệt</p>
                  </div>
                </div>
              </div>

              {/* Notifications List */}
              <div className="max-h-72 overflow-y-auto">
                {(!summary?.notifications || summary.notifications.length === 0) ? (
                  <div className="flex flex-col items-center py-8 text-gray-400">
                    <span className="text-3xl mb-2">🔔</span>
                    <p className="text-sm">Không có thông báo mới</p>
                  </div>
                ) : (
                  summary.notifications.map(n => (
                    <div key={n.id} className="flex items-start gap-3 px-5 py-3.5 border-b border-gray-50 hover:bg-indigo-50/30 transition-colors">
                      <span className="text-xl flex-shrink-0 mt-0.5">{TYPE_ICON[n.type] || "🔔"}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-gray-800 font-medium leading-snug">{n.message}</p>
                        <p className="text-xs text-gray-400 mt-0.5">{timeAgo(n.time)}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
