import React, { useState, useEffect, useCallback } from "react";
import { fetchAdminUsers, banUser, unbanUser } from "../../../services/adminAPI";
import toast from "react-hot-toast";

import { getImageUrl } from "../../../util/imageUrl";

const ROLE_COLORS = {
  admin: "from-purple-500 to-violet-600",
  teacher: "from-blue-500 to-cyan-500",
  user: "from-emerald-500 to-teal-500",
};

const ROLE_LABELS = {
  admin: "Admin",
  teacher: "Giảng viên",
  user: "Học viên",
};

function Avatar({ user }) {
  if (user.image) {
    return (
      <img
        src={getImageUrl(user.image)}
        alt={user.fullName}
        className="w-10 h-10 rounded-full object-cover ring-2 ring-white/20"
      />
    );
  }
  const initials = (user.fullName || user.email || "?")
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const role = (user.role || "user").toLowerCase();
  const grad = ROLE_COLORS[role] || ROLE_COLORS.user;
  return (
    <div
      className={`w-10 h-10 rounded-full bg-gradient-to-br ${grad} flex items-center justify-center text-white text-sm font-bold ring-2 ring-white/20 flex-shrink-0`}
    >
      {initials}
    </div>
  );
}

function ConfirmModal({ open, onClose, onConfirm, title, message, confirmLabel, confirmColor }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />
      <div
        className="relative z-10 rounded-2xl p-6 w-full max-w-md mx-4 shadow-2xl"
        style={{ background: "linear-gradient(135deg, #1e1b4b 0%, #312e81 100%)" }}
      >
        <div className="text-center mb-5">
          <div className="text-5xl mb-3">{confirmColor === "red" ? "🔒" : "🔓"}</div>
          <h3 className="text-white text-lg font-bold mb-2">{title}</h3>
          <p className="text-white/70 text-sm leading-relaxed">{message}</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl text-white/60 border border-white/20 hover:bg-white/10 transition-all text-sm font-medium"
          >
            Hủy
          </button>
          <button
            onClick={onConfirm}
            className={`flex-1 py-2.5 rounded-xl text-white font-semibold text-sm transition-all shadow-lg ${
              confirmColor === "red"
                ? "bg-gradient-to-r from-red-500 to-rose-600 hover:from-red-600 hover:to-rose-700"
                : "bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700"
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function UsersTab() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [actionLoading, setActionLoading] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [filterRole, setFilterRole] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");

  const loadUsers = useCallback(async (q = "") => {
    setLoading(true);
    try {
      const res = await fetchAdminUsers(q ? { search: q } : {});
      setUsers(res.data?.data || []);
    } catch (err) {
      toast.error("Không thể tải danh sách người dùng");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers(search);
  }, [search, loadUsers]);

  const handleSearch = (e) => {
    e.preventDefault();
    setSearch(searchInput);
  };

  const openConfirm = (user, type) => {
    setConfirm({ userId: user.id || user._id, type, user });
  };

  const handleConfirm = async () => {
    if (!confirm) return;
    const { userId, type } = confirm;
    setActionLoading(userId);
    setConfirm(null);
    try {
      if (type === "ban") {
        await banUser(userId);
        toast.success("Đã khóa tài khoản thành công");
      } else {
        await unbanUser(userId);
        toast.success("Đã mở khóa tài khoản thành công");
      }
      setUsers((prev) =>
        prev.map((u) =>
          (u.id || u._id) === userId ? { ...u, isBanned: type === "ban" } : u
        )
      );
    } catch (err) {
      toast.error(err.response?.data?.message || "Có lỗi xảy ra");
    } finally {
      setActionLoading(null);
    }
  };

  const filtered = users.filter((u) => {
    const role = (u.role || "user").toLowerCase();
    if (filterRole !== "all" && role !== filterRole) return false;
    if (filterStatus === "active" && u.isBanned) return false;
    if (filterStatus === "banned" && !u.isBanned) return false;
    return true;
  });

  const totalBanned = users.filter((u) => u.isBanned).length;
  const totalActive = users.length - totalBanned;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Quản lý người dùng</h1>
          <p className="text-gray-500 text-sm mt-1">
            Tổng cộng <span className="font-semibold text-indigo-600">{users.length}</span> tài khoản
            &nbsp;·&nbsp;
            <span className="text-emerald-600 font-semibold">{totalActive} hoạt động</span>
            &nbsp;·&nbsp;
            <span className="text-red-500 font-semibold">{totalBanned} bị khóa</span>
          </p>
        </div>

        {/* Stats cards */}
        <div className="flex gap-3">
          <div className="bg-emerald-50 border border-emerald-100 rounded-xl px-4 py-2 text-center">
            <p className="text-xl font-bold text-emerald-600">{totalActive}</p>
            <p className="text-xs text-emerald-500">Hoạt động</p>
          </div>
          <div className="bg-red-50 border border-red-100 rounded-xl px-4 py-2 text-center">
            <p className="text-xl font-bold text-red-500">{totalBanned}</p>
            <p className="text-xs text-red-400">Bị khóa</p>
          </div>
        </div>
      </div>

      {/* Search + Filter */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
        <form onSubmit={handleSearch} className="flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">🔍</span>
            <input
              type="text"
              placeholder="Tìm theo tên hoặc email..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 text-sm"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 text-white text-sm font-semibold hover:opacity-90 transition-opacity shadow-md"
          >
            Tìm kiếm
          </button>
          <select
            value={filterRole}
            onChange={(e) => setFilterRole(e.target.value)}
            className="px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-indigo-400 bg-white"
          >
            <option value="all">Tất cả vai trò</option>
            <option value="user">Học viên</option>
            <option value="teacher">Giảng viên</option>
            <option value="admin">Admin</option>
          </select>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-indigo-400 bg-white"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="active">Đang hoạt động</option>
            <option value="banned">Bị khóa</option>
          </select>
        </form>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="flex flex-col items-center gap-3">
              <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin" />
              <p className="text-gray-400 text-sm">Đang tải danh sách...</p>
            </div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <span className="text-5xl">👥</span>
            <p className="text-gray-400 font-medium">Không tìm thấy người dùng nào</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="text-left px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider w-64">
                    Người dùng
                  </th>
                  <th className="text-left px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Vai trò
                  </th>
                  <th className="text-left px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Ngày tạo
                  </th>
                  <th className="text-left px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Trạng thái
                  </th>
                  <th className="text-right px-6 py-4 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    Thao tác
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map((user) => {
                  const role = (user.role || "user").toLowerCase();
                  const uid = user.id || user._id;
                  const isThisLoading = actionLoading === uid;
                  return (
                    <tr
                      key={uid}
                      className={`hover:bg-gray-50/80 transition-colors ${user.isBanned ? "bg-red-50/20" : ""}`}
                    >
                      {/* User info */}
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <Avatar user={user} />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-gray-800 truncate">
                              {user.fullName || "Chưa cập nhật"}
                            </p>
                            <p className="text-xs text-gray-500 truncate">{user.email}</p>
                          </div>
                        </div>
                      </td>

                      {/* Role */}
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold text-white bg-gradient-to-r ${ROLE_COLORS[role] || ROLE_COLORS.user}`}
                        >
                          {role === "admin" && "👑"}
                          {role === "teacher" && "🎓"}
                          {role === "user" && "📚"}
                          {ROLE_LABELS[role] || user.role}
                        </span>
                      </td>

                      {/* Created at */}
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {user.createdAt
                          ? new Date(user.createdAt).toLocaleDateString("vi-VN")
                          : "—"}
                      </td>

                      {/* Status */}
                      <td className="px-6 py-4">
                        {user.isBanned ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-700">
                            <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                            Bị khóa
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            Hoạt động
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="px-6 py-4 text-right">
                        {role === "admin" ? (
                          <span className="text-xs text-gray-400 italic">—</span>
                        ) : isThisLoading ? (
                          <div className="inline-flex items-center gap-2 text-sm text-gray-400">
                            <div className="w-4 h-4 border-2 border-gray-300 border-t-indigo-500 rounded-full animate-spin" />
                            Đang xử lý...
                          </div>
                        ) : user.isBanned ? (
                          <button
                            onClick={() => openConfirm(user, "unban")}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 transition-all hover:shadow-sm"
                          >
                            🔓 Mở khóa
                          </button>
                        ) : (
                          <button
                            onClick={() => openConfirm(user, "ban")}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 transition-all hover:shadow-sm"
                          >
                            🔒 Khóa tài khoản
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Confirm Modal */}
      <ConfirmModal
        open={!!confirm}
        onClose={() => setConfirm(null)}
        onConfirm={handleConfirm}
        title={
          confirm?.type === "ban"
            ? `Khóa tài khoản "${confirm?.user?.fullName || confirm?.user?.email}"?`
            : `Mở khóa tài khoản "${confirm?.user?.fullName || confirm?.user?.email}"?`
        }
        message={
          confirm?.type === "ban"
            ? "Người dùng sẽ không thể học khóa học, đánh giá, mua khóa học hoặc vào trang giảng viên. Thông báo sẽ được gửi đến tài khoản của họ."
            : "Tài khoản sẽ được khôi phục đầy đủ quyền. Một thông báo xác nhận sẽ được gửi đến người dùng."
        }
        confirmLabel={confirm?.type === "ban" ? "🔒 Khóa tài khoản" : "🔓 Mở khóa"}
        confirmColor={confirm?.type === "ban" ? "red" : "green"}
      />
    </div>
  );
}
