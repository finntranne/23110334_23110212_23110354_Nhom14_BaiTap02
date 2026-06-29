import React, { useEffect } from "react";
import { useSelector } from "react-redux";
import { Navigate, useParams, useNavigate } from "react-router-dom";
import TeacherSidebar from "./components/TeacherSidebar";
import TeacherHeader from "./components/TeacherHeader";
import TeacherStatsTab from "./tabs/TeacherStatsTab";
import TeacherCoursesTab from "./tabs/course/TeacherCoursesTab";
import TeacherCouponsTab from "./tabs/TeacherCouponsTab";
import StudentsTab from "./tabs/StudentsTab";
import InteractionTab from "./tabs/InteractionTab";
import toast from "react-hot-toast";

const TAB_COMPONENTS = {
  stats: TeacherStatsTab,
  courses: TeacherCoursesTab,
  coupons: TeacherCouponsTab,
  students: StudentsTab,
  interaction: InteractionTab,
};

export default function TeacherPage() {
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const { tab } = useParams();
  const navigate = useNavigate();

  // Chặn nếu bị ban và hiển thị thông báo
  useEffect(() => {
    if (isAuthenticated && user?.isBanned) {
      toast.error("Tài khoản của bạn đã bị khóa vui lòng liên hệ quản trị viên để hỗ trợ", {
        id: "teacher-banned-toast",
        duration: 4000,
      });
      navigate("/", { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  // Guard: must be authenticated
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Guard: must be teacher or admin
  const role = user?.role?.toLowerCase();
  if (role !== "teacher" && role !== "admin") {
    return <Navigate to="/" replace />;
  }

  if (user?.isBanned) {
    return null; // Tránh render giao diện khi đang redirect
  }

  // Redirect unknown tabs to stats
  const validTabs = Object.keys(TAB_COMPONENTS);
  if (tab && !validTabs.includes(tab)) {
    return <Navigate to="/teacher/stats" replace />;
  }

  const activeTab = tab || "stats";
  const ActiveComponent = TAB_COMPONENTS[activeTab] || TeacherStatsTab;

  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* Sidebar */}
      <TeacherSidebar activeTab={activeTab} />

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        <TeacherHeader />

        {/* Content */}
        <main className="flex-1 p-6 overflow-y-auto">
          <div className="max-w-7xl mx-auto">
            <ActiveComponent key={activeTab} />
          </div>
        </main>
      </div>
    </div>
  );
}
