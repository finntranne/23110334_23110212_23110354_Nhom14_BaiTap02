import React from "react";
import Sidebar from "../../../components/common/Sidebar";

const NAV_ITEMS = [
  { key: "stats", icon: "📊", label: "Thống kê cá nhân" },
  { key: "courses", icon: "📚", label: "Quản lý khóa học" },
  { key: "students", icon: "👨‍🎓", label: "Quản lý học viên" },
  { key: "interaction", icon: "💬", label: "Tương tác & Hỗ trợ" },
  { key: "blogs", icon: "✍️", label: "Quản lý bài viết Blog" },
];

export default function TeacherSidebar({ activeTab }) {
  return (
    <Sidebar
      activeTab={activeTab}
      navItems={NAV_ITEMS}
      basePath="/teacher"
      subTitle="Teacher Dashboard"
      subTitleColor="text-cyan-300"
      gradient="linear-gradient(180deg, #0a0f1e 0%, #1a1040 50%, #0d1a2e 100%)"
      activeGradient="linear-gradient(90deg, rgba(6,182,212,0.85), rgba(59,130,246,0.7))"
    />
  );
}
