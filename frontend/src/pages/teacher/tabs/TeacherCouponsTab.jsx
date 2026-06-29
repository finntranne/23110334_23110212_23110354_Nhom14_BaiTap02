import React, { useState, useEffect } from "react";
import teacherAPI from "../../../services/teacherAPI";

const EMPTY_FORM = {
  code: "", type: "percent", value: "", minOrderAmount: "",
  maxUsage: "", expiresAt: "", isActive: true, scope: "all", userIds: []
};

function Switch({ checked, onChange }) {
  return (
    <button onClick={() => onChange(!checked)}
      className={`relative inline-flex w-10 h-5 rounded-full transition-colors duration-200 focus:outline-none ${checked ? "bg-indigo-500" : "bg-gray-300"}`}>
      <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform duration-200 ${checked ? "translate-x-5" : "translate-x-0"}`} />
    </button>
  );
}

function formatExpiry(date) {
  if (!date) return "—";
  return new Date(date).toLocaleDateString("vi-VN");
}

export default function TeacherCouponsTab() {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editCoupon, setEditCoupon] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [users, setUsers] = useState([]);
  const [userSearch, setUserSearch] = useState("");

  const loadCoupons = async () => {
    setLoading(true);
    try {
      const res = await teacherAPI.getCoupons();
      setCoupons(res.data || []);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => { loadCoupons(); }, []);

  useEffect(() => {
    if (form.scope === "specific") {
      teacherAPI.getStudents()
        .then(r => {
          const list = r.data || [];
          if (userSearch.trim()) {
            const searchLower = userSearch.toLowerCase();
            setUsers(list.filter(u => 
              (u.fullName && u.fullName.toLowerCase().includes(searchLower)) ||
              (u.email && u.email.toLowerCase().includes(searchLower))
            ));
          } else {
            setUsers(list);
          }
        })
        .catch(console.error);
    }
  }, [form.scope, userSearch]);

  const openAdd = () => { setEditCoupon(null); setForm(EMPTY_FORM); setShowModal(true); };
  const openEdit = (c) => {
    setEditCoupon(c);
    setForm({
      code: c.code || "", type: c.type || "percent",
      value: (c.value !== undefined && c.value !== null && c.value !== 0) ? c.value : "",
      minOrderAmount: (c.minOrderAmount !== undefined && c.minOrderAmount !== null && c.minOrderAmount !== 0) ? c.minOrderAmount : "",
      maxUsage: c.maxUsage || "",
      expiresAt: c.expiresAt ? c.expiresAt.slice(0, 10) : "",
      isActive: c.isActive !== false, scope: c.scope || "all",
      userIds: (c.userIds || []).map(u => u._id || u)
    });
    setShowModal(true);
  };

  const handleToggle = async (coupon, isActive) => {
    try {
      await teacherAPI.updateCoupon(coupon._id, { isActive });
      setCoupons(prev => prev.map(c => c._id === coupon._id ? { ...c, isActive } : c));
    } catch (e) { console.error(e); }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {
        ...form,
        value: form.value === "" ? 0 : Number(form.value),
        minOrderAmount: form.minOrderAmount === "" ? 0 : Number(form.minOrderAmount),
        maxUsage: form.maxUsage === "" ? null : Number(form.maxUsage)
      };
      if (editCoupon) {
        await teacherAPI.updateCoupon(editCoupon._id, payload);
      } else {
        await teacherAPI.createCoupon(payload);
      }
      setShowModal(false);
      loadCoupons();
    } catch (e) {
      alert("Lỗi: " + (e.response?.data?.message || e.message));
    }
    setSaving(false);
  };

  const handleDelete = async (id) => {
    try {
      await teacherAPI.deleteCoupon(id);
      setDeleteConfirm(null);
      loadCoupons();
    } catch (e) {
      alert("Xóa thất bại: " + (e.response?.data?.message || e.message));
    }
  };

  const toggleUserId = (uid) => {
    setForm(f => ({
      ...f,
      userIds: f.userIds.includes(uid) ? f.userIds.filter(x => x !== uid) : [...f.userIds, uid]
    }));
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex items-center justify-between">
        <h3 className="text-base font-bold text-gray-700">🎟️ Danh sách mã giảm giá ({coupons.length})</h3>
        <button onClick={openAdd}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-semibold shadow hover:shadow-md hover:scale-105 transition-all">
          <span>+</span> Tạo mã mới
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <th className="text-left px-5 py-3 font-semibold text-gray-600">Mã coupon</th>
                <th className="text-center px-4 py-3 font-semibold text-gray-600">Loại / Giá trị</th>
                <th className="text-center px-4 py-3 font-semibold text-gray-600">Đơn tối thiểu</th>
                <th className="text-center px-4 py-3 font-semibold text-gray-600">Đã dùng</th>
                <th className="text-center px-4 py-3 font-semibold text-gray-600">Hạn dùng</th>
                <th className="text-center px-4 py-3 font-semibold text-gray-600">Phạm vi</th>
                <th className="text-center px-4 py-3 font-semibold text-gray-600">Trạng thái</th>
                <th className="text-center px-4 py-3 font-semibold text-gray-600">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} className="text-center py-12">
                  <div className="flex justify-center"><div className="w-8 h-8 rounded-full border-4 border-indigo-400 border-t-transparent animate-spin" /></div>
                </td></tr>
              ) : coupons.length === 0 ? (
                <tr><td colSpan={8} className="text-center py-12 text-gray-400">Chưa có mã giảm giá nào</td></tr>
              ) : coupons.map(c => (
                <tr key={c._id} className="border-b border-gray-55 hover:bg-indigo-50/30 transition-colors">
                  <td className="px-5 py-3">
                    <span className="inline-block px-3 py-1 rounded-lg bg-indigo-50 text-indigo-700 font-mono font-bold text-sm tracking-wider">
                      {c.code}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={`font-bold ${c.type === "percent" ? "text-violet-600" : "text-green-600"}`}>
                      {c.type === "percent" ? `${c.value}%` : `${Number(c.value).toLocaleString("vi-VN")}đ`}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center text-gray-600">
                    {c.minOrderAmount > 0 ? `${Number(c.minOrderAmount).toLocaleString("vi-VN")}đ` : "—"}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className="text-gray-700">{c.usedCount || 0}</span>
                    {c.maxUsage && <span className="text-gray-400">/{c.maxUsage}</span>}
                  </td>
                  <td className="px-4 py-3 text-center text-gray-600">{formatExpiry(c.expiresAt)}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${c.scope === "all" ? "bg-blue-100 text-blue-700" : "bg-amber-100 text-amber-700"}`}>
                      {c.scope === "all" ? "Tất cả" : "Cụ thể"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <Switch checked={c.isActive !== false} onChange={v => handleToggle(c, v)} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1 justify-center">
                      <button onClick={() => openEdit(c)}
                        className="px-3 py-1 rounded-lg bg-indigo-50 text-indigo-600 text-xs font-semibold hover:bg-indigo-100 transition-colors">Sửa</button>
                      <button onClick={() => setDeleteConfirm(c._id)}
                        className="px-3 py-1 rounded-lg bg-red-50 text-red-600 text-xs font-semibold hover:bg-red-100 transition-colors">Xóa</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white px-8 py-5 border-b border-gray-100 flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-800">{editCoupon ? "✏️ Chỉnh sửa mã giảm giá" : "🎟️ Tạo mã giảm giá mới"}</h2>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600 text-xl">✕</button>
            </div>
            <div className="px-8 py-6 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Mã coupon *</label>
                <input value={form.code} onChange={e => setForm(f => ({ ...f, code: e.target.value.toUpperCase() }))}
                  placeholder="VD: SUMMER2025"
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm font-mono font-bold uppercase focus:outline-none focus:ring-2 focus:ring-indigo-400" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Loại giảm giá</label>
                  <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400">
                    <option value="percent">Phần trăm (%)</option>
                    <option value="fixed">Số tiền cố định (đ)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">
                    Giá trị giảm {form.type === "percent" ? "(%)" : "(đ)"}
                  </label>
                  <input type="number" value={form.value} onChange={e => setForm(f => ({ ...f, value: e.target.value }))}
                    placeholder={form.type === "percent" ? "VD: 20" : "VD: 50000"}
                    className={`w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 ${form.value === "" || form.value === 0 ? "text-gray-400" : "text-gray-800"}`} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Đơn hàng tối thiểu (đ)</label>
                  <input type="number" value={form.minOrderAmount} onChange={e => setForm(f => ({ ...f, minOrderAmount: e.target.value }))}
                    placeholder="VD: 100000"
                    className={`w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 ${form.minOrderAmount === "" || form.minOrderAmount === 0 ? "text-gray-400" : "text-gray-800"}`} />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Số lần sử dụng tối đa</label>
                  <input type="number" value={form.maxUsage} onChange={e => setForm(f => ({ ...f, maxUsage: e.target.value }))}
                    placeholder="Để trống = không giới hạn"
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Hạn sử dụng</label>
                <input type="date" value={form.expiresAt} onChange={e => setForm(f => ({ ...f, expiresAt: e.target.value }))}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Phạm vi áp dụng</label>
                <div className="flex gap-3">
                  {["all", "specific"].map(s => (
                    <button key={s} onClick={() => setForm(f => ({ ...f, scope: s }))}
                      className={`px-4 py-2 rounded-xl text-sm font-semibold border transition-all ${form.scope === s ? "bg-indigo-600 text-white border-indigo-600" : "bg-white text-gray-600 border-gray-200 hover:border-indigo-400"}`}>
                      {s === "all" ? "🌐 Tất cả người dùng" : "👤 Người dùng cụ thể"}
                    </button>
                  ))}
                </div>
              </div>
              {form.scope === "specific" && (
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Chọn người dùng</label>
                  <input value={userSearch} onChange={e => setUserSearch(e.target.value)}
                    placeholder="Tìm theo tên hoặc email..."
                    className="w-full border border-gray-200 rounded-xl px-4 py-2 text-sm mb-2 focus:outline-none focus:ring-2 focus:ring-indigo-400" />
                  <div className="border border-gray-200 rounded-xl max-h-40 overflow-y-auto">
                    {users.map(u => (
                      <label key={u._id} className="flex items-center gap-3 px-4 py-2.5 hover:bg-indigo-50 cursor-pointer">
                        <input type="checkbox" checked={form.userIds.includes(u._id)}
                          onChange={() => toggleUserId(u._id)}
                          className="w-4 h-4 rounded accent-indigo-600" />
                        <div>
                          <p className="text-sm font-medium text-gray-800">{u.fullName || "—"}</p>
                          <p className="text-xs text-gray-500">{u.email}</p>
                        </div>
                      </label>
                    ))}
                    {users.length === 0 && <p className="text-center py-4 text-sm text-gray-400">Không tìm thấy người dùng</p>}
                  </div>
                  {form.userIds.length > 0 && (
                    <p className="text-xs text-indigo-600 mt-1">✓ Đã chọn {form.userIds.length} người dùng</p>
                  )}
                </div>
              )}
              <div className="flex items-center gap-3">
                <Switch checked={form.isActive} onChange={v => setForm(f => ({ ...f, isActive: v }))} />
                <span className="text-sm font-medium text-gray-700">Kích hoạt mã ngay</span>
              </div>
            </div>
            <div className="px-8 pb-6 flex items-center justify-end gap-3">
              <button onClick={() => setShowModal(false)}
                className="px-6 py-2.5 rounded-xl border border-gray-200 text-gray-600 text-sm font-semibold hover:bg-gray-55">Hủy</button>
              <button onClick={handleSave} disabled={saving}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-semibold shadow hover:shadow-md disabled:opacity-60 transition-all">
                {saving ? "Đang lưu..." : editCoupon ? "Lưu thay đổi" : "Tạo mã"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirm */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-sm w-full mx-4">
            <div className="text-center mb-5">
              <div className="text-4xl mb-3">⚠️</div>
              <h3 className="text-lg font-bold text-gray-800">Xác nhận xóa</h3>
              <p className="text-sm text-gray-500 mt-2">Bạn có chắc muốn xóa mã giảm giá này?</p>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setDeleteConfirm(null)}
                className="flex-1 py-2.5 rounded-xl border border-gray-200 text-gray-600 text-sm font-semibold hover:bg-gray-55">Hủy</button>
              <button onClick={() => handleDelete(deleteConfirm)}
                className="flex-1 py-2.5 rounded-xl bg-red-500 text-white text-sm font-semibold hover:bg-red-600">Xóa</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
