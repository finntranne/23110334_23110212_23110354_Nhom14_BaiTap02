import React from "react";
import { useSelector } from "react-redux";
import { Navigate, useParams } from "react-router-dom";
import TeacherSidebar from "./components/TeacherSidebar";
import TeacherHeader from "./components/TeacherHeader";
import TeacherStatsTab from "./tabs/TeacherStatsTab";
import TeacherCoursesTab from "./tabs/course/TeacherCoursesTab";
import TeacherCouponsTab from "./tabs/TeacherCouponsTab";
import StudentsTab from "./tabs/StudentsTab";
import InteractionTab from "./tabs/InteractionTab";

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

  // Guard: must be authenticated
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Guard: must be teacher or admin
  const role = user?.role?.toLowerCase();
  if (role !== "teacher" && role !== "admin") {
    return <Navigate to="/" replace />;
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
