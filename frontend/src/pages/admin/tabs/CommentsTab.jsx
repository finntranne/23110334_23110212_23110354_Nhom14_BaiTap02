import React, { useState, useEffect, useCallback } from "react";
import { fetchAdminReviews, deleteAdminReview, warnAdminReviewUser } from "../../../services/adminAPI";
import { getImageUrl } from "../../../util/imageUrl";

const DEFAULT_WARN_REASONS = [
  "Đánh giá chứa ngôn ngữ xúc phạm, thiếu tôn trọng giảng viên.",
  "Đánh giá chứa nội dung không liên quan đến khóa học.",
  "Đánh giá chứa thông tin sai lệch, gây hiểu nhầm cho học viên khác.",
  "Đánh giá chứa nội dung quảng cáo hoặc spam.",
  "Đánh giá vi phạm quy định cộng đồng của nền tảng.",
];

function StarRating({ rating }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <svg key={s} className={`w-4 h-4 ${s <= rating ? "text-amber-400" : "text-gray-200"}`}
          fill="currentColor" viewBox="0 0 20 20">
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      ))}
      <span className="ml-1 text-sm font-semibold text-gray-700">{rating}/5</span>
    </div>
  );
}

function RatingBadge({ rating }) {
  const colors = {
    1: "bg-red-100 text-red-600 border-red-200",
    2: "bg-orange-100 text-orange-600 border-orange-200",
    3: "bg-yellow-100 text-yellow-600 border-yellow-200",
    4: "bg-blue-100 text-blue-600 border-blue-200",
    5: "bg-emerald-100 text-emerald-600 border-emerald-200",
  };
  return (
    <span className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-0.5 rounded-full border ${colors[rating] || "bg-gray-100 text-gray-500"}`}>
      ★ {rating}
    </span>
  );
}

function Avatar({ user }) {
  if (user?.image) {
    return <img src={getImageUrl(user.image)} alt={user.fullName} className="w-10 h-10 rounded-full object-cover border-2 border-gray-100 flex-shrink-0" />;
  }
  return (
    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
      {(user?.fullName || "?").charAt(0).toUpperCase()}
    </div>
  );
}

function timeAgo(dateStr) {
  if (!dateStr) return "";
  const diff = Math.floor((Date.now() - new Date(dateStr)) / 1000);
  if (diff < 60) return `${diff} giây trước`;
  if (diff < 3600) return `${Math.floor(diff / 60)} phút trước`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} giờ trước`;
  return `${Math.floor(diff / 86400)} ngày trước`;
}

const RATING_FILTER_OPTIONS = [
  { value: "", label: "Tất cả sao" },
  { value: "1", label: "⭐ 1 sao" },
  { value: "2", label: "⭐⭐ 2 sao" },
  { value: "3", label: "⭐⭐⭐ 3 sao" },
  { value: "4", label: "⭐⭐⭐⭐ 4 sao" },
  { value: "5", label: "⭐⭐⭐⭐⭐ 5 sao" },
];

export default function CommentsTab() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [ratingFilter, setRatingFilter] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 1 });

  // Modals
  const [warnModal, setWarnModal] = useState(null);
  const [warnReason, setWarnReason] = useState(DEFAULT_WARN_REASONS[0]);
  const [warnCustom, setWarnCustom] = useState("");
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 15, search };
      if (ratingFilter) params.rating = ratingFilter;
      const res = await fetchAdminReviews(params);
      setReviews(res.data.data || []);
      setPagination(res.data.pagination || { total: 0, totalPages: 1 });
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  }, [page, search, ratingFilter]);

  useEffect(() => { load(); }, [load]);

  const handleSearch = (e) => {
    e.preventDefault();
    setSearch(searchInput);
    setPage(1);
  };

  const handleRatingFilter = (val) => {
    setRatingFilter(val);
    setPage(1);
  };

  const handleDelete = async () => {
    if (!deleteConfirm) return;
    setActionLoading(true);
    try {
      await deleteAdminReview(deleteConfirm._id);
      showToast("Đã xóa đánh giá");
      setDeleteConfirm(null);
      load();
    } catch (e) {
      showToast("Xóa thất bại: " + (e.response?.data?.message || e.message), "error");
    }
    setActionLoading(false);
  };

  const handleWarn = async () => {
    if (!warnModal) return;
    const finalReason = warnReason === "__custom__" ? warnCustom : warnReason;
    setActionLoading(true);
    try {
      await warnAdminReviewUser(warnModal._id, finalReason);
      showToast("Đã gửi cảnh báo và xóa đánh giá");
      setWarnModal(null);
      setWarnReason(DEFAULT_WARN_REASONS[0]);
      setWarnCustom("");
      load();
    } catch (e) {
      showToast("Lỗi: " + (e.response?.data?.message || e.message), "error");
    }
    setActionLoading(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <span>⭐</span> Quản lý đánh giá
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            Tổng <span className="font-semibold text-indigo-600">{pagination.total}</span> đánh giá từ tất cả khóa học
          </p>
        </div>

        {/* Search */}
        <form onSubmit={handleSearch} className="flex gap-2">
          <input
            value={searchInput}
            onChange={e => setSearchInput(e.target.value)}
            placeholder="Tìm nội dung đánh giá..."
            className="border border-gray-200 rounded-xl px-4 py-2 text-sm w-56 focus:outline-none focus:ring-2 focus:ring-indigo-400"
          />
          <button type="submit"
            className="bg-indigo-600 text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-indigo-700 transition-colors">
            Tìm
          </button>
        </form>
      </div>

      {/* Rating Filter Chips */}
      <div className="flex flex-wrap gap-2">
        {RATING_FILTER_OPTIONS.map(opt => (
          <button key={opt.value} onClick={() => handleRatingFilter(opt.value)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-all ${ratingFilter === opt.value
                ? "bg-indigo-600 text-white border-indigo-600 shadow"
                : "bg-white text-gray-600 border-gray-200 hover:border-indigo-300"
              }`}>
            {opt.label}
          </button>
        ))}
      </div>

      {/* Toast */}
      {toast && (
        <div className={`fixed top-6 right-6 z-50 px-5 py-3 rounded-xl shadow-xl font-medium text-white text-sm
          ${toast.type === "error" ? "bg-red-500" : "bg-emerald-500"}`}>
          {toast.type === "error" ? "❌" : ""} {toast.msg}
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-20 text-gray-400">
            <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-500 rounded-full animate-spin mr-3" />
            Đang tải...
          </div>
        ) : reviews.length === 0 ? (
          <div className="py-20 text-center text-gray-400">
            <div className="text-5xl mb-3">⭐</div>
            <p className="font-medium">Không có đánh giá nào</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-50">
            {reviews.map((r) => (
              <div key={r._id} className="flex gap-4 p-5 hover:bg-gray-50/70 transition-colors group">
                {/* Avatar */}
                <Avatar user={r.userId} />

                {/* Content */}
                <div className="flex-1 min-w-0">
                  {/* Top row */}
                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    <span className="font-semibold text-gray-800 text-sm">{r.userId?.fullName || "Ẩn danh"}</span>
                    <span className="text-gray-400 text-xs">{r.userId?.email}</span>
                    <RatingBadge rating={r.rating} />
                    <span className="ml-auto text-gray-400 text-xs flex-shrink-0">{timeAgo(r.createdAt)}</span>
                  </div>

                  {/* Star display */}
                  <div className="mb-2">
                    <StarRating rating={r.rating} />
                  </div>

                  {/* Course tag */}
                  {r.courseId && (
                    <div className="mb-2">
                      <span className="inline-flex items-center gap-1 bg-indigo-50 text-indigo-600 text-xs px-2.5 py-0.5 rounded-full font-medium border border-indigo-100">
                        📚 {r.courseId.title}
                      </span>
                    </div>
                  )}

                  {/* Comment */}
                  {r.comment ? (
                    <div className="bg-gray-50 rounded-xl px-4 py-3 text-sm text-gray-700 border border-gray-100">
                      {r.comment}
                    </div>
                  ) : (
                    <p className="text-xs text-gray-400 italic">Không có nhận xét</p>
                  )}
                </div>

                {/* Actions — visible on hover */}
                <div className="flex flex-col gap-2 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0 justify-start pt-1">
                  <button
                    onClick={() => { setWarnModal(r); setWarnReason(DEFAULT_WARN_REASONS[0]); }}
                    className="flex items-center gap-1.5 bg-amber-50 text-amber-600 border border-amber-200 px-3 py-1.5 rounded-lg text-xs font-semibold hover:bg-amber-100 transition-colors whitespace-nowrap">
                    ⚠️ Cảnh báo
                  </button>
                  <button
                    onClick={() => setDeleteConfirm(r)}
                    className="flex items-center gap-1.5 bg-red-50 text-red-600 border border-red-200 px-3 py-1.5 rounded-lg text-xs font-semibold hover:bg-red-100 transition-colors whitespace-nowrap">
                    🗑️ Xóa
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 flex-wrap">
          <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
            className="px-4 py-2 rounded-xl border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
            ← Trước
          </button>
          {Array.from({ length: pagination.totalPages }, (_, i) => i + 1)
            .filter(p => p === 1 || p === pagination.totalPages || Math.abs(p - page) <= 2)
            .map((p, idx, arr) => (
              <React.Fragment key={p}>
                {idx > 0 && arr[idx - 1] !== p - 1 && <span className="text-gray-400 px-1">…</span>}
                <button onClick={() => setPage(p)}
                  className={`w-10 h-10 rounded-xl text-sm font-semibold transition-colors
                    ${page === p ? "bg-indigo-600 text-white shadow" : "border border-gray-200 text-gray-600 hover:bg-gray-50"}`}>
                  {p}
                </button>
              </React.Fragment>
            ))}
          <button onClick={() => setPage(p => Math.min(pagination.totalPages, p + 1))} disabled={page === pagination.totalPages}
            className="px-4 py-2 rounded-xl border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
            Sau →
          </button>
        </div>
      )}

      {/* ===== DELETE CONFIRM MODAL ===== */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
            <div className="text-center mb-5">
              <div className="text-5xl mb-3">🗑️</div>
              <h3 className="text-lg font-bold text-gray-900">Xác nhận xóa đánh giá</h3>
              <p className="text-sm text-gray-500 mt-1">Đánh giá sẽ bị xóa vĩnh viễn. Người dùng sẽ không nhận thông báo.</p>
            </div>

            <div className="bg-gray-50 rounded-xl p-4 mb-5 border border-gray-100">
              <div className="flex items-center gap-2 mb-2">
                <Avatar user={deleteConfirm.userId} />
                <div>
                  <p className="text-sm font-semibold">{deleteConfirm.userId?.fullName}</p>
                  <StarRating rating={deleteConfirm.rating} />
                </div>
              </div>
              {deleteConfirm.comment && (
                <p className="text-sm text-gray-600 mt-2">{deleteConfirm.comment}</p>
              )}
            </div>

            <div className="flex gap-3">
              <button onClick={() => setDeleteConfirm(null)}
                className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50 transition-colors">
                Hủy
              </button>
              <button onClick={handleDelete} disabled={actionLoading}
                className="flex-1 px-4 py-2.5 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700 transition-colors disabled:opacity-60">
                {actionLoading ? "Đang xóa..." : "Xóa đánh giá"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===== WARN MODAL ===== */}
      {warnModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-11 h-11 rounded-full bg-amber-100 flex items-center justify-center text-xl flex-shrink-0">⚠️</div>
              <div>
                <h3 className="text-lg font-bold text-gray-900">Cảnh báo người dùng</h3>
                <p className="text-sm text-gray-500">Đánh giá sẽ bị xóa và người dùng nhận thông báo cảnh báo</p>
              </div>
            </div>

            {/* User info */}
            <div className="flex items-center gap-3 bg-gray-50 rounded-xl p-3 mb-4 border border-gray-100">
              <Avatar user={warnModal.userId} />
              <div>
                <p className="text-sm font-semibold text-gray-800">{warnModal.userId?.fullName || "Ẩn danh"}</p>
                <p className="text-xs text-gray-400">{warnModal.userId?.email}</p>
                <StarRating rating={warnModal.rating} />
              </div>
            </div>

            {/* Offending review */}
            {warnModal.comment && (
              <div className="bg-red-50 rounded-xl p-3 mb-4 border border-red-100 text-sm text-gray-700">
                <span className="font-semibold text-red-500 text-xs block mb-1">Nội dung vi phạm:</span>
                {warnModal.comment}
              </div>
            )}

            {/* Reason */}
            <label className="block text-sm font-semibold text-gray-700 mb-2">Lý do cảnh báo</label>
            <div className="space-y-2 mb-3">
              {DEFAULT_WARN_REASONS.map(r => (
                <label key={r} className="flex items-start gap-2.5 cursor-pointer">
                  <input type="radio" name="reason" value={r} checked={warnReason === r}
                    onChange={() => setWarnReason(r)} className="mt-0.5 accent-amber-500" />
                  <span className={`text-sm ${warnReason === r ? "text-gray-800 font-medium" : "text-gray-600"}`}>{r}</span>
                </label>
              ))}
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input type="radio" name="reason" value="__custom__" checked={warnReason === "__custom__"}
                  onChange={() => setWarnReason("__custom__")} className="accent-amber-500" />
                <span className="text-sm text-gray-600">Nhập lý do khác...</span>
              </label>
            </div>

            {warnReason === "__custom__" && (
              <textarea value={warnCustom} onChange={e => setWarnCustom(e.target.value)}
                placeholder="Nhập nội dung thông báo cảnh báo sẽ gửi tới người dùng..."
                rows={3}
                className="w-full border border-amber-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400 mb-3" />
            )}

            <div className="flex gap-3 mt-2">
              <button onClick={() => { setWarnModal(null); setWarnReason(DEFAULT_WARN_REASONS[0]); setWarnCustom(""); }}
                className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50 transition-colors">
                Hủy
              </button>
              <button onClick={handleWarn}
                disabled={actionLoading || (warnReason === "__custom__" && !warnCustom.trim())}
                className="flex-1 px-4 py-2.5 rounded-xl bg-amber-500 text-white text-sm font-semibold hover:bg-amber-600 transition-colors disabled:opacity-60">
                {actionLoading ? "Đang gửi..." : "⚠️ Gửi cảnh báo & Xóa"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
