import React, { useState, useEffect } from "react";
import { Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from "recharts";
import teacherAPI from "../../../services/teacherAPI";

function timeAgo(date) {
  if (!date) return "chưa hoạt động";
  const now = Date.now();
  const d = new Date(date).getTime();
  const diff = Math.floor((now - d) / 1000);
  if (diff < 60) return `${diff} giây trước`;
  if (diff < 3600) return `${Math.floor(diff / 60)} phút trước`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} giờ trước`;
  return `${Math.floor(diff / 86400)} ngày trước`;
}

function getProgressColor(p) {
  if (p >= 80) return "#10b981";
  if (p >= 50) return "#3b82f6";
  if (p >= 20) return "#f59e0b";
  return "#ef4444";
}

export default function StudentsTab() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [showNotifyModal, setShowNotifyModal] = useState(false);
  const [notifyMsg, setNotifyMsg] = useState("");
  const [notifyTarget, setNotifyTarget] = useState(null);
  const [sendingNotify, setSendingNotify] = useState(false);

  useEffect(() => {
    fetchStudents();
  }, []);

  const fetchStudents = async () => {
    try {
      const res = await teacherAPI.getStudents();
      if (res.success) {
        setStudents(res.data);
      }
    } catch (err) {
      console.error("Error fetching students:", err);
    } finally {
      setLoading(false);
    }
  };

  const filtered = students.filter(
    (s) =>
      !search ||
      (s.fullName && s.fullName.toLowerCase().includes(search.toLowerCase())) ||
      (s.email && s.email.toLowerCase().includes(search.toLowerCase()))
  );

  const sendNotification = async () => {
    if (!notifyMsg.trim()) {
      toast.error("Vui lòng nhập nội dung thông báo");
      return;
    }

    setSendingNotify(true);
    try {
      if (notifyTarget) {
        await teacherAPI.notifyStudent({
          userId: notifyTarget._id,
          title: "Thông báo từ Giảng viên",
          message: notifyMsg
        });
        toast.success(`Đã gửi thông báo tới ${notifyTarget.fullName}`, {
          icon: "✉️",
          duration: 3000
        });
      } else {
        // Notify all
        await Promise.all(students.map(s =>
          teacherAPI.notifyStudent({
            userId: s._id,
            title: "Thông báo từ Giảng viên",
            message: notifyMsg
          })
        ));
        toast.success(`Đã gửi thông báo tới tất cả ${students.length} học viên`, {
          icon: "📢",
          duration: 3000
        });
      }
      setNotifyMsg("");
      setShowNotifyModal(false);
      setNotifyTarget(null);
    } catch (err) {
      toast.error("❌ Lỗi gửi thông báo: " + (err.response?.data?.message || err.message), {
        duration: 4000
      });
    } finally {
      setSendingNotify(false);
    }
  };

  // Phân bố tiến độ học viên động
  const ranges = [
    { name: "0-20%", min: 0, max: 20, count: 0 },
    { name: "21-40%", min: 21, max: 40, count: 0 },
    { name: "41-60%", min: 41, max: 60, count: 0 },
    { name: "61-80%", min: 61, max: 80, count: 0 },
    { name: "81-100%", min: 81, max: 100, count: 0 }
  ];

  students.forEach(s => {
    const vals = Object.values(s.progress || {});
    const avg = vals.length > 0 ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
    const rng = ranges.find(r => avg >= r.min && avg <= r.max);
    if (rng) rng.count++;
  });

  if (loading) {
    return <div className="text-center py-12 text-gray-500">Đang tải danh sách học viên...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Tổng học viên", value: students.length, icon: "👨‍🎓", color: "#06b6d4" },
          { label: "Hoàn thành 100%", value: students.filter(s => Object.values(s.progress || {}).some(p => p === 100)).length, icon: "🏆", color: "#10b981" },
          { label: "Đang học", value: students.filter(s => Object.values(s.progress || {}).some(p => p > 0 && p < 100)).length, icon: "📚", color: "#3b82f6" },
          { label: "Mới trong tháng", value: students.filter(s => (new Date() - new Date(s.joinedAt)) < 30 * 24 * 60 * 60 * 1000).length, icon: "✨", color: "#8b5cf6" },
        ].map((card, i) => (
          <div
            key={i}
            className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm flex items-center gap-3"
          >
            <div
              className="w-11 h-11 rounded-xl flex items-center justify-center text-xl flex-shrink-0"
              style={{ background: card.color + "20" }}
            >
              {card.icon}
            </div>
            <div>
              <p className="text-xl font-bold text-gray-900">{card.value}</p>
              <p className="text-xs text-gray-500">{card.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Progress Chart */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
        <h3 className="text-base font-bold text-gray-800 mb-4">📊 Phân bố tiến độ học viên</h3>
        <ResponsiveContainer width="100%" height={180}>
          <BarChart data={ranges} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
            <defs>
              <linearGradient id="progressGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#06b6d4" stopOpacity={0.9} />
                <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.7} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#94a3b8" }} />
            <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} />
            <Tooltip formatter={(v) => [v + " học viên", "Số lượng"]} />
            <Bar dataKey="count" fill="url(#progressGrad)" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Student List */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 p-5 border-b border-gray-100">
          <h3 className="text-base font-bold text-gray-800">👥 Danh sách học viên</h3>
          <div className="flex gap-3">
            <div className="relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">🔍</span>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm học viên..."
                className="pl-9 pr-4 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"
              />
            </div>
            <button
              onClick={() => { setNotifyTarget(null); setShowNotifyModal(true); }}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-white text-sm font-semibold hover:brightness-110 transition"
              style={{ background: "linear-gradient(90deg,#06b6d4,#3b82f6)" }}
            >
              📢 Thông báo tất cả
            </button>
          </div>
        </div>

        <div className="divide-y divide-gray-50">
          {filtered.map((student) => {
            const avgProgress = Math.round(
              Object.values(student.progress).reduce((a, b) => a + b, 0) /
              Object.values(student.progress).length
            );
            return (
              <div key={student._id} className="px-5 py-4 hover:bg-gray-50 transition">
                <div className="flex items-center gap-4">
                  {/* Avatar */}
                  <div
                    className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0"
                    style={{ background: "linear-gradient(135deg,#06b6d4,#3b82f6)" }}
                  >
                    {student.fullName.substring(0, 1)}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-semibold text-gray-800">{student.fullName}</p>
                      <span className="text-xs text-gray-400">{student.email}</span>
                    </div>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {student.courses.length} khóa · Hoạt động {timeAgo(student.lastActivity)}
                    </p>
                    {/* Overall progress bar */}
                    <div className="mt-1.5 flex items-center gap-2">
                      <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden max-w-[120px]">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${avgProgress}%`,
                            background: getProgressColor(avgProgress),
                          }}
                        />
                      </div>
                      <span className="text-xs font-semibold" style={{ color: getProgressColor(avgProgress) }}>
                        {avgProgress}%
                      </span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2 flex-shrink-0">
                    <button
                      onClick={() => setSelectedStudent(student)}
                      className="px-3 py-1.5 rounded-lg bg-cyan-50 text-cyan-600 text-xs font-semibold hover:bg-cyan-100 transition"
                    >
                      Chi tiết
                    </button>
                    <button
                      onClick={() => { setNotifyTarget(student); setShowNotifyModal(true); }}
                      className="px-3 py-1.5 rounded-lg bg-blue-50 text-blue-600 text-xs font-semibold hover:bg-blue-100 transition"
                    >
                      Nhắn tin
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Student Detail Modal */}
      {selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg mx-4 overflow-hidden">
            <div
              className="px-6 py-5 text-white flex items-center justify-between"
              style={{ background: "linear-gradient(90deg,#06b6d4,#3b82f6)" }}
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center text-lg font-bold">
                  {selectedStudent.fullName.substring(0, 1)}
                </div>
                <div>
                  <p className="font-bold">{selectedStudent.fullName}</p>
                  <p className="text-white/80 text-xs">{selectedStudent.email}</p>
                </div>
              </div>
              <button onClick={() => setSelectedStudent(null)} className="text-white/80 hover:text-white text-xl">✕</button>
            </div>
            <div className="p-6 space-y-4">
              <h4 className="font-semibold text-gray-800 text-sm">📊 Tiến độ từng khóa học</h4>
              {Object.entries(selectedStudent.progress).map(([course, p]) => (
                <div key={course}>
                  <div className="flex justify-between text-xs text-gray-600 mb-1">
                    <span>{course}</span>
                    <span className="font-semibold" style={{ color: getProgressColor(p) }}>{p}%</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${p}%`, background: getProgressColor(p) }}
                    />
                  </div>
                </div>
              ))}
              <div className="flex items-center justify-between text-xs text-gray-500 pt-2 border-t border-gray-100">
                <span>🗓 Đăng ký: {new Date(selectedStudent.joinedAt).toLocaleDateString("vi-VN")}</span>
                <span>🕐 Lần cuối: {timeAgo(selectedStudent.lastActivity)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Notify Modal */}
      {showNotifyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4">
            <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-gray-900 flex items-center gap-2">
                  📢 Gửi thông báo
                </h3>
                <p className="text-xs text-gray-500 mt-1">
                  {notifyTarget ? (
                    <span>Gửi tới: <strong>{notifyTarget.fullName}</strong></span>
                  ) : (
                    <span>Gửi tới: <strong className="text-cyan-600">{students.length} học viên</strong></span>
                  )}
                </p>
              </div>
              <button
                onClick={() => { setShowNotifyModal(false); setNotifyMsg(""); }}
                disabled={sendingNotify}
                className="text-gray-400 hover:text-gray-600 text-xl disabled:opacity-50"
              >
                ✕
              </button>
            </div>
            <div className="p-6">
              <textarea
                value={notifyMsg}
                onChange={(e) => setNotifyMsg(e.target.value)}
                rows={4}
                placeholder="Nội dung thông báo..."
                disabled={sendingNotify}
                className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400 resize-none disabled:opacity-50"
              />
              <div className="mt-2 text-xs text-gray-400">
                {notifyMsg.length} / 500 ký tự
              </div>
            </div>
            <div className="px-6 py-4 border-t border-gray-100 flex gap-3 justify-end">
              <button
                onClick={() => { setShowNotifyModal(false); setNotifyMsg(""); }}
                disabled={sendingNotify}
                className="px-4 py-2 rounded-xl border border-gray-200 text-sm text-gray-600 hover:bg-gray-50 transition disabled:opacity-50"
              >
                Hủy
              </button>
              <button
                onClick={sendNotification}
                disabled={!notifyMsg.trim() || sendingNotify}
                className="px-5 py-2 rounded-xl text-white text-sm font-semibold disabled:opacity-50 hover:brightness-110 transition flex items-center gap-2"
                style={{ background: "linear-gradient(90deg,#06b6d4,#3b82f6)" }}
              >
                {sendingNotify ? (
                  <>
                    <Loader2 size={16} className="animate-spin" />
                    <span>Đang gửi...</span>
                  </>
                ) : (
                  <>
                    <span>📢</span>
                    <span>Gửi thông báo</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
