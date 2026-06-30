import React, { useState, useEffect, useRef } from "react";
import {
  BarChart, Bar, AreaChart, Area, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from "recharts";
import {
  fetchAdminStats, fetchRevenueChart, fetchCashflow,
  fetchNewCustomersChart, fetchTopProducts
} from "../../../services/adminAPI";

const COLORS_PIE = ["#6366f1", "#f59e0b", "#10b981", "#ef4444", "#8b5cf6", "#06b6d4"];

function formatVND(n) {
  if (!n) return "0đ";
  if (n >= 1000000) return (n / 1000000).toFixed(1) + "M đ";
  if (n >= 1000) return (n / 1000).toFixed(0) + "K đ";
  return n.toLocaleString("vi-VN") + "đ";
}

function KPICard({ icon, label, value, sub, color, gradient }) {
  return (
    <div className={`relative overflow-hidden rounded-2xl p-5 text-white shadow-lg`}
      style={{ background: gradient }}>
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

const RANGE_OPTIONS = [
  { key: "day", label: "Hôm nay" },
  { key: "week", label: "7 ngày" },
  { key: "month", label: "Tháng này" },
  { key: "year", label: "Năm nay" },
];

const STATUS_LABELS = {
  completed: "Đã nhận ví",
  shipping: "Đang giao",
  confirmed: "Đã xác nhận",
  preparing: "Đang chuẩn bị",
  pending: "Chờ xử lý",
  cancelled: "Đã hủy",
  cancel_requested: "Yêu cầu hủy",
};
const STATUS_COLORS = {
  completed: "#10b981", shipping: "#6366f1", confirmed: "#3b82f6",
  preparing: "#f59e0b", pending: "#94a3b8", cancelled: "#ef4444", cancel_requested: "#f97316"
};

export default function StatsTab() {
  const [stats, setStats] = useState(null);
  const [revenueData, setRevenueData] = useState([]);
  const [cashflow, setCashflow] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [topProducts, setTopProducts] = useState([]);
  const [range, setRange] = useState("month");
  const [cusRange, setCusRange] = useState("month");
  const [loading, setLoading] = useState(true);
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  useEffect(() => {
    Promise.all([fetchAdminStats(), fetchCashflow(), fetchTopProducts()])
      .then(([s, cf, tp]) => {
        setStats(s.data.data);
        setCashflow(cf.data.data || []);
        setTopProducts(tp.data.data || []);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const params = fromDate && toDate ? { from: fromDate, to: toDate } : { range };
    fetchRevenueChart(params)
      .then(r => setRevenueData(r.data.data || []))
      .catch(console.error);
  }, [range, fromDate, toDate]);

  useEffect(() => {
    fetchNewCustomersChart({ range: cusRange })
      .then(r => setCustomers(r.data.data || []))
      .catch(console.error);
  }, [cusRange]);

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-10 h-10 rounded-full border-4 border-indigo-500 border-t-transparent animate-spin" />
    </div>
  );

  const pieData = cashflow
    .filter(c => c.total > 0 && c.status !== "preparing" && c.status !== "shipping")
    .map(c => ({
      name: STATUS_LABELS[c.status] || c.status,
      value: c.total,
      status: c.status
    }));

  const revenueChartData = revenueData.map(d => ({ label: d._id, revenue: d.revenue, orders: d.orders }));
  const customerChartData = customers.map(d => ({ label: d._id, count: d.count }));
  const top10 = topProducts.slice(0, 10);
  const top5Pie = topProducts.slice(0, 5).map(p => ({
    name: p.title ? (p.title.length > 20 ? p.title.substring(0, 20) + "..." : p.title) : "—",
    value: p.revenue
  }));

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <KPICard icon="💰" label="Doanh thu hôm nay"
          value={formatVND(stats?.revenueToday)}
          sub={`${stats?.ordersToday || 0} gói`}
          gradient="linear-gradient(135deg,#6366f1,#8b5cf6)" />
        <KPICard icon="📅" label="Doanh thu tháng này"
          value={formatVND(stats?.revenueMonth)}
          sub={`${stats?.ordersMonth || 0} gói`}
          gradient="linear-gradient(135deg,#0ea5e9,#6366f1)" />
        <KPICard icon="👥" label="Học viên mới trong tháng"
          value={(stats?.newCustomers || 0).toLocaleString()}
          sub="học viên mới"
          gradient="linear-gradient(135deg,#ec4899,#8b5cf6)" />
      </div>

      {/* Revenue Chart */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
        <div className="flex flex-wrap items-center justify-between mb-5 gap-3">
          <h3 className="text-base font-bold text-gray-800">📊 Doanh thu theo thời gian</h3>
          <div className="flex flex-wrap gap-2 items-center">
            {RANGE_OPTIONS.map(r => (
              <button key={r.key}
                onClick={() => { setRange(r.key); setFromDate(""); setToDate(""); }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${range === r.key && !fromDate ? "bg-indigo-600 text-white shadow" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}>
                {r.label}
              </button>
            ))}
            <div className="flex items-center gap-1 text-xs">
              <input type="date" value={fromDate} onChange={e => setFromDate(e.target.value)}
                className="border border-gray-200 rounded-lg px-2 py-1.5 text-gray-700 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-400" />
              <span className="text-gray-400">—</span>
              <input type="date" value={toDate} onChange={e => setToDate(e.target.value)}
                className="border border-gray-200 rounded-lg px-2 py-1.5 text-gray-700 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-400" />
            </div>
          </div>
        </div>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={revenueChartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
            <defs>
              <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#6366f1" stopOpacity={0.9} />
                <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0.7} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#94a3b8" }} />
            <YAxis tickFormatter={v => formatVND(v)} tick={{ fontSize: 11, fill: "#94a3b8" }} />
            <Tooltip formatter={(v, name) => [formatVND(v), "Doanh thu"]} labelStyle={{ color: "#374151" }} />
            <Bar dataKey="revenue" fill="url(#revenueGrad)" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Cashflow */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <h3 className="text-base font-bold text-gray-800 mb-4">💸 Quản lý dòng tiền</h3>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" outerRadius={90} dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  labelLine={false} fontSize={11}>
                  {pieData.map((entry, index) => (
                    <Cell key={entry.status} fill={STATUS_COLORS[entry.status] || COLORS_PIE[index % COLORS_PIE.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => formatVND(v)} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-48 text-gray-400">Chưa có dữ liệu dòng tiền</div>
          )}
        </div>
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <h3 className="text-base font-bold text-gray-800 mb-4">📋 Chi tiết dòng tiền</h3>
          <div className="space-y-2 max-h-52 overflow-y-auto">
            {cashflow
              .filter(item => item.status !== "preparing" && item.status !== "shipping")
              .map(item => (
                <div key={item.status} className="flex items-center justify-between py-2 px-3 rounded-xl hover:bg-gray-50">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full flex-shrink-0"
                      style={{ background: STATUS_COLORS[item.status] || "#94a3b8" }} />
                    <span className="text-sm text-gray-700">{STATUS_LABELS[item.status]}</span>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-gray-800">{formatVND(item.total)}</p>
                    <p className="text-xs text-gray-400">{item.count} đơn</p>
                  </div>
                </div>
              ))}
          </div>
        </div>
      </div>

      {/* New Customers */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-gray-800">👤 Khách hàng mới đăng ký</h3>
          <div className="flex gap-2">
            {["week", "month", "year"].map(r => (
              <button key={r} onClick={() => setCusRange(r)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${cusRange === r ? "bg-violet-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"}`}>
                {r === "week" ? "Tuần" : r === "month" ? "Tháng" : "Năm"}
              </button>
            ))}
          </div>
        </div>
        <ResponsiveContainer width="100%" height={220}>
          <AreaChart data={customerChartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
            <defs>
              <linearGradient id="cusGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#8b5cf6" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#8b5cf6" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#94a3b8" }} />
            <YAxis tick={{ fontSize: 11, fill: "#94a3b8" }} />
            <Tooltip formatter={(v) => [v, "Khách hàng mới"]} />
            <Area type="monotone" dataKey="count" stroke="#8b5cf6" strokeWidth={2.5}
              fill="url(#cusGrad)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Top Products */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <h3 className="text-base font-bold text-gray-800 mb-4">🏆 Top 10 khóa học bán chạy</h3>
          {top10.length > 0 ? (
            <ResponsiveContainer width="100%" height={320}>
              <BarChart layout="vertical" data={top10}
                margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                <defs>
                  <linearGradient id="topGrad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#6366f1" />
                    <stop offset="100%" stopColor="#ec4899" />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis type="number" tick={{ fontSize: 11, fill: "#94a3b8" }} />
                <YAxis type="category" dataKey="title" width={120}
                  tick={{ fontSize: 10, fill: "#64748b" }}
                  tickFormatter={v => v.substring(0, 18) + (v.length > 18 ? "..." : "")} />
                <Tooltip formatter={(v) => [v + " lượt", "Đã bán"]} />
                <Bar dataKey="sold" fill="url(#topGrad)" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-40 text-gray-400">Chưa có dữ liệu</div>
          )}
        </div>
        <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <h3 className="text-base font-bold text-gray-800 mb-4">💎 Top 5 đóng góp doanh thu</h3>
          {top5Pie.length > 0 ? (
            <ResponsiveContainer width="100%" height={320}>
              <PieChart>
                <Pie data={top5Pie} cx="50%" cy="50%" innerRadius={55} outerRadius={100}
                  dataKey="value" startAngle={90} endAngle={-270}>
                  {top5Pie.map((_, i) => <Cell key={i} fill={COLORS_PIE[i % COLORS_PIE.length]} />)}
                </Pie>
                <Tooltip formatter={(v) => formatVND(v)} />
                <Legend iconType="circle" iconSize={10} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-40 text-gray-400">Chưa có dữ liệu</div>
          )}
        </div>
      </div>
    </div>
  );
}
