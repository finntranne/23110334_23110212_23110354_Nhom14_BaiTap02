import React, { useState, useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Bell, Check, CheckCircle2 } from 'lucide-react';
import { fetchNotifications, markAsReadThunk, markAllAsReadThunk } from '../../redux/slices/notificationSlice';

const NotificationDropdown = ({ lightBg = false }) => {
  const dispatch = useDispatch();
  const { items, unreadCount, loading } = useSelector((state) => state.notification);
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleToggle = () => {
    setIsOpen(!isOpen);
    if (!isOpen && items.length === 0) {
      dispatch(fetchNotifications());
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

  const formatTime = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 60) return `${diffMins} phút trước`;
    if (diffHours < 24) return `${diffHours} giờ trước`;
    return `${diffDays} ngày trước`;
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
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#ff4f5a] text-[9px] font-bold text-white shadow-[0_0_10px_rgba(255,79,90,0.5)] leading-none">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-xl shadow-xl border border-slate-100 z-50 overflow-hidden animate-in fade-in slide-in-from-top-2">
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
          
          <div className="max-h-[400px] overflow-y-auto">
            {loading && items.length === 0 ? (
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
                      {notif.type === 'announcement' ? '📢' : notif.type === 'course' ? '📚' : notif.type === 'order' ? '💳' : '🔔'}
                    </div>
                    <div className="flex-1 min-w-0">
                      {/* Title */}
                      <p className={`text-sm ${!notif.isRead ? 'font-semibold text-slate-800' : 'text-slate-600'}`}>
                        {notif.title}
                      </p>
                      {/* Message */}
                      <p className={`text-xs mt-1.5 line-clamp-3 ${!notif.isRead ? 'text-slate-700' : 'text-slate-500'}`}>
                        {notif.message}
                      </p>
                      {/* Time */}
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
            )}
          </div>
          <div className="p-3 border-t border-slate-100 bg-slate-50 text-center text-xs text-slate-500">
            Thông báo được lưu trong 7 ngày
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationDropdown;
