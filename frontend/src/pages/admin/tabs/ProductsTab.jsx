import React, { useState, useEffect, useCallback } from "react";
import {
  fetchAdminCourses, createAdminCourse, updateAdminCourse, deleteAdminCourse,
  fetchAdminCategories, createAdminCategory, updateAdminCategory, deleteAdminCategory
} from "../../../services/adminAPI";

function formatVND(n) {
  if (!n) return "0đ";
  return Number(n).toLocaleString("vi-VN") + "đ";
}

const EMPTY_FORM = {
  title: "", description: "", originalPrice: 0, discountPercent: 0,
  categoryId: "", thumbnail: "", status: "published", approvalStatus: "approved",
  isNew: false, isBestSeller: false, type: "video"
};

function Switch({ checked, onChange }) {
  return (
    <button onClick={() => onChange(!checked)}
      className={`relative inline-flex w-10 h-5 rounded-full transition-colors duration-200 focus:outline-none ${checked ? "bg-indigo-500" : "bg-gray-300"}`}>
      <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform duration-200 ${checked ? "translate-x-5" : "translate-x-0"}`} />
    </button>
  );
}

export default function ProductsTab() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editCourse, setEditCourse] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [categories, setCategories] = useState([]);
  const [saving, setSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  // Category Manager State
  const [showCatModal, setShowCatModal] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [editingCat, setEditingCat] = useState(null);

  const loadCourses = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchAdminCourses({ search });
      setCourses(res.data.data || []);
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  }, [search]);

  const loadCategories = useCallback(async () => {
    try {
      const r = await fetchAdminCategories();
      setCategories(r.data.data || []);
    } catch (e) {
      console.error(e);
    }
  }, []);

  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const openAdd = () => { setEditCourse(null); setForm(EMPTY_FORM); setShowModal(true); };
  const openEdit = (c) => {
    setEditCourse(c);
    setForm({
      title: c.title || "", description: c.description || "",
      originalPrice: c.originalPrice || 0, discountPercent: c.discountPercent || 0,
      categoryId: c.categoryId?._id || c.categoryId || "",
      thumbnail: c.thumbnail || "", status: c.status || "published",
      approvalStatus: c.approvalStatus || "approved",
      isNew: !!c.isNew, isBestSeller: !!c.isBestSeller, type: c.type || "video"
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      if (editCourse) {
        await updateAdminCourse(editCourse._id || editCourse.id, form);
      } else {
        await createAdminCourse(form);
      }
      setShowModal(false);
      loadCourses();
    } catch (e) {
      alert("Lỗi: " + (e.response?.data?.message || e.message));
    }
    setSaving(false);
  };

  const handleDelete = async (id) => {
    try {
      await deleteAdminCourse(id);
      setDeleteConfirm(null);
      loadCourses();
    } catch (e) {
      alert("Xóa thất bại: " + (e.response?.data?.message || e.message));
    }
  };

  // Toggle Hide / Publish directly (Ẩn/Hiện khóa học vi phạm)
  const toggleStatus = async (course) => {
    const newStatus = course.status === "hidden" ? "published" : "hidden";
    try {
      await updateAdminCourse(course._id || course.id, { status: newStatus });
      loadCourses();
    } catch (e) {
      alert("Thao tác thất bại: " + e.message);
    }
  };

  // Approve / Reject teacher's course
  const handleApproveStatus = async (id, status) => {
    try {
      await updateAdminCourse(id, { approvalStatus: status });
      loadCourses();
    } catch (e) {
      alert("Thao tác thất bại: " + e.message);
    }
  };

  // Category Actions
  const handleAddCategory = async () => {
    if (!newCatName.trim()) return;
    try {
      if (editingCat) {
        await updateAdminCategory(editingCat._id, { name: newCatName });
      } else {
        await createAdminCategory({ name: newCatName });
      }
      setNewCatName("");
      setEditingCat(null);
      loadCategories();
    } catch (e) {
      alert("Lỗi category: " + e.message);
    }
  };

  const handleEditCategoryStart = (cat) => {
    setEditingCat(cat);
    setNewCatName(cat.name);
  };

  const handleDeleteCategory = async (id) => {
    if (!window.confirm("Bạn có chắc chắn muốn xóa danh mục này?")) return;
    try {
      await deleteAdminCategory(id);
      loadCategories();
    } catch (e) {
      alert("Lỗi xóa: " + e.message);
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">🔍</span>
            <input
              placeholder="Tìm kiếm khóa học..."
              value={search} onChange={e => setSearch(e.target.value)}
              className="pl-9 pr-4 py-2 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 w-64 bg-white"
            />
          </div>
          <button onClick={() => setShowCatModal(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-semibold border border-gray-200 transition-all">
            🏷️ Quản lý danh mục
          </button>
        </div>
        <button onClick={openAdd}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-semibold shadow hover:shadow-md hover:scale-105 transition-all">
          <span>+</span> Thêm khóa học
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Khóa học</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Danh mục</th>
                <th className="text-right px-4 py-3 font-semibold text-gray-600">Giá gốc</th>
                <th className="text-right px-4 py-3 font-semibold text-gray-600">Giảm</th>
                <th className="text-center px-4 py-3 font-semibold text-gray-600">Đã bán</th>
                <th className="text-center px-4 py-3 font-semibold text-gray-600">Trạng thái duyệt</th>
                <th className="text-center px-4 py-3 font-semibold text-gray-600">Trạng thái bán</th>
                <th className="text-center px-4 py-3 font-semibold text-gray-600">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} className="text-center py-12 text-gray-400">
                  <div className="flex justify-center"><div className="w-8 h-8 rounded-full border-4 border-indigo-400 border-t-transparent animate-spin" /></div>
                </td></tr>
              ) : courses.length === 0 ? (
                <tr><td colSpan={8} className="text-center py-12 text-gray-400">Không có khóa học nào</td></tr>
              ) : courses.map(c => (
                <tr key={c._id || c.id} className="border-b border-gray-50 hover:bg-indigo-50/30 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {c.thumbnail ? (
                        <img src={c.thumbnail} alt={c.title}
                          className="w-14 h-10 rounded-lg object-cover flex-shrink-0 bg-gray-100" />
                      ) : (
                        <div className="w-14 h-10 rounded-lg bg-gradient-to-br from-indigo-100 to-purple-100 flex items-center justify-center text-lg flex-shrink-0">📚</div>
                      )}
                      <div>
                        <p className="font-medium text-gray-800 line-clamp-1">{c.title}</p>
                        <p className="text-xs text-gray-400">{c.type === "zoom" ? "🎥 Zoom Live" : "📹 Video"}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-600">{c.categoryName || "—"}</td>
                  <td className="px-4 py-3 text-right font-medium text-gray-800">{formatVND(c.originalPrice)}</td>
                  <td className="px-4 py-3 text-right">
                    {c.discountPercent > 0 ? (
                      <span className="inline-block px-2 py-0.5 rounded-full bg-green-100 text-green-700 text-xs font-bold">-{c.discountPercent}%</span>
                    ) : "—"}
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className="font-semibold text-indigo-600">{c.soldCount || 0}</span>
                  </td>
                  {/* Approval Status */}
                  <td className="px-4 py-3 text-center">
                    {c.approvalStatus === "pending" ? (
                      <div className="flex flex-col items-center gap-1">
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-xs font-bold">Chờ duyệt</span>
                        <div className="flex gap-1 mt-1">
                          <button onClick={() => handleApproveStatus(c._id || c.id, "approved")}
                            className="px-1.5 py-0.5 bg-emerald-500 text-white rounded text-[10px] hover:bg-emerald-600">Duyệt</button>
                          <button onClick={() => handleApproveStatus(c._id || c.id, "rejected")}
                            className="px-1.5 py-0.5 bg-red-500 text-white rounded text-[10px] hover:bg-red-600">Từ chối</button>
                        </div>
                      </div>
                    ) : c.approvalStatus === "rejected" ? (
                      <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-xs font-bold">Bị từ chối</span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold">Đã duyệt</span>
                    )}
                  </td>
                  {/* Sale/Hidden Status */}
                  <td className="px-4 py-3 text-center">
                    <div className="flex flex-col items-center gap-1">
                      {c.status === "hidden" ? (
                        <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-xs">Vi phạm (Ẩn)</span>
                      ) : c.status === "draft" ? (
                        <span className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 text-xs">Nháp</span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-xs">Đang bán</span>
                      )}
                      <button onClick={() => toggleStatus(c)}
                        className={`text-[10px] font-semibold underline mt-1 ${c.status === "hidden" ? "text-emerald-600 hover:text-emerald-700" : "text-red-500 hover:text-red-600"}`}>
                        {c.status === "hidden" ? "Mở khóa học" : "Ẩn khóa học"}
                      </button>
                    </div>
                  </td>
                  {/* Actions */}
                  <td className="px-4 py-3 text-center">
                    <div className="flex items-center gap-1.5 justify-center">
                      <button onClick={() => openEdit(c)}
                        className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-600 text-xs font-semibold hover:bg-indigo-100 transition-colors">
                        Sửa
                      </button>
                      <button onClick={() => setDeleteConfirm(c._id || c.id)}
                        className="px-2.5 py-1 rounded-lg bg-red-50 text-red-600 text-xs font-semibold hover:bg-red-100 transition-colors">
                        Xóa
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Category Management Modal */}
      {showCatModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-6">
            <div className="flex justify-between items-center mb-4 border-b border-gray-100 pb-3">
              <h3 className="text-lg font-bold text-gray-800">🏷️ Quản lý danh mục</h3>
              <button onClick={() => { setShowCatModal(false); setEditingCat(null); setNewCatName(""); }} className="text-gray-400 hover:text-gray-600">✕</button>
            </div>
            <div className="flex gap-2 mb-4">
              <input value={newCatName} onChange={e => setNewCatName(e.target.value)}
                placeholder="Tên danh mục mới..."
                className="flex-1 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
              <button onClick={handleAddCategory}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-semibold shadow">
                {editingCat ? "Lưu" : "Thêm"}
              </button>
            </div>
            <div className="max-h-60 overflow-y-auto space-y-2">
              {categories.map(cat => (
                <div key={cat._id} className="flex justify-between items-center bg-gray-50 px-3 py-2 rounded-xl border border-gray-100">
                  <span className="text-sm text-gray-800 font-medium">{cat.name}</span>
                  <div className="flex gap-2">
                    <button onClick={() => handleEditCategoryStart(cat)} className="text-indigo-600 text-xs hover:underline">Sửa</button>
                    <button onClick={() => handleDeleteCategory(cat._id)} className="text-red-500 text-xs hover:underline">Xóa</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Modal Add/Edit */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white px-8 py-5 border-b border-gray-100 flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-800">{editCourse ? "✏️ Chỉnh sửa khóa học" : "➕ Thêm khóa học mới"}</h2>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600 text-xl leading-none">✕</button>
            </div>
            <div className="px-8 py-6 space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Tên khóa học *</label>
                <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Giá gốc (đ)</label>
                  <input type="number" value={form.originalPrice} onChange={e => setForm(f => ({ ...f, originalPrice: Number(e.target.value) }))}
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Giảm giá (%)</label>
                  <input type="number" min={0} max={100} value={form.discountPercent} onChange={e => setForm(f => ({ ...f, discountPercent: Number(e.target.value) }))}
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Danh mục</label>
                  <select value={form.categoryId} onChange={e => setForm(f => ({ ...f, categoryId: e.target.value }))}
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400">
                    <option value="">— Chọn danh mục —</option>
                    {categories.map(cat => (
                      <option key={cat._id} value={cat._id}>{cat.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Loại khóa học</label>
                  <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400">
                    <option value="video">📹 Video</option>
                    <option value="zoom">🎥 Zoom Live</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Link hình ảnh</label>
                <input value={form.thumbnail} onChange={e => setForm(f => ({ ...f, thumbnail: e.target.value }))}
                  placeholder="https://..."
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400" />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Mô tả</label>
                <textarea rows={3} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 resize-none" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Trạng thái bán</label>
                  <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400">
                    <option value="published">Đang bán</option>
                    <option value="hidden">Ẩn khóa học (vi phạm)</option>
                    <option value="draft">Nháp</option>
                    <option value="archived">Lưu trữ</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Trạng thái duyệt</label>
                  <select value={form.approvalStatus} onChange={e => setForm(f => ({ ...f, approvalStatus: e.target.value }))}
                    className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400">
                    <option value="approved">Đã duyệt</option>
                    <option value="pending">Chờ duyệt</option>
                    <option value="rejected">Từ chối duyệt</option>
                  </select>
                </div>
              </div>
              <div className="flex flex-wrap gap-6">
                <label className="flex items-center gap-3 cursor-pointer select-none">
                  <Switch checked={form.isNew} onChange={v => setForm(f => ({ ...f, isNew: v }))} />
                  <span className="text-sm font-medium text-gray-700">🆕 Khóa học mới</span>
                </label>
                <label className="flex items-center gap-3 cursor-pointer select-none">
                  <Switch checked={form.isBestSeller} onChange={v => setForm(f => ({ ...f, isBestSeller: v }))} />
                  <span className="text-sm font-medium text-gray-700">🔥 Bán chạy</span>
                </label>
              </div>
            </div>
            <div className="px-8 pb-6 flex items-center justify-end gap-3">
              <button onClick={() => setShowModal(false)}
                className="px-6 py-2.5 rounded-xl border border-gray-200 text-gray-600 text-sm font-semibold hover:bg-gray-50">
                Hủy
              </button>
              <button onClick={handleSave} disabled={saving}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-semibold shadow hover:shadow-md disabled:opacity-60 transition-all">
                {saving ? "Đang lưu..." : editCourse ? "Lưu thay đổi" : "Thêm khóa học"}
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
              <p className="text-sm text-gray-500 mt-2">Bạn có chắc muốn xóa khóa học này? Hành động này không thể hoàn tác.</p>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setDeleteConfirm(null)}
                className="flex-1 py-2.5 rounded-xl border border-gray-200 text-gray-600 text-sm font-semibold hover:bg-gray-50">
                Hủy
              </button>
              <button onClick={() => handleDelete(deleteConfirm)}
                className="flex-1 py-2.5 rounded-xl bg-red-500 text-white text-sm font-semibold hover:bg-red-600">
                Xóa khóa học
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
