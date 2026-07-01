import React from "react";
import { useSelector } from "react-redux";
import { Navigate, Outlet } from "react-router-dom";

export default function ProtectedRoute({ allowedRoles }) {
  const { isAuthenticated, user, loading } = useSelector((state) => state.auth);

  if (loading) {
    return <div className="p-8 text-center text-slate-500">Đang kiểm tra quyền truy cập...</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const role = user?.role?.toLowerCase();
  if (allowedRoles && !allowedRoles.map(r => r.toLowerCase()).includes(role)) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
