import React, { useState, useEffect, useCallback } from "react";
import { fetchCoupons, createCoupon, updateCoupon, deleteCoupon, fetchAdminUsers, fetchAdminCourses, fetchAdminCategories } from "../../../services/adminAPI";

const EMPTY_FORM = {
  code: "", type: "percent", value: "", minOrderAmount: "",
  maxUsage: "", expiresAt: "", isActive: true,
  applicableType: "all", courseIds: [], categoryIds: [], teacherIds: [],
  scope: "all", userIds: []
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

export default function CouponsTab() {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editCoupon, setEditCoupon] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const [courses, setCourses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [students, setStudents] = useState([]);
  const [studentSearch, setStudentSearch] = useState("");

  const loadCoupons = async () => {
    setLoading(true);
    try {
      const res = await fetchCoupons();
      setCoupons(res.data.data || []);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  const loadHelperData = useCallback(async () => {
    try {
      const [coursesRes, catsRes, usersRes] = await Promise.all([
        fetchAdminCourses({ limit: 999 }),
        fetchAdminCategories(),
        fetchAdminUsers()
      ]);
      setCourses(coursesRes.data.data?.courses || coursesRes.data.data || []);
      setCategories(catsRes.data.data || []);
      const allUsers = usersRes.data.data || [];
      setTeachers(allUsers.filter(u => u.role?.toLowerCase() === "teacher"));
      setStudents(allUsers.filter(u => u.role?.toLowerCase() === "student" || u.role?.toLowerCase() === "user" || !u.role));
    } catch (e) {
      console.error("Lỗi khi load dữ liệu trợ giúp:", e);
    }
  }, []);

  useEffect(() => { 
    loadCoupons(); 
    loadHelperData();
  }, [loadHelperData]);

  const openAdd = () => { setEditCoupon(null); setForm(EMPTY_FORM); setShowModal(true); };
  const openEdit = (c) => {
    setEditCoupon(c);
    setForm({
      code: c.code || "", type: c.type || "percent",
      value: (c.value !== undefined && c.value !== null && c.value !== 0) ? c.value : "",
      minOrderAmount: (c.minOrderAmount !== undefined && c.minOrderAmount !== null && c.minOrderAmount !== 0) ? c.minOrderAmount : "",
      maxUsage: c.maxUsage || "",
      expiresAt: c.expiresAt ? c.expiresAt.slice(0, 10) : "",
      isActive: c.isActive !== false,
      applicableType: c.applicableType || "all",
      courseIds: (c.courseIds || []).map(x => x._id || x),
      categoryIds: (c.categoryIds || []).map(x => x._id || x),
      teacherIds: (c.teacherIds || []).map(x => x._id || x),
      scope: c.scope || "all",
      userIds: (c.userIds || []).map(x => x._id || x)
    });
    setStudentSearch("");
    setShowModal(true);
  };

  const handleToggle = async (coupon, isActive) => {
    try {
      await updateCoupon(coupon._id, { isActive });
      setCoupons(prev => prev.map(c => c._id === coupon._id ? { ...c, isActive } : c));
    } catch (e) { console.error(e); }
  };

  const handleSave = async () => {
    // Ràng buộc dữ liệu đầu vào
    if (!form.code || form.code.trim().length < 3) {
      alert("Mã giảm giá phải có ít nhất 3 ký tự");
      return;
    }
    const val = Number(form.value);
    if (isNaN(val) || val <= 0) {
      alert("Giá trị giảm phải lớn hơn 0");
      return;
    }
    if (form.type === "percent" && val > 100) {
      alert("Phần trăm giảm giá không được vượt quá 100%");
      return;
    }
    if (form.minOrderAmount !== "" && Number(form.minOrderAmount) < 0) {
      alert("Đơn hàng tối thiểu phải lớn hơn hoặc bằng 0");
      return;
    }
    if (form.maxUsage !== "" && Number(form.maxUsage) < 1) {
      alert("Số lần sử dụng tối đa phải lớn hơn hoặc bằng 1");
      return;
    }
    if (form.expiresAt) {
      const expiryDate = new Date(form.expiresAt);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (expiryDate <= today) {
        alert("Hạn sử dụng phải là một ngày trong tương lai");
        return;
      }
    }
    if (form.applicableType === "course" && (!form.courseIds || form.courseIds.length === 0)) {
      alert("Vui lòng chọn ít nhất một khóa học áp dụng");
      return;
    }
    if (form.applicableType === "category" && (!form.categoryIds || form.categoryIds.length === 0)) {
      alert("Vui lòng chọn ít nhất một danh mục áp dụng");
      return;
    }
    if (form.applicableType === "teacher" && (!form.teacherIds || form.teacherIds.length === 0)) {
      alert("Vui lòng chọn ít nhất một giảng viên áp dụng");
      return;
    }
    if (form.scope === "specific" && (!form.userIds || form.userIds.length === 0)) {
      alert("Vui lòng chọn ít nhất một học viên áp dụng");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        value: form.value === "" ? 0 : Number(form.value),
        minOrderAmount: form.minOrderAmount === "" ? 0 : Number(form.minOrderAmount),
        maxUsage: form.maxUsage === "" ? null : Number(form.maxUsage),
        userIds: form.scope === "specific" ? form.userIds : []
      };
      if (editCoupon) {
        await updateCoupon(editCoupon._id, payload);
      } else {
        await createCoupon(payload);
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
      await deleteCoupon(id);
      setDeleteConfirm(null);
      loadCoupons();
    } catch (e) {
      alert("Xóa thất bại: " + (e.response?.data?.message || e.message));
    }
  };

  const toggleCourseId = (id) => {
    setForm(f => ({
      ...f,
      courseIds: f.courseIds.includes(id) ? f.courseIds.filter(x => x !== id) : [...f.courseIds, id]
    }));
  };

  const toggleCategoryId = (id) => {
    setForm(f => ({
      ...f,
      categoryIds: f.categoryIds.includes(id) ? f.categoryIds.filter(x => x !== id) : [...f.categoryIds, id]
    }));
  };

  const toggleTeacherId = (id) => {
    setForm(f => ({
      ...f,
      teacherIds: f.teacherIds.includes(id) ? f.teacherIds.filter(x => x !== id) : [...f.teacherIds, id]
    }));
  };

  const toggleUserId = (id) => {
    setForm(f => ({
      ...f,
      userIds: f.userIds.includes(id) ? f.userIds.filter(x => x !== id) : [...f.userIds, id]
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
                <th className="text-center px-4 py-3 font-semibold text-gray-600">Phạm vi áp dụng</th>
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
                <tr key={c._id} className="border-b border-gray-50 hover:bg-indigo-50/30 transition-colors">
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
                    <div className="flex flex-col gap-1 items-center">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        c.scope === "specific" ? "bg-amber-100 text-amber-700 border border-amber-200" : "bg-blue-100 text-blue-700 border border-blue-200"
                      }`}>
                        {c.scope === "specific" ? `Học viên (${c.userIds?.length || 0})` : "Tất cả học viên"}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                        c.applicableType === "course" ? "bg-purple-100 text-purple-700" :
                        c.applicableType === "category" ? "bg-teal-100 text-teal-700" :
                        c.applicableType === "teacher" ? "bg-orange-100 text-orange-700" :
                        "bg-gray-100 text-gray-700"
                      }`}>
                        {
                          c.applicableType === "course" ? `Khóa học (${c.courseIds?.length || 0})` :
                          c.applicableType === "category" ? `Danh mục (${c.categoryIds?.length || 0})` :
                          c.applicableType === "teacher" ? `Giảng viên (${c.teacherIds?.length || 0})` :
                          "Tất cả khóa học"
                        }
                      </span>
                    </div>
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
            <div className="sticky top-0 bg-white px-8 py-5 border-b border-gray-100 flex items-center justify-between z-10">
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

              {/* Admin fields for Applicable Targets */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Sản phẩm áp dụng</label>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { key: "all", label: "🌐 Tất cả" },
                    { key: "course", label: "📚 Khóa học" },
                    { key: "category", label: "🗂️ Danh mục" },
                    { key: "teacher", label: "👨‍🏫 Giảng viên" }
                  ].map(t => (
                    <button key={t.key} type="button" onClick={() => setForm(f => ({ ...f, applicableType: t.key }))}
                      className={`px-2 py-2 rounded-xl text-xs font-semibold border transition-all ${form.applicableType === t.key ? "bg-indigo-600 text-white border-indigo-600 shadow" : "bg-white text-gray-600 border-gray-200 hover:border-indigo-400"}`}>
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {form.applicableType === "course" && (
                <div className="space-y-1">
                  <label className="block text-sm font-semibold text-gray-700">Chọn khóa học áp dụng</label>
                  <div className="border border-gray-200 rounded-xl max-h-40 overflow-y-auto p-2 space-y-1 bg-gray-50">
                    {courses.map(c => (
                      <label key={c._id} className="flex items-start gap-3 px-3 py-2 hover:bg-indigo-50 rounded-lg cursor-pointer">
                        <input type="checkbox" checked={form.courseIds.includes(c._id)}
                          onChange={() => toggleCourseId(c._id)}
                          className="w-4 h-4 rounded accent-indigo-600 mt-0.5" />
                        <span className="text-xs font-medium text-gray-800">{c.title}</span>
                      </label>
                    ))}
                    {courses.length === 0 && <p className="text-center py-4 text-xs text-gray-400">Không có khóa học nào</p>}
                  </div>
                  {form.courseIds.length > 0 && (
                    <p className="text-xs text-indigo-600">✓ Đã chọn {form.courseIds.length} khóa học</p>
                  )}
                </div>
              )}

              {form.applicableType === "category" && (
                <div className="space-y-1">
                  <label className="block text-sm font-semibold text-gray-700">Chọn danh mục áp dụng</label>
                  <div className="border border-gray-200 rounded-xl max-h-40 overflow-y-auto p-2 space-y-1 bg-gray-50">
                    {categories.map(cat => (
                      <label key={cat._id} className="flex items-center gap-3 px-3 py-2 hover:bg-indigo-50 rounded-lg cursor-pointer">
                        <input type="checkbox" checked={form.categoryIds.includes(cat._id)}
                          onChange={() => toggleCategoryId(cat._id)}
                          className="w-4 h-4 rounded accent-indigo-600" />
                        <span className="text-xs font-medium text-gray-800">{cat.name}</span>
                      </label>
                    ))}
                    {categories.length === 0 && <p className="text-center py-4 text-xs text-gray-400">Không có danh mục nào</p>}
                  </div>
                  {form.categoryIds.length > 0 && (
                    <p className="text-xs text-indigo-600">✓ Đã chọn {form.categoryIds.length} danh mục</p>
                  )}
                </div>
              )}

              {form.applicableType === "teacher" && (
                <div className="space-y-1">
                  <label className="block text-sm font-semibold text-gray-700">Chọn giảng viên áp dụng</label>
                  <div className="border border-gray-200 rounded-xl max-h-40 overflow-y-auto p-2 space-y-1 bg-gray-50">
                    {teachers.map(t => (
                      <label key={t._id} className="flex items-center gap-3 px-3 py-2 hover:bg-indigo-50 rounded-lg cursor-pointer">
                        <input type="checkbox" checked={form.teacherIds.includes(t._id)}
                          onChange={() => toggleTeacherId(t._id)}
                          className="w-4 h-4 rounded accent-indigo-600" />
                        <div>
                          <p className="text-xs font-medium text-gray-800">{t.fullName || "—"}</p>
                          <p className="text-[10px] text-gray-500">{t.email}</p>
                        </div>
                      </label>
                    ))}
                    {teachers.length === 0 && <p className="text-center py-4 text-xs text-gray-400">Không có giảng viên nào</p>}
                  </div>
                  {form.teacherIds.length > 0 && (
                    <p className="text-xs text-indigo-600">✓ Đã chọn {form.teacherIds.length} giảng viên</p>
                  )}
                </div>
              )}

              {/* User Scope Targets */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Đối tượng áp dụng</label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 cursor-pointer text-sm text-gray-700">
                    <input type="radio" name="scope" checked={form.scope === "all" || !form.scope}
                      onChange={() => setForm(f => ({ ...f, scope: "all" }))}
                      className="w-4 h-4 accent-indigo-600 cursor-pointer" />
                    <span>Tất cả học viên</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-sm text-gray-700">
                    <input type="radio" name="scope" checked={form.scope === "specific"}
                      onChange={() => setForm(f => ({ ...f, scope: "specific" }))}
                      className="w-4 h-4 accent-indigo-600 cursor-pointer" />
                    <span>Học viên cụ thể</span>
                  </label>
                </div>
              </div>

              {form.scope === "specific" && (
                <div className="space-y-1.5">
                  <label className="block text-sm font-semibold text-gray-700">Chọn học viên áp dụng</label>
                  <input type="text" placeholder="🔍 Tìm kiếm học viên theo tên hoặc email..." value={studentSearch}
                    onChange={e => setStudentSearch(e.target.value)}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white" />
                  <div className="border border-gray-200 rounded-xl max-h-40 overflow-y-auto p-2 space-y-1 bg-gray-50">
                    {students.filter(s =>
                      s.fullName?.toLowerCase().includes(studentSearch.toLowerCase()) ||
                      s.email?.toLowerCase().includes(studentSearch.toLowerCase())
                    ).map(s => (
                      <label key={s._id} className="flex items-center gap-3 px-3 py-2 hover:bg-indigo-50 rounded-lg cursor-pointer">
                        <input type="checkbox" checked={form.userIds.includes(s._id)}
                          onChange={() => toggleUserId(s._id)}
                          className="w-4 h-4 rounded accent-indigo-600" />
                        <div>
                          <p className="text-xs font-semibold text-gray-800">{s.fullName || "—"}</p>
                          <p className="text-[10px] text-gray-500">{s.email}</p>
                        </div>
                      </label>
                    ))}
                    {students.filter(s =>
                      s.fullName?.toLowerCase().includes(studentSearch.toLowerCase()) ||
                      s.email?.toLowerCase().includes(studentSearch.toLowerCase())
                    ).length === 0 && <p className="text-center py-4 text-xs text-gray-400">Không tìm thấy học viên nào</p>}
                  </div>
                  {form.userIds.length > 0 && (
                    <p className="text-xs text-indigo-600 font-semibold">✓ Đã chọn {form.userIds.length} học viên</p>
                  )}
                </div>
              )}

              <div className="flex items-center gap-3 pt-2">
                <Switch checked={form.isActive} onChange={v => setForm(f => ({ ...f, isActive: v }))} />
                <span className="text-sm font-medium text-gray-700">Kích hoạt mã ngay</span>
              </div>
            </div>
            <div className="sticky bottom-0 bg-white px-8 py-5 border-t border-gray-100 flex items-center justify-end gap-3 z-10">
              <button onClick={() => setShowModal(false)}
                className="px-6 py-2.5 rounded-xl border border-gray-200 text-gray-600 text-sm font-semibold hover:bg-gray-50">Hủy</button>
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
                className="flex-1 py-2.5 rounded-xl border border-gray-200 text-gray-600 text-sm font-semibold hover:bg-gray-50">Hủy</button>
              <button onClick={() => handleDelete(deleteConfirm)}
                className="flex-1 py-2.5 rounded-xl bg-red-500 text-white text-sm font-semibold hover:bg-red-600">Xóa</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
