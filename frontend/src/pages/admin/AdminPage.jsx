import React, { useState } from "react";
import { useSelector } from "react-redux";
import { Navigate } from "react-router-dom";
import AdminSidebar from "./components/AdminSidebar";
import AdminHeader from "./components/AdminHeader";
import StatsTab from "./tabs/StatsTab";
import ProductsTab from "./tabs/ProductsTab";
import CouponsTab from "./tabs/CouponsTab";
import OrdersTab from "./tabs/OrdersTab";
import ChatTab from "./tabs/ChatTab";

const TAB_COMPONENTS = {
  stats: StatsTab,
  products: ProductsTab,
  coupons: CouponsTab,
  orders: OrdersTab,
  chat: ChatTab,
};

export default function AdminPage() {
  const { user, isAuthenticated } = useSelector(state => state.auth);
  const [activeTab, setActiveTab] = useState("stats");

  // Guard: must be authenticated and admin
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  if (user && user.role?.toLowerCase() !== "admin") {
    return <Navigate to="/" replace />;
  }

  const ActiveComponent = TAB_COMPONENTS[activeTab] || StatsTab;

  return (
    <div className="flex min-h-screen bg-gray-50">
      {/* Sidebar */}
      <AdminSidebar activeTab={activeTab} onTabChange={setActiveTab} />

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        <AdminHeader activeTab={activeTab} />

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
