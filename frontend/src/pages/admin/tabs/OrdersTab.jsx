import React, { useState, useEffect, useCallback } from "react";
import { fetchAdminOrders, updateOrderStatus, approveCancelOrder, rejectCancelOrder } from "../../../services/adminAPI";

const STATUS_CONFIG = {
  pending: { label: "Chờ thanh toán", color: "bg-amber-100 text-amber-700", dot: "bg-amber-500" },
  confirmed: { label: "Đã kích hoạt", color: "bg-emerald-100 text-emerald-700", dot: "bg-emerald-500" },
  preparing: { label: "Đang chuẩn bị", color: "bg-gray-100 text-gray-600", dot: "bg-gray-400" },
  shipping: { label: "Đang giao", color: "bg-gray-100 text-gray-600", dot: "bg-gray-400" },
  completed: { label: "Đã giao", color: "bg-gray-100 text-gray-600", dot: "bg-gray-400" },
  cancelled: { label: "Đã hủy", color: "bg-red-100 text-red-600", dot: "bg-red-500" },
  failed: { label: "Thất bại", color: "bg-red-100 text-red-600", dot: "bg-red-500" },
  cancel_requested: { label: "Yêu cầu hoàn tiền", color: "bg-indigo-100 text-indigo-700", dot: "bg-indigo-500" },
};

const NEXT_STATUSES = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["cancelled"],
  preparing: [],
  shipping: [],
  completed: [],
  cancelled: [],
  failed: [],
  cancel_requested: [],
};

const ALL_FILTER_TABS = [
  { key: "all", label: "Tất cả" },
  { key: "pending", label: "Chờ thanh toán" },
  { key: "confirmed", label: "Đã kích hoạt" },
  { key: "cancel_requested", label: "💬 Yêu cầu hoàn tiền" },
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
  const [viewReason, setViewReason] = useState(null);
  const [rejectModal, setRejectModal] = useState(null);
  const [rejectReason, setRejectReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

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

  const handleApproveCancel = async (id) => {
    setSubmitting(true);
    try {
      await approveCancelOrder(id);
      loadOrders();
    } catch (e) { alert("Lỗi: " + (e.response?.data?.message || e.message)); }
    setSubmitting(false);
  };

  const handleRejectCancel = async () => {
    if (!rejectReason.trim()) { alert("Vui lòng nhập lý do từ chối"); return; }
    setSubmitting(true);
    try {
      await rejectCancelOrder(rejectModal._id, rejectReason);
      setRejectModal(null);
      setRejectReason("");
      loadOrders();
    } catch (e) { alert("Lỗi: " + (e.response?.data?.message || e.message)); }
    setSubmitting(false);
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
                const isCancelReq = order.status === "cancel_requested";
                const cfg = STATUS_CONFIG[order.status] || STATUS_CONFIG.pending;
                return (
                  <tr key={order._id}
                    className={`border-b border-gray-50 transition-colors ${isCancelReq ? "bg-amber-50" : "hover:bg-indigo-50/20"}`}>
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
                        {/* Normal order status change */}
                        {!isCancelReq && NEXT_STATUSES[order.status]?.length > 0 && (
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
                        {/* Cancel request actions */}
                        {isCancelReq && (
                          <>
                            <button onClick={() => setViewReason(order)}
                              className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 text-xs font-semibold hover:bg-amber-100 transition-colors">
                              Xem lý do
                            </button>
                            <button onClick={() => handleApproveCancel(order._id)} disabled={submitting}
                              className="px-2.5 py-1 rounded-lg bg-red-500 text-white text-xs font-semibold hover:bg-red-600 transition-colors disabled:opacity-60">
                              Duyệt hoàn tiền
                            </button>
                            <button onClick={() => { setRejectModal(order); setRejectReason(""); }}
                              className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100 transition-colors">
                              Từ chối
                            </button>
                          </>
                        )}
                        {order.status === "completed" && (
                          <span className="text-emerald-600 text-xs font-semibold">✓ Hoàn thành</span>
                        )}
                        {(order.status === "cancelled" || order.status === "failed") && (
                          <span className="text-red-500 text-xs font-semibold">✗ Đã hoàn tiền / Hủy</span>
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

      {/* View Cancel Reason Modal */}
      {viewReason && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full mx-4">
            <h3 className="text-lg font-bold text-gray-800 mb-3">💬 Lý do yêu cầu hoàn tiền</h3>
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-5">
              <p className="text-sm text-amber-800">{viewReason.cancelReason || "Học viên không để lại lý do."}</p>
            </div>
            <div className="text-sm text-gray-500 mb-5">
              <p><span className="font-semibold text-gray-700">Học viên:</span> {viewReason.userId?.fullName || "—"}</p>
              <p><span className="font-semibold text-gray-700">Email:</span> {viewReason.userId?.email || "—"}</p>
              <p><span className="font-semibold text-gray-700">Giá trị đơn:</span> {formatVND(viewReason.amount)}</p>
            </div>
            <button onClick={() => setViewReason(null)}
              className="w-full py-2.5 rounded-xl bg-gray-100 text-gray-700 font-semibold hover:bg-gray-200 transition-colors">
              Đóng
            </button>
          </div>
        </div>
      )}

      {/* Reject Cancel Modal */}
      {rejectModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full mx-4">
            <h3 className="text-lg font-bold text-gray-800 mb-2">Từ chối yêu cầu hoàn tiền</h3>
            <p className="text-sm text-gray-500 mb-4">Nhập lý do từ chối để gửi phản hồi tới học viên <strong>{rejectModal.userId?.fullName}</strong></p>
            <textarea
              value={rejectReason} onChange={e => setRejectReason(e.target.value)}
              placeholder="Nhập lý do từ chối hoàn tiền..."
              rows={4}
              className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 resize-none mb-5" />
            <div className="flex gap-3">
              <button onClick={() => setRejectModal(null)}
                className="flex-1 py-2.5 rounded-xl border border-gray-200 text-gray-600 text-sm font-semibold hover:bg-gray-50">Hủy</button>
              <button onClick={handleRejectCancel} disabled={submitting}
                className="flex-1 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-60">
                {submitting ? "Đang gửi..." : "Gửi phản hồi"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
