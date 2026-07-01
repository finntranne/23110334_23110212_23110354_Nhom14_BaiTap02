import React, { useState, useEffect, useCallback } from "react";
import { fetchAdminOrders, updateOrderStatus } from "../../../services/adminAPI";

const STATUS_CONFIG = {
  pending: { label: "Chờ thanh toán", color: "bg-amber-100 text-amber-700", dot: "bg-amber-500" },
  confirmed: { label: "Đã kích hoạt", color: "bg-emerald-100 text-emerald-700", dot: "bg-emerald-500" },
  completed: { label: "Đã thanh toán", color: "bg-emerald-100 text-emerald-700", dot: "bg-emerald-500" },
  cancelled: { label: "Đã hủy", color: "bg-red-100 text-red-600", dot: "bg-red-500" },
  failed: { label: "Thất bại", color: "bg-red-100 text-red-600", dot: "bg-red-500" },
};

const NEXT_STATUSES = {
  pending: ["completed", "cancelled"],
  confirmed: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
  failed: [],
};

const ALL_FILTER_TABS = [
  { key: "all", label: "Tất cả" },
  { key: "pending", label: "Chờ thanh toán" },
  { key: "cancelled", label: "Đã hủy" },
];

function formatVND(n) {
  if (!n) return "0đ";
  return Number(n).toLocaleString("vi-VN") + "đ";
}
function formatDate(d) {
  if (!d) return "—";
  return new Date(d).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric" });
}

export default function OrdersTab() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState("all");

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchAdminOrders(filterStatus !== "all" ? { status: filterStatus } : {});
      setOrders(res.data.data || []);
    } catch (e) { console.error(e); }
    setLoading(false);
  }, [filterStatus]);

  useEffect(() => { loadOrders(); }, [loadOrders]);

  const handleStatusChange = async (id, status) => {
    try {
      await updateOrderStatus(id, status);
      loadOrders();
    } catch (e) { alert("Lỗi: " + (e.response?.data?.message || e.message)); }
  };

  const shortId = (id) => id ? id.toString().slice(-8).toUpperCase() : "—";

  return (
    <div className="space-y-5">
      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {ALL_FILTER_TABS.map(tab => (
          <button key={tab.key} onClick={() => setFilterStatus(tab.key)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${filterStatus === tab.key ? "bg-indigo-600 text-white shadow" : "bg-white text-gray-600 border border-gray-200 hover:border-indigo-400"}`}>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Orders Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <th className="text-left px-5 py-3 font-semibold text-gray-600">Mã đơn</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Học viên</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Ngày đặt</th>
                <th className="text-right px-4 py-3 font-semibold text-gray-600">Giá trị</th>
                <th className="text-center px-4 py-3 font-semibold text-gray-600">Trạng thái</th>
                <th className="text-center px-4 py-3 font-semibold text-gray-600">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={6} className="text-center py-12">
                  <div className="flex justify-center"><div className="w-8 h-8 rounded-full border-4 border-indigo-400 border-t-transparent animate-spin" /></div>
                </td></tr>
              ) : orders.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-12 text-gray-400">Không có đơn hàng nào</td></tr>
              ) : orders.map(order => {
                const cfg = STATUS_CONFIG[order.status] || STATUS_CONFIG.pending;
                return (
                  <tr key={order._id} className="border-b border-gray-50 transition-colors hover:bg-indigo-50/20">
                    <td className="px-5 py-3">
                      <span className="font-mono font-semibold text-indigo-700">#{shortId(order._id)}</span>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-800">{order.userId?.fullName || "—"}</p>
                      <p className="text-xs text-gray-400">{order.userId?.email || "—"}</p>
                    </td>
                    <td className="px-4 py-3 text-gray-600 text-xs">{formatDate(order.createdAt)}</td>
                    <td className="px-4 py-3 text-right font-semibold text-gray-800">{formatVND(order.amount)}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${cfg.color}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
                        {cfg.label}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5 justify-center flex-wrap">
                        {NEXT_STATUSES[order.status]?.length > 0 && (
                          <select
                            value=""
                            onChange={e => { if (e.target.value) handleStatusChange(order._id, e.target.value); }}
                            className="border border-gray-200 rounded-lg px-2 py-1 text-xs text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-400 cursor-pointer bg-white">
                            <option value="">Chuyển sang...</option>
                            {NEXT_STATUSES[order.status].map(s => (
                              <option key={s} value={s}>{STATUS_CONFIG[s]?.label}</option>
                            ))}
                          </select>
                        )}
                        {order.status === "completed" && (
                          <span className="text-emerald-600 text-xs font-semibold">✓ Hoàn thành</span>
                        )}
                        {(order.status === "cancelled" || order.status === "failed") && (
                          <span className="text-red-500 text-xs font-semibold">✗ Đã hủy</span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
