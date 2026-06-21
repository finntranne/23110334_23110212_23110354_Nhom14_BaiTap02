import React, { useState, useEffect, useCallback } from "react";
import {
  fetchAdminCourses, createAdminCourse, updateAdminCourse, deleteAdminCourse,
  fetchAdminCategories, createAdminCategory, updateAdminCategory, deleteAdminCategory
} from "../../../services/adminAPI";
import { getImageUrl } from "../../../util/imageUrl";
import api from "../../../services/api";

function formatVND(n) {
  if (!n) return "0đ";
  return Number(n).toLocaleString("vi-VN") + "đ";
}

const EMPTY_FORM = {
  title: "", description: "", originalPrice: 0, discountPercent: 0,
  categoryId: "", thumbnail: "", thumbnailFile: null,
  status: "published", approvalStatus: "approved",
  isNew: false, isBestSeller: false, type: "video",
  teacherId: ""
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
  const [teachers, setTeachers] = useState([]);
  const [saving, setSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  // Category Manager State
  const [showCatModal, setShowCatModal] = useState(false);
  const [newCatName, setNewCatName] = useState("");
  const [editingCat, setEditingCat] = useState(null);

  // View Details Modal State
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [detailedCourse, setDetailedCourse] = useState(null);
  const [courseSections, setCourseSections] = useState([]);
  const [loadingSections, setLoadingSections] = useState(false);

  const handleViewDetails = async (course) => {
    setDetailedCourse(course);
    setShowDetailsModal(true);
    setLoadingSections(true);
    setCourseSections([]);
    try {
      const res = await api.get(`/course/${course._id || course.id}/sections`);
      if (res.data && res.data.success) {
        setCourseSections(res.data.data || []);
      } else if (res.data) {
        setCourseSections(res.data || []);
      }
    } catch (e) {
      console.error("Lỗi lấy danh sách chương học: ", e);
    } finally {
      setLoadingSections(false);
    }
  };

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

  const loadTeachers = useCallback(async () => {
    try {
      const r = await api.get("/admin/users", { params: { role: "teacher", limit: 200 } });
      const list = r.data?.data?.users || r.data?.data || r.data || [];
      setTeachers(Array.isArray(list) ? list.filter(u => u.role?.toLowerCase() === "teacher") : []);
    } catch (e) {
      console.error("Load teachers error:", e);
    }
  }, []);

  useEffect(() => { loadCourses(); }, [loadCourses]);
  useEffect(() => { loadCategories(); }, [loadCategories]);
  useEffect(() => { loadTeachers(); }, [loadTeachers]);

  const openAdd = () => { setEditCourse(null); setForm({ ...EMPTY_FORM, originalPrice: "", discountPercent: "" }); setShowModal(true); };
  const openEdit = (c) => {
    setEditCourse(c);
    setForm({
      title: c.title || "", description: c.description || "",
      originalPrice: c.originalPrice !== undefined && c.originalPrice !== 0 ? c.originalPrice : "",
      discountPercent: c.discountPercent !== undefined && c.discountPercent !== 0 ? c.discountPercent : "",
      categoryId: c.categoryId?._id || c.categoryId || "",
      thumbnail: c.thumbnail || "", thumbnailFile: null,
      status: c.status || "published",
      approvalStatus: c.approvalStatus || "approved",
      isNew: !!c.isNew, isBestSeller: !!c.isBestSeller, type: c.type || "video",
      teacherId: c.teacherId?._id || c.teacherId || ""
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.title || !form.categoryId) {
      alert("Vui lòng điền tên khóa học và chọn danh mục!");
      return;
    }
    setSaving(true);
    try {
      let payload = {
        ...form,
        originalPrice: form.originalPrice === "" ? 0 : Number(form.originalPrice),
        discountPercent: form.discountPercent === "" ? 0 : Number(form.discountPercent)
      };
      delete payload.thumbnailFile;

      // Upload thumbnail file if selected
      if (form.thumbnailFile) {
        const fd = new FormData();
        fd.append("file", form.thumbnailFile);
        fd.append("fileType", "thumbnail");
        const uploadRes = await api.post("/teacher/upload", fd, {
          headers: { "Content-Type": "multipart/form-data" },
          timeout: 1800000, // 30 minutes timeout
        });
        if (uploadRes.data?.success) {
          payload.thumbnail = uploadRes.data.url;
        } else {
          alert("Lỗi tải ảnh: " + (uploadRes.data?.message || "Unknown"));
          setSaving(false);
          return;
        }
      }

      const cat = categories.find(c => c._id === payload.categoryId);
      const teacher = teachers.find(t => (t._id || t.id) === payload.teacherId);

      if (editCourse) {
        await updateAdminCourse(editCourse._id || editCourse.id, payload);
        setCourses(prev => prev.map(c =>
          (c._id || c.id) === (editCourse._id || editCourse.id)
            ? { ...c, ...payload, categoryName: cat?.name || c.categoryName, teacherName: teacher ? (teacher.fullName || teacher.name || teacher.email) : c.teacherName }
            : c
        ));
      } else {
        const res = await createAdminCourse(payload);
        const newCourse = res?.data?.data || { ...payload, _id: Date.now().toString() };
        setCourses(prev => [{ ...newCourse, categoryName: cat?.name || "", teacherName: teacher ? (teacher.fullName || teacher.name || teacher.email) : "" }, ...prev]);
      }
      setShowModal(false);
      window.dispatchEvent(new Event("admin-notification-update"));
    } catch (e) {
      alert("Lỗi: " + (e.response?.data?.message || e.message));
    }
    setSaving(false);
  };

  const handleDelete = async (id) => {
    // Optimistic remove
    setCourses(prev => prev.filter(c => (c._id || c.id) !== id));
    setDeleteConfirm(null);
    try {
      await deleteAdminCourse(id);
      window.dispatchEvent(new Event("admin-notification-update"));
    } catch (e) {
      // Revert: reload list on failure
      loadCourses();
      alert("Xóa thất bại: " + (e.response?.data?.message || e.message));
    }
  };

  // Toggle Hide / Publish directly (Ẩn/Hiện khóa học)
  const toggleStatus = async (course, e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    const newStatus = course.status === "hidden" ? "published" : "hidden";
    const courseId = course._id || course.id;
    // Optimistic update — update local state immediately
    setCourses(prev => prev.map(c => (c._id || c.id) === courseId ? { ...c, status: newStatus } : c));
    try {
      await updateAdminCourse(courseId, { status: newStatus });
      window.dispatchEvent(new Event("admin-notification-update"));
    } catch (err) {
      // Revert on failure
      setCourses(prev => prev.map(c => (c._id || c.id) === courseId ? { ...c, status: course.status } : c));
      alert("Thao tác thất bại: " + err.message);
    }
  };

  // Approve / Reject teacher's course
  const handleApproveStatus = async (id, status, e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    // Optimistic update — update local state immediately
    setCourses(prev => prev.map(c => (c._id || c.id) === id ? { ...c, approvalStatus: status } : c));
    try {
      await updateAdminCourse(id, { approvalStatus: status });
      window.dispatchEvent(new Event("admin-notification-update"));
    } catch (err) {
      // Revert on failure
      setCourses(prev => prev.map(c => (c._id || c.id) === id ? { ...c, approvalStatus: "pending" } : c));
      alert("Thao tác thất bại: " + err.message);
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
                <th className="text-left px-4 py-3 font-semibold text-gray-600">Giảng viên</th>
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
                <tr><td colSpan={9} className="text-center py-12 text-gray-400">
                  <div className="flex justify-center"><div className="w-8 h-8 rounded-full border-4 border-indigo-400 border-t-transparent animate-spin" /></div>
                </td></tr>
              ) : courses.length === 0 ? (
                <tr><td colSpan={9} className="text-center py-12 text-gray-400">Không có khóa học nào</td></tr>
              ) : courses.map(c => (
                <tr key={c._id || c.id} className="border-b border-gray-50 hover:bg-indigo-50/30 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {c.thumbnail ? (
                        <img src={getImageUrl(c.thumbnail)} alt={c.title}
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
                  <td className="px-4 py-3 text-gray-600 font-medium">{c.teacherName || "—"}</td>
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
                          <button type="button" onClick={(e) => handleApproveStatus(c._id || c.id, "approved", e)}
                            className="px-1.5 py-0.5 bg-emerald-500 text-white rounded text-[10px] hover:bg-emerald-600">Duyệt</button>
                          <button type="button" onClick={(e) => handleApproveStatus(c._id || c.id, "rejected", e)}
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
                        <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-xs">Ẩn</span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-xs">Đang bán</span>
                      )}
                      <button type="button" onClick={(e) => toggleStatus(c, e)}
                        className={`text-[10px] font-semibold underline mt-1 ${c.status === "hidden" ? "text-emerald-600 hover:text-emerald-700" : "text-red-500 hover:text-red-600"}`}>
                        {c.status === "hidden" ? "Mở khóa học" : "Ẩn khóa học"}
                      </button>
                    </div>
                  </td>

                  {/* Actions */}
                  <td className="px-4 py-3 text-center">
                    <div className="flex items-center gap-1.5 justify-center">
                      <button type="button" onClick={() => handleViewDetails(c)}
                        className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-600 text-xs font-semibold hover:bg-emerald-100 transition-colors">
                        Xem
                      </button>
                      <button type="button" onClick={() => openEdit(c)}
                        className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-600 text-xs font-semibold hover:bg-indigo-100 transition-colors">
                        Sửa
                      </button>
                      <button type="button" onClick={() => setDeleteConfirm(c._id || c.id)}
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
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-3xl max-h-[92vh] overflow-hidden flex flex-col">
            {/* Header */}
            <div className="px-7 py-5 border-b border-gray-100 flex items-center justify-between bg-gradient-to-r from-indigo-600 to-violet-600 rounded-t-3xl">
              <h2 className="text-lg font-bold text-white">{editCourse ? "✏️ Chỉnh sửa khóa học" : "➕ Thêm khóa học mới"}</h2>
              <button onClick={() => setShowModal(false)} className="text-white/70 hover:text-white text-2xl leading-none font-semibold">✕</button>
            </div>

            <div className="overflow-y-auto flex-1 px-7 py-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

                {/* Cột trái */}
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1.5">Tên khóa học *</label>
                    <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                      placeholder="VD: Lập trình Python cơ bản"
                      className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-gray-50/30" />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1.5">Mô tả khóa học</label>
                    <textarea rows={4} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                      placeholder="Mô tả chi tiết về khóa học..."
                      className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 resize-none bg-gray-50/30" />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1.5">Danh mục</label>
                    <select value={form.categoryId} onChange={e => setForm(f => ({ ...f, categoryId: e.target.value }))}
                      className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-gray-50/30">
                      <option value="">— Chọn danh mục —</option>
                      {categories.map(cat => (
                        <option key={cat._id} value={cat._id}>{cat.name}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1.5">👨‍🏫 Giảng viên phụ trách</label>
                    <select value={form.teacherId} onChange={e => setForm(f => ({ ...f, teacherId: e.target.value }))}
                      className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-gray-50/30">
                      <option value="">— Chưa chỉ định giảng viên —</option>
                      {teachers.map(t => (
                        <option key={t._id || t.id} value={t._id || t.id}>
                          {t.fullName || t.name || t.email}
                        </option>
                      ))}
                    </select>
                    {teachers.length === 0 && (
                      <p className="text-xs text-gray-400 mt-1">Không tìm thấy giáo viên nào trong hệ thống.</p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1.5">Trạng thái bán</label>
                      <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}
                        className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-gray-50/30">
                        <option value="published">Đang bán</option>
                        <option value="hidden">Ẩn</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1.5">Trạng thái duyệt</label>
                      <select value={form.approvalStatus} onChange={e => setForm(f => ({ ...f, approvalStatus: e.target.value }))}
                        className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-gray-50/30">
                        <option value="approved">Đã duyệt</option>
                        <option value="pending">Chờ duyệt</option>
                        <option value="rejected">Từ chối</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Cột phải */}
                <div className="space-y-4">
                  {/* Thumbnail Upload */}
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1.5">🖼️ Hình ảnh đại diện</label>
                    <div className="border-2 border-dashed border-gray-200 rounded-xl p-4 flex flex-col items-center gap-3 bg-gray-50/50 hover:bg-gray-50 transition">
                      {(form.thumbnailFile || (form.thumbnail && form.thumbnail.trim())) ? (
                        <div className="relative group w-full h-40 rounded-lg overflow-hidden border border-gray-200 bg-white">
                          <img
                            src={form.thumbnailFile ? URL.createObjectURL(form.thumbnailFile) : getImageUrl(form.thumbnail)}
                            alt="Thumbnail preview"
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center">
                            <span className="text-white text-xs font-semibold">Thay đổi ảnh</span>
                          </div>
                        </div>
                      ) : (
                        <div className="text-center py-6">
                          <span className="text-5xl block mb-2">🖼️</span>
                          <span className="text-xs text-gray-400">Chưa có ảnh đại diện</span>
                        </div>
                      )}
                      <input
                        type="file"
                        id="admin-thumbnail-upload"
                        accept="image/*"
                        onChange={e => setForm(f => ({ ...f, thumbnailFile: e.target.files?.[0] || null }))}
                        className="hidden"
                      />
                      <label
                        htmlFor="admin-thumbnail-upload"
                        className="cursor-pointer w-full text-center px-4 py-2 rounded-xl bg-white border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-indigo-50 hover:border-indigo-300 hover:text-indigo-600 shadow-sm transition"
                      >
                        {(form.thumbnailFile || (form.thumbnail && form.thumbnail.trim())) ? "🔄 Chọn ảnh khác" : "📤 Tải ảnh lên"}
                      </label>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1.5">Giá gốc (đ)</label>
                      <input type="number" placeholder="0" value={form.originalPrice} onChange={e => setForm(f => ({ ...f, originalPrice: e.target.value === "" ? "" : Number(e.target.value) }))}
                        className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-gray-50/30" />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1.5">Giảm giá (%)</label>
                      <input type="number" min={0} max={100} placeholder="0" value={form.discountPercent} onChange={e => setForm(f => ({ ...f, discountPercent: e.target.value === "" ? "" : Number(e.target.value) }))}
                        className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-gray-50/30" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1.5">Loại khóa học</label>
                    <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}
                      className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-gray-50/30">
                      <option value="video">📹 Video có sẵn</option>
                      <option value="zoom">🎥 Zoom Live</option>
                    </select>
                  </div>

                  <div className="flex flex-wrap gap-4 pt-1">
                    <label className="flex items-center gap-2.5 cursor-pointer select-none">
                      <Switch checked={form.isNew} onChange={v => setForm(f => ({ ...f, isNew: v }))} />
                      <span className="text-sm font-medium text-gray-700">🆕 Khóa học mới</span>
                    </label>
                    <label className="flex items-center gap-2.5 cursor-pointer select-none">
                      <Switch checked={form.isBestSeller} onChange={v => setForm(f => ({ ...f, isBestSeller: v }))} />
                      <span className="text-sm font-medium text-gray-700">🔥 Bán chạy</span>
                    </label>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="px-7 py-4 border-t border-gray-100 flex items-center justify-end gap-3 bg-gray-50/50 rounded-b-3xl">
              <button onClick={() => setShowModal(false)}
                className="px-6 py-2.5 rounded-xl border border-gray-200 text-gray-600 text-sm font-semibold hover:bg-gray-100 transition">
                Hủy
              </button>
              <button onClick={handleSave} disabled={saving || !form.title || !form.categoryId}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-sm font-semibold shadow hover:shadow-md disabled:opacity-50 transition-all">
                {saving ? (
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Đang lưu...
                  </span>
                ) : editCourse ? "Lưu thay đổi" : "Thêm khóa học"}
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

      {/* Course Details Modal (Admin Review Tool) */}
      {showDetailsModal && detailedCourse && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 animate-fadeIn">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[85vh]">
            <div className="bg-gradient-to-r from-emerald-600 to-teal-600 px-6 py-4 text-white flex items-center justify-between">
              <div>
                <span className="text-xs uppercase tracking-wider font-semibold opacity-75">Xem chi tiết duyệt khóa học</span>
                <h3 className="font-bold text-lg leading-tight mt-0.5">{detailedCourse.title}</h3>
              </div>
              <button 
                onClick={() => setShowDetailsModal(false)}
                className="text-white hover:text-emerald-100 transition text-2xl font-bold leading-none p-1"
              >
                &times;
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1 space-y-6">
              {/* Top Summary */}
              <div className="flex flex-col sm:flex-row gap-5 bg-gray-50 p-4 rounded-2xl border border-gray-100">
                <div className="w-full sm:w-44 h-28 rounded-xl overflow-hidden border border-gray-200 flex-shrink-0 bg-white">
                  {detailedCourse.thumbnail ? (
                    <img src={getImageUrl(detailedCourse.thumbnail)} alt={detailedCourse.title} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-teal-50 to-emerald-50 flex items-center justify-center text-3xl">📚</div>
                  )}
                </div>
                <div className="flex-1 space-y-2">
                  <div className="flex flex-wrap gap-2 items-center">
                    <span className="px-2 py-0.5 bg-teal-50 text-teal-700 text-xs font-semibold rounded-full">
                      {detailedCourse.categoryName || "Chưa phân loại"}
                    </span>
                    <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 text-xs font-semibold rounded-full">
                      GV: {detailedCourse.teacherName || "—"}
                    </span>
                    <span className={`px-2 py-0.5 text-xs font-bold rounded-full ${
                      detailedCourse.approvalStatus === "approved" ? "bg-emerald-50 text-emerald-700" :
                      detailedCourse.approvalStatus === "rejected" ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-700"
                    }`}>
                      {detailedCourse.approvalStatus === "approved" ? "Đã duyệt" :
                       detailedCourse.approvalStatus === "rejected" ? "Bị từ chối" : "Chờ duyệt"}
                    </span>
                    <span className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded-full">
                      {detailedCourse.type === "zoom" ? "🎥 Live Zoom" : "📹 Video có sẵn"}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-4 pt-1">
                    <div>
                      <span className="text-[10px] text-gray-400 uppercase font-bold block">Giá niêm yết</span>
                      <span className="text-sm font-semibold text-gray-700">{formatVND(detailedCourse.originalPrice)}</span>
                    </div>
                    <div>
                      <span className="text-[10px] text-gray-400 uppercase font-bold block">Giảm giá (%)</span>
                      <span className="text-sm font-semibold text-emerald-600">
                        {detailedCourse.discountPercent ? `${detailedCourse.discountPercent}%` : "0%"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Description */}
              <div>
                <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Mô tả khóa học</h4>
                <div className="bg-gray-50/50 rounded-xl p-4 border border-gray-100 text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
                  {detailedCourse.description || "Không có mô tả chi tiết."}
                </div>
              </div>

              {/* Curriculum / Lessons */}
              <div>
                <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Đề cương & Danh sách bài học</h4>
                {loadingSections ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="w-6 h-6 rounded-full border-2 border-teal-500 border-t-transparent animate-spin" />
                  </div>
                ) : courseSections.length === 0 ? (
                  <div className="text-center py-6 border border-dashed border-gray-200 rounded-xl bg-gray-50/30">
                    <span className="text-2xl block mb-1">📭</span>
                    <p className="text-xs text-gray-400">Khóa học này hiện chưa được cấu trúc chương học và bài học.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {courseSections.map((section, idx) => (
                      <div key={section._id || section.id} className="border border-gray-100 rounded-xl overflow-hidden shadow-sm">
                        <div className="bg-gray-50/70 px-4 py-2.5 font-bold text-sm text-gray-800 flex justify-between items-center border-b border-gray-100">
                          <span>Chương {idx + 1}: {section.title}</span>
                          <span className="text-xs font-medium text-gray-500">{(section.lessons || []).length} bài học</span>
                        </div>
                        <div className="divide-y divide-gray-100 bg-white">
                          {section.lessons && section.lessons.length > 0 ? (
                            section.lessons.map((lesson, lessonIdx) => (
                              <div key={lesson._id || lesson.id} className="px-4 py-2.5 flex items-center justify-between text-xs text-gray-600 hover:bg-gray-50/50">
                                <span className="flex items-center gap-2 font-medium">
                                  <span className="text-gray-400">{idx + 1}.{lessonIdx + 1}</span>
                                  <span>{(lesson.type || lesson.lessonType) === "video" ? "📹" : (lesson.type || lesson.lessonType) === "quiz" ? "📝" : "📄"}</span>
                                  <span className="text-gray-700">{lesson.title}</span>
                                </span>
                                <div className="flex gap-1.5">
                                  {(lesson.type || lesson.lessonType) === "video" && lesson.videoUrl && (
                                    <span className="text-[10px] bg-emerald-50 text-emerald-600 px-2 py-0.5 rounded border border-emerald-100 font-semibold">
                                      Có video bài giảng
                                    </span>
                                  )}
                                  {(lesson.type || lesson.lessonType) === "article" && lesson.content && (
                                    <span className="text-[10px] bg-blue-50 text-blue-600 px-2 py-0.5 rounded border border-blue-100 font-semibold">
                                      Có tài liệu bài giảng
                                    </span>
                                  )}
                                </div>
                              </div>
                            ))
                          ) : (
                            <p className="text-xs text-gray-400 px-4 py-3 italic bg-white">Chưa có bài học trong chương này</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="px-6 py-4 border-t border-gray-100 flex gap-3 justify-end bg-gray-50/50">
              <button
                onClick={() => setShowDetailsModal(false)}
                className="px-5 py-2 rounded-xl bg-gray-800 text-white text-sm font-semibold hover:bg-gray-700 transition shadow-sm"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
