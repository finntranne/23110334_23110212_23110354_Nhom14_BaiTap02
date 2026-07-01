import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { Bell, Check, CheckCircle2 } from 'lucide-react';
import { fetchNotifications, markAsReadThunk, markAllAsReadThunk } from '../../redux/slices/notificationSlice';
import { fetchNotificationsSummary } from '../../services/adminAPI';
import { formatTime } from '../../util/time';

const TYPE_ICON = {
  order: "💳",
  review: "💬",
  pending_course: "⏳",
  announcement: "📢",
  course: "📚",
  info: "🔔",
};

const NotificationDropdown = ({ lightBg = false, isAdmin = false }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { items, unreadCount, loading } = useSelector((state) => state.notification);
  const [isOpen, setIsOpen] = useState(false);
  const [adminSummary, setAdminSummary] = useState(null);
  const dropdownRef = useRef(null);
  const pollRef = useRef(null);

  // Load Admin notifications summary
  const loadAdminSummary = useCallback(async () => {
    try {
      const res = await fetchNotificationsSummary();
      setAdminSummary(res.data.data);
    } catch (e) {
      console.error("Failed to fetch admin notifications summary:", e);
    }
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Listen to admin update events
  useEffect(() => {
    if (!isAdmin) return;
    
    loadAdminSummary();

    const handleUpdate = () => {
      loadAdminSummary();
    };
    window.addEventListener("admin-notification-update", handleUpdate);

    pollRef.current = setInterval(loadAdminSummary, 30000);
    return () => {
      clearInterval(pollRef.current);
      window.removeEventListener("admin-notification-update", handleUpdate);
    };
  }, [isAdmin, loadAdminSummary]);

  const handleToggle = () => {
    setIsOpen(!isOpen);
    if (!isOpen) {
      if (isAdmin) {
        loadAdminSummary();
      } else if (items.length === 0) {
        dispatch(fetchNotifications());
      }
    }
  };

  const handleMarkAsRead = (id, e) => {
    e.stopPropagation();
    dispatch(markAsReadThunk(id));
  };

  const handleMarkAllAsRead = (e) => {
    e.stopPropagation();
    dispatch(markAllAsReadThunk());
  };


  // Badge count calculation
  const getBadgeCount = () => {
    if (isAdmin) {
      if (!adminSummary) return 0;
      return (adminSummary.newOrders || 0) + (adminSummary.newReviews || 0) + (adminSummary.pendingCourses || 0);
    }
    return unreadCount;
  };

  const badgeCount = getBadgeCount();

  const handleAdminNotifClick = (type) => {
    setIsOpen(false);
    if (type === "order") {
      navigate("/admin/orders");
    } else if (type === "review") {
      navigate("/admin/comments");
    } else if (type === "pending_course") {
      navigate("/admin/products");
    }
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button 
        onClick={handleToggle}
        className={`relative p-2 rounded-full transition-all hover:scale-105 focus:outline-none cursor-pointer ${
          lightBg 
            ? "text-slate-600 hover:text-slate-800 bg-slate-100 hover:bg-slate-200" 
            : "text-white/90 hover:text-white bg-[rgba(255,255,255,0.05)] hover:bg-[rgba(255,255,255,0.1)]"
        }`}
      >
        <Bell size={20} />
        {badgeCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#ff4f5a] text-[9px] font-bold text-white shadow-[0_0_10px_rgba(255,79,90,0.5)] leading-none">
            {badgeCount > 99 ? '99+' : badgeCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-xl shadow-xl border border-slate-100 z-50 overflow-hidden animate-in fade-in slide-in-from-top-2">
          {/* Header */}
          {isAdmin ? (
            <div className="px-5 py-4 bg-gradient-to-r from-indigo-600 to-violet-600">
              <p className="text-white font-bold text-sm mb-3">📋 Tổng quan thông báo</p>
              <div className="grid grid-cols-3 gap-2">
                <div className="bg-white/20 rounded-xl px-2 py-1.5 text-center cursor-pointer hover:bg-white/30 transition-all" onClick={() => handleAdminNotifClick("order")}>
                  <p className="text-white text-base font-bold">{adminSummary?.newOrders || 0}</p>
                  <p className="text-white/80 text-[10px]">Giao dịch mới</p>
                </div>
                <div className="bg-white/20 rounded-xl px-2 py-1.5 text-center cursor-pointer hover:bg-white/30 transition-all" onClick={() => handleAdminNotifClick("review")}>
                  <p className="text-white text-base font-bold">{adminSummary?.newReviews || 0}</p>
                  <p className="text-white/80 text-[10px]">Đánh giá</p>
                </div>
                <div className="bg-white/20 rounded-xl px-2 py-1.5 text-center border border-yellow-300/25 bg-yellow-500/10 cursor-pointer hover:bg-yellow-500/20 transition-all" onClick={() => handleAdminNotifClick("pending_course")}>
                  <p className="text-yellow-200 text-base font-bold">{adminSummary?.pendingCourses || 0}</p>
                  <p className="text-yellow-100/90 text-[10px] font-semibold">Cần duyệt</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between px-4 py-3 bg-slate-50 border-b border-slate-100">
              <h3 className="font-bold text-slate-800">Thông báo</h3>
              {unreadCount > 0 && (
                <button 
                  onClick={handleMarkAllAsRead}
                  className="text-xs text-[#072B59] hover:underline flex items-center gap-1"
                >
                  <CheckCircle2 size={14} /> Đánh dấu đã đọc
                </button>
              )}
            </div>
          )}
          
          {/* Content List */}
          <div className="max-h-[400px] overflow-y-auto">
            {isAdmin ? (
              // Admin notifications list
              (!adminSummary?.notifications || adminSummary.notifications.length === 0) ? (
                <div className="flex flex-col items-center py-8 text-slate-400">
                  <span className="text-3xl mb-2">🔔</span>
                  <p className="text-sm">Không có thông báo mới</p>
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {adminSummary.notifications.map((notif) => (
                    <li 
                      key={notif.id} 
                      className="p-4 hover:bg-slate-50 transition-colors cursor-pointer flex gap-3"
                      onClick={() => handleAdminNotifClick(notif.type)}
                    >
                      <div className="mt-1 flex-shrink-0 text-lg">
                        {TYPE_ICON[notif.type] || "🔔"}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-slate-700 leading-snug">
                          {notif.message}
                        </p>
                        <p className="text-xs text-slate-400 mt-1">
                          {formatTime(notif.time)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )
            ) : (
              // Personal/Teacher/Student notifications list
              loading && items.length === 0 ? (
                <div className="p-4 text-center text-sm text-slate-500">Đang tải...</div>
              ) : items.length === 0 ? (
                <div className="p-8 text-center text-slate-500">
                  <Bell size={32} className="mx-auto mb-3 text-slate-300" />
                  <p>Bạn không có thông báo nào trong 7 ngày qua.</p>
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {items.map((notif) => (
                    <li 
                      key={notif.id} 
                      className={`p-4 hover:bg-slate-50 transition-colors cursor-pointer flex gap-3 ${!notif.isRead ? 'bg-blue-50/30' : ''}`}
                      onClick={() => {
                        if (!notif.isRead) handleMarkAsRead(notif.id, { stopPropagation: () => {} });
                      }}
                    >
                      <div className="mt-1 flex-shrink-0 text-lg">
                        {TYPE_ICON[notif.type] || '🔔'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm ${!notif.isRead ? 'font-semibold text-slate-800' : 'text-slate-600'}`}>
                          {notif.title}
                        </p>
                        <p className={`text-xs mt-1.5 line-clamp-3 ${!notif.isRead ? 'text-slate-700' : 'text-slate-500'}`}>
                          {notif.message}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-2">
                          {formatTime(notif.createdAt)}
                        </p>
                      </div>
                      {!notif.isRead && (
                        <div className="flex-shrink-0 flex items-center">
                          <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )
            )}
          </div>
          
          <div className="p-3 border-t border-slate-100 bg-slate-50 text-center text-xs text-slate-500">
            {isAdmin ? "Thống kê thông báo hệ thống" : "Thông báo được lưu trong 7 ngày"}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationDropdown;
