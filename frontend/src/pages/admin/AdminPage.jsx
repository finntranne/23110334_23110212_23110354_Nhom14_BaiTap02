import React from "react";
import { useSelector } from "react-redux";
import { Navigate, useParams, useNavigate } from "react-router-dom";
import AdminSidebar from "./components/AdminSidebar";
import AdminHeader from "./components/AdminHeader";
import StatsTab from "./tabs/StatsTab";
import ProductsTab from "./tabs/ProductsTab";
import CouponsTab from "./tabs/CouponsTab";
import OrdersTab from "./tabs/OrdersTab";
import ChatTab from "./tabs/ChatTab";
import CommentsTab from "./tabs/CommentsTab";
import UsersTab from "./tabs/UsersTab";
import BlogsTab from "./tabs/BlogsTab";

const TAB_COMPONENTS = {
  stats: StatsTab,
  products: ProductsTab,
  users: UsersTab,
  coupons: CouponsTab,
  orders: OrdersTab,
  chat: ChatTab,
  comments: CommentsTab,
  blogs: BlogsTab,
};

export default function AdminPage() {
  const { user, isAuthenticated } = useSelector(state => state.auth);
  const { tab } = useParams();
  const navigate = useNavigate();

  // Guard: must be authenticated and admin
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  if (user && user.role?.toLowerCase() !== "admin") {
    return <Navigate to="/" replace />;
  }

  // Redirect unknown tabs to stats
  const validTabs = Object.keys(TAB_COMPONENTS);
  if (tab && !validTabs.includes(tab)) {
    return <Navigate to="/admin/stats" replace />;
  }

  const activeTab = tab || "stats";
  const ActiveComponent = TAB_COMPONENTS[activeTab] || StatsTab;

  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* Sidebar */}
      <AdminSidebar activeTab={activeTab} />

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        <AdminHeader />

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
