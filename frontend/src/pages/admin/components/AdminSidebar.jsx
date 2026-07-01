import React from "react";
import Sidebar from "../../../components/common/Sidebar";

const NAV_ITEMS = [
  { key: "stats", icon: "📊", label: "Thống kê & Phân tích" },
  { key: "products", icon: "📚", label: "Quản lý khóa học" },
  { key: "users", icon: "👥", label: "Quản lý người dùng" },
  { key: "coupons", icon: "🎟️", label: "Quản lý khuyến mãi" },
  { key: "orders", icon: "💳", label: "Quản lý giao dịch" },
  { key: "comments", icon: "⭐", label: "Quản lý đánh giá" },
  { key: "chat", icon: "🎧", label: "Hỗ trợ học viên" },
];

export default function AdminSidebar({ activeTab }) {
  return (
    <Sidebar
      activeTab={activeTab}
      navItems={NAV_ITEMS}
      basePath="/admin"
      subTitle="Admin Dashboard"
      subTitleColor="text-indigo-300"
      gradient="linear-gradient(180deg, #0f0c29 0%, #302b63 50%, #24243e 100%)"
      activeGradient="linear-gradient(90deg, rgba(99,102,241,0.9), rgba(139,92,246,0.7))"
    />
  );
}
