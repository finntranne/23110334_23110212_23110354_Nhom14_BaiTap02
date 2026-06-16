import React, { useState, useEffect } from "react";
import teacherAPI from "../../../services/teacherAPI";

function timeAgo(date) {
  if (!date) return "chưa rõ";
  const now = Date.now();
  const d = new Date(date).getTime();
  const diff = Math.floor((now - d) / 1000);
  if (diff < 60) return `${diff} giây trước`;
  if (diff < 3600) return `${Math.floor(diff / 60)} phút trước`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} giờ trước`;
  return `${Math.floor(diff / 86400)} ngày trước`;
}

const SUBTABS = [
  { key: "qa", label: "❓ Câu hỏi & Bình luận" },
  { key: "submissions", label: "📝 Chấm bài" },
  { key: "announcements", label: "📢 Thông báo lớp" },
];

export default function InteractionTab() {
  const [activeSubTab, setActiveSubTab] = useState("qa");
  const [courses, setCourses] = useState([]);
  const [qaList, setQaList] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);

  const [answeringId, setAnsweringId] = useState(null);
  const [answerText, setAnswerText] = useState("");
  const [gradingId, setGradingId] = useState(null);
  const [gradeScore, setGradeScore] = useState("");
  const [showAnnModal, setShowAnnModal] = useState(false);
  const [annForm, setAnnForm] = useState({ course: "", title: "", content: "" });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [qaRes, subRes, annRes, coursesRes] = await Promise.all([
        teacherAPI.getQA(),
        teacherAPI.getSubmissions(),
        teacherAPI.getAnnouncements(),
        teacherAPI.getCourses()
      ]);
      if (qaRes.success) setQaList(qaRes.data);
      if (subRes.success) setSubmissions(subRes.data);
      if (annRes.success) setAnnouncements(annRes.data);
      if (coursesRes.success) setCourses(coursesRes.data);
    } catch (err) {
      console.error("Error loading interaction data:", err);
    } finally {
      setLoading(false);
    }
  };

  const submitAnswer = async (id) => {
    if (!answerText.trim()) return;
    try {
      const res = await teacherAPI.answerQA(id, answerText);
      if (res.success) {
        loadData();
        setAnsweringId(null);
        setAnswerText("");
      }
    } catch (err) {
      alert("Lỗi trả lời câu hỏi: " + (err.response?.data?.message || err.message));
    }
  };

  const submitGrade = async (id) => {
    const score = parseFloat(gradeScore);
    if (isNaN(score)) return;
    try {
      const res = await teacherAPI.gradeSubmission(id, score);
      if (res.success) {
        loadData();
        setGradingId(null);
        setGradeScore("");
      }
    } catch (err) {
      alert("Lỗi chấm bài: " + (err.response?.data?.message || err.message));
    }
  };

  const submitAnnouncement = async () => {
    if (!annForm.course || !annForm.title || !annForm.content) return;
    try {
      const res = await teacherAPI.createAnnouncement({
        courseId: annForm.course,
        title: annForm.title,
        content: annForm.content
      });
      if (res.success) {
        loadData();
        setShowAnnModal(false);
        setAnnForm({ course: "", title: "", content: "" });
      }
    } catch (err) {
      alert("Lỗi đăng thông báo: " + (err.response?.data?.message || err.message));
    }
  };

  const removeAnnouncement = async (id) => {
    if (!confirm("Bạn chắc chắn muốn xóa thông báo này?")) return;
    try {
      const res = await teacherAPI.deleteAnnouncement(id);
      if (res.success) {
        loadData();
      }
    } catch (err) {
      alert("Lỗi xóa thông báo: " + (err.response?.data?.message || err.message));
    }
  };

  if (loading) {
    return <div className="text-center py-12 text-gray-500 font-semibold">Đang tải dữ liệu tương tác...</div>;
  }

  return (
    <div className="space-y-5">
      {/* Sub-tabs */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit">
        {SUBTABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setActiveSubTab(t.key)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
              activeSubTab === t.key
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Q&A Section */}
      {activeSubTab === "qa" && (
        <div className="space-y-4">
          {/* Filter */}
          <div className="flex gap-2">
            <span className="text-sm text-gray-500">
              {qaList.filter((q) => !q.answered).length} câu chờ trả lời ·{" "}
              {qaList.filter((q) => q.answered).length} đã trả lời
            </span>
          </div>

          {qaList.map((q) => (
            <div
              key={q._id}
              className={`bg-white rounded-2xl border shadow-sm overflow-hidden transition ${
                q.answered ? "border-gray-100" : "border-yellow-200"
              }`}
            >
              {/* Question */}
              <div className="p-5">
                <div className="flex items-start gap-3">
                  <div
                    className="w-9 h-9 rounded-full flex items-center justify-center text-white font-bold text-sm flex-shrink-0"
                    style={{ background: "linear-gradient(135deg,#06b6d4,#3b82f6)" }}
                  >
                    {q.student.substring(0, 1)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-gray-800">{q.student}</span>
                      <span className="text-xs text-gray-400">·</span>
                      <span className="text-xs text-gray-400">{q.course}</span>
                      <span className="text-xs text-gray-400">·</span>
                      <span className="text-xs text-gray-400">{timeAgo(q.time)}</span>
                      {!q.answered && (
                        <span className="px-2 py-0.5 rounded-full bg-yellow-100 text-yellow-700 text-xs font-semibold">
                          Chờ trả lời
                        </span>
                      )}
                      {q.answered && (
                        <span className="px-2 py-0.5 rounded-full bg-green-100 text-green-700 text-xs font-semibold">
                          Đã trả lời
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-400 mt-0.5">📖 {q.lesson}</p>
                    <p className="text-sm text-gray-700 mt-2 leading-relaxed">{q.question}</p>
                  </div>
                </div>

                {/* Existing answer */}
                {q.answered && q.answer && (
                  <div className="mt-4 ml-12 bg-cyan-50 border border-cyan-100 rounded-xl p-3">
                    <p className="text-xs font-semibold text-cyan-600 mb-1">👨‍🏫 Giảng viên:</p>
                    <p className="text-sm text-gray-700">{q.answer}</p>
                  </div>
                )}

                {/* Answer input */}
                {answeringId === q._id ? (
                  <div className="mt-4 ml-12 space-y-2">
                    <textarea
                      value={answerText}
                      onChange={(e) => setAnswerText(e.target.value)}
                      rows={3}
                      placeholder="Nhập câu trả lời..."
                      className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400 resize-none"
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={() => submitAnswer(q._id)}
                        disabled={!answerText.trim()}
                        className="px-4 py-2 rounded-xl text-white text-xs font-semibold disabled:opacity-50 hover:brightness-110 transition"
                        style={{ background: "linear-gradient(90deg,#06b6d4,#3b82f6)" }}
                      >
                        Gửi trả lời
                      </button>
                      <button
                        onClick={() => { setAnsweringId(null); setAnswerText(""); }}
                        className="px-4 py-2 rounded-xl border border-gray-200 text-xs text-gray-600 hover:bg-gray-50 transition"
                      >
                        Hủy
                      </button>
                    </div>
                  </div>
                ) : (
                  !q.answered && (
                    <div className="mt-3 ml-12">
                      <button
                        onClick={() => setAnsweringId(q._id)}
                        className="px-4 py-2 rounded-xl text-xs font-semibold text-cyan-600 bg-cyan-50 hover:bg-cyan-100 transition"
                      >
                        Trả lời ngay
                      </button>
                    </div>
                  )
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Submissions / Grade Section */}
      {activeSubTab === "submissions" && (
        <div className="space-y-4">
          <p className="text-sm text-gray-500">
            {submissions.filter((s) => s.score === null).length} bài chờ chấm ·{" "}
            {submissions.filter((s) => s.score !== null).length} đã chấm
          </p>

          {submissions.map((sub) => (
            <div
              key={sub._id}
              className={`bg-white rounded-2xl border shadow-sm p-5 ${
                sub.score === null ? "border-yellow-200" : "border-gray-100"
              }`}
            >
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <div
                      className="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-xs flex-shrink-0"
                      style={{ background: "linear-gradient(135deg,#06b6d4,#3b82f6)" }}
                    >
                      {sub.student.substring(0, 1)}
                    </div>
                    <span className="text-sm font-semibold text-gray-800">{sub.student}</span>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    📚 {sub.course} · 📝 {sub.quiz} · ⏱ {timeAgo(sub.time)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  {sub.score !== null ? (
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-lg font-bold ${
                          sub.score >= 8 ? "text-green-600" : sub.score >= 5 ? "text-yellow-600" : "text-red-600"
                        }`}
                      >
                        {sub.score}/10
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-green-100 text-green-700 text-xs font-semibold">
                        Đã chấm
                      </span>
                    </div>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full bg-yellow-100 text-yellow-700 text-xs font-semibold">
                      Chờ chấm
                    </span>
                  )}
                  {gradingId === sub._id ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min="0"
                        max="10"
                        step="0.5"
                        value={gradeScore}
                        onChange={(e) => setGradeScore(e.target.value)}
                        placeholder="0-10"
                        className="w-20 border border-gray-200 rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"
                      />
                      <button
                        onClick={() => submitGrade(sub._id)}
                        className="px-3 py-1.5 rounded-lg text-white text-xs font-semibold hover:brightness-110 transition"
                        style={{ background: "linear-gradient(90deg,#06b6d4,#3b82f6)" }}
                      >
                        Lưu
                      </button>
                      <button
                        onClick={() => { setGradingId(null); setGradeScore(""); }}
                        className="text-gray-400 text-xs"
                      >
                        ✕
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => { setGradingId(sub._id); setGradeScore(sub.score?.toString() || ""); }}
                      className="px-3 py-1.5 rounded-lg bg-cyan-50 text-cyan-600 text-xs font-semibold hover:bg-cyan-100 transition"
                    >
                      {sub.score !== null ? "Sửa điểm" : "Chấm bài"}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Announcements */}
      {activeSubTab === "announcements" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={() => setShowAnnModal(true)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-white text-sm font-semibold hover:brightness-110 transition"
              style={{ background: "linear-gradient(90deg,#06b6d4,#3b82f6)" }}
            >
              + Tạo thông báo
            </button>
          </div>

          {announcements.map((ann) => (
            <div key={ann._id} className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-base">📢</span>
                    <h4 className="font-bold text-gray-800 text-sm">{ann.title}</h4>
                  </div>
                  <p className="text-xs text-gray-400 mb-2">
                    📚 {ann.course} · {timeAgo(ann.time)}
                  </p>
                  <p className="text-sm text-gray-600 leading-relaxed">{ann.content}</p>
                </div>
                <button
                  onClick={() => removeAnnouncement(ann._id)}
                  className="text-gray-300 hover:text-red-400 transition text-lg ml-2 flex-shrink-0"
                >
                  ✕
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Announcement Modal */}
      {showAnnModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4">
            <div
              className="px-6 py-4 text-white"
              style={{ background: "linear-gradient(90deg,#06b6d4,#3b82f6)" }}
            >
              <h3 className="font-bold">📢 Tạo thông báo cho lớp học</h3>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="text-xs font-semibold text-gray-600 mb-1 block">Khóa học</label>
                <select
                  value={annForm.course}
                  onChange={(e) => setAnnForm({ ...annForm, course: e.target.value })}
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"
                >
                  <option value="">Chọn khóa học</option>
                  {courses.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600 mb-1 block">Tiêu đề</label>
                <input
                  value={annForm.title}
                  onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })}
                  placeholder="Tiêu đề thông báo..."
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-gray-600 mb-1 block">Nội dung</label>
                <textarea
                  value={annForm.content}
                  onChange={(e) => setAnnForm({ ...annForm, content: e.target.value })}
                  rows={4}
                  placeholder="Nội dung thông báo..."
                  className="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-400 resize-none"
                />
              </div>
            </div>
            <div className="px-6 py-4 border-t border-gray-100 flex gap-3 justify-end">
              <button
                onClick={() => setShowAnnModal(false)}
                className="px-4 py-2 rounded-xl border border-gray-200 text-sm text-gray-600 hover:bg-gray-50 transition"
              >
                Hủy
              </button>
              <button
                onClick={submitAnnouncement}
                disabled={!annForm.course || !annForm.title || !annForm.content}
                className="px-5 py-2 rounded-xl text-white text-sm font-semibold disabled:opacity-50 hover:brightness-110 transition"
                style={{ background: "linear-gradient(90deg,#06b6d4,#3b82f6)" }}
              >
                Đăng thông báo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
