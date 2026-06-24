import React, { useState, useEffect } from "react";
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from "recharts";
import { useSelector } from "react-redux";

const COLORS = ["#06b6d4", "#3b82f6", "#8b5cf6", "#ec4899", "#f59e0b", "#10b981"];

function formatVND(n) {
  if (!n) return "0đ";
  if (n >= 1000000) return (n / 1000000).toFixed(1) + "M đ";
  if (n >= 1000) return (n / 1000).toFixed(0) + "K đ";
  return n.toLocaleString("vi-VN") + "đ";
}

function KPICard({ icon, label, value, sub, gradient }) {
  return (
    <div
      className="relative overflow-hidden rounded-2xl p-5 text-white shadow-lg"
      style={{ background: gradient }}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-white/70 font-medium mb-1">{label}</p>
          <p className="text-2xl font-bold">{value}</p>
          {sub && <p className="text-xs text-white/60 mt-1">{sub}</p>}
        </div>
        <div className="text-3xl opacity-80">{icon}</div>
      </div>
      <div className="absolute -bottom-3 -right-3 w-20 h-20 rounded-full opacity-10 bg-white" />
    </div>
  );
}

import teacherAPI from "../../../services/teacherAPI";

export default function TeacherStatsTab() {
  const { user } = useSelector((state) => state.auth);
  const [range, setRange] = useState("month");
  const [stats, setStats] = useState({
    totalStudents: 0,
    revenue: 0,
    avgRating: 0,
    avgProgress: 0,
    coursesCount: 0,
    courseStats: [],
    ratingDist: [],
    monthlyStats: []
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchStats = async () => {
      setLoading(true);
      try {
        const res = await teacherAPI.getStats(range);
        if (res.success) {
          setStats(res.data);
        }
      } catch (err) {
        console.error(err);
        setError("Không thể tải dữ liệu thống kê. Vui lòng thử lại.");
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, [range]);

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-10 h-10 rounded-full border-4 border-cyan-500 border-t-transparent animate-spin" />
    </div>
  );

  if (error) return (
    <div className="flex items-center justify-center h-64 text-red-500">{error}</div>
  );

  const totalStudents = stats.totalStudents;
  const totalRevenue = stats.revenue;
  const avgRating = stats.avgRating;
  const avgCompletion = stats.avgProgress;

  const revenueData = stats.monthlyStats || [];
  const courseStats = stats.courseStats || [];

  // Convert raw counts to percentages for pie chart
  const rawRatingDist = stats.ratingDist || [];
  const totalRatings = rawRatingDist.reduce((s, r) => s + (r.value || 0), 0);
  const ratingDist = rawRatingDist.map(r => ({
    ...r,
    count: r.value,
    value: totalRatings > 0 ? Math.round((r.value / totalRatings) * 100) : 0
  }));

  return (
    <div className="space-y-6">
      {/* Welcome */}
      <div
        className="rounded-2xl p-6 text-white"
        style={{ background: "linear-gradient(135deg, #0369a1, #06b6d4, #3b82f6)" }}
      >
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-white/20 flex items-center justify-center text-2xl">
            👨‍🏫
          </div>
          <div>
            <h2 className="text-xl font-bold">Xin chào, {user?.fullName || "Giảng viên"}!</h2>
            <p className="text-white/80 text-sm mt-0.5">
              Tổng quan hoạt động giảng dạy của bạn tháng này
            </p>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          icon="👨‍🎓"
          label="Tổng học viên"
          value={totalStudents.toLocaleString()}
          sub="đang đăng ký"
          gradient="linear-gradient(135deg,#06b6d4,#0284c7)"
        />
        <KPICard
          icon="💰"
          label="Tổng doanh thu"
          value={formatVND(totalRevenue)}
          sub="từ tất cả khóa học"
          gradient="linear-gradient(135deg,#3b82f6,#6366f1)"
        />
        <KPICard
          icon="⭐"
          label="Rating trung bình"
          value={avgRating}
          sub="trên thang 5 sao"
          gradient="linear-gradient(135deg,#f59e0b,#ef4444)"
        />
        <KPICard
          icon="📈"
          label="Tỷ lệ hoàn thành"
          value={`${avgCompletion}%`}
          sub="trung bình các khóa"
          gradient="linear-gradient(135deg,#10b981,#06b6d4)"
        />
      </div>

      {/* Revenue Chart */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-base font-bold text-gray-800">
            📊 Doanh thu & Học viên theo {range === "week" ? "tuần (7 ngày qua)" : range === "year" ? "năm" : "tháng"}
          </h3>
          <div className="flex gap-2">
            {["week", "month", "year"].map((r) => (
              <button
                key={r}
                onClick={() => setRange(r)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  range === r
                    ? "text-white shadow"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
                style={range === r ? { background: "linear-gradient(90deg,#06b6d4,#3b82f6)" } : {}}
              >
                {r === "week" ? "Tuần" : r === "month" ? "Tháng" : "Năm"}
              </button>
            ))}
          </div>
        </div>
        <ResponsiveContainer width="100%" height={260}>
          <AreaChart data={revenueData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
            <defs>
              <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="studentGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#94a3b8" }} />
            <YAxis
              yAxisId="left"
              tickFormatter={(v) => formatVND(v)}
              tick={{ fontSize: 10, fill: "#94a3b8" }}
            />
            <YAxis
              yAxisId="right"
              orientation="right"
              tick={{ fontSize: 10, fill: "#94a3b8" }}
            />
            <Tooltip
              formatter={(v, name, props) => {
                const isRevenue = name === "Doanh thu" || name === "revenue" || props?.dataKey === "revenue";
                return isRevenue ? [formatVND(v), "Doanh thu"] : [v + " học viên", "Học viên"];
              }}
            />
            <Legend />
            <Area
              yAxisId="left"
              type="monotone"
              dataKey="revenue"
              stroke="#06b6d4"
              strokeWidth={2.5}
              fill="url(#revenueGrad)"
              name="Doanh thu"
            />
            <Area
              yAxisId="right"
              type="monotone"
              dataKey="students"
              stroke="#3b82f6"
              strokeWidth={2.5}
              fill="url(#studentGrad)"
              name="Học viên"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Course Stats + Rating */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Course Performance */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <h3 className="text-base font-bold text-gray-800 mb-4">🏆 Hiệu suất từng khóa học</h3>
          <div className="space-y-3">
            {courseStats.length === 0 ? (
            <div className="flex items-center justify-center h-24 text-gray-400 text-sm">Chưa có dữ liệu khóa học</div>
          ) : courseStats.map((c, i) => (
              <div key={i} className="flex items-center gap-4 p-3 rounded-xl hover:bg-gray-50 transition">
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-sm flex-shrink-0"
                  style={{ background: COLORS[i % COLORS.length] }}
                >
                  {i + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-800 truncate">{c.name}</p>
                  <div className="flex items-center gap-3 mt-1">
                    <span className="text-xs text-gray-500">👨‍🎓 {c.students}</span>
                    <span className="text-xs text-yellow-500">⭐ {c.rating}</span>
                    <span className="text-xs text-gray-500">📈 {c.completion}%</span>
                  </div>
                  {/* Completion bar */}
                  <div className="mt-1.5 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${c.completion}%`,
                        background: COLORS[i % COLORS.length],
                      }}
                    />
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="text-sm font-bold text-gray-800">{formatVND(c.revenue)}</p>
                  <p className="text-xs text-gray-400">doanh thu</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Rating Distribution */}
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <h3 className="text-base font-bold text-gray-800 mb-4">⭐ Phân bố đánh giá</h3>
          {ratingDist.length === 0 || totalRatings === 0 ? (
            <div className="flex items-center justify-center h-40 text-gray-400 text-sm">Chưa có đánh giá</div>
          ) : (
            <>
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={ratingDist}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    dataKey="value"
                    startAngle={90}
                    endAngle={-270}
                  >
                    {ratingDist.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v) => [v + "%", "Tỷ lệ"]} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-1.5 mt-2">
                {ratingDist.map((r, i) => (
                  <div key={i} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                        style={{ background: COLORS[i % COLORS.length] }}
                      />
                      <span className="text-gray-600">{r.name}</span>
                    </div>
                    <div className="text-right">
                      <span className="font-semibold text-gray-800">{r.value}%</span>
                      <span className="text-gray-400 ml-1">({r.count})</span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
