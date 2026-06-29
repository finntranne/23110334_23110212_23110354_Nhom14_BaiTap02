import React, { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { useDispatch } from "react-redux";
import { fetchCart } from "../redux/slices/cartSlice";
import { CheckCircle2, XCircle, Loader2, ArrowRight, BookOpen, CreditCard, Calendar, ShoppingBag } from "lucide-react";
import { verifyVNPayResult, verifyMockPayment } from "../services/paymentAPI";
import { Navbar, Footer } from "../components/common";
import toast from "react-hot-toast";

const PaymentResultPage = () => {
  const dispatch = useDispatch();
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState(false);
  const [order, setOrder] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    const verifyTransaction = async () => {
      try {
        const queryParams = Object.fromEntries(searchParams.entries());
        
        // Case 1: VNPay checkout redirect
        if (queryParams.vnp_SecureHash) {
          const response = await verifyVNPayResult(queryParams);
          if (response.success) {
            setSuccess(true);
            setOrder(response.data);
            toast.success("Thanh toán thành công!");
            dispatch(fetchCart());
          } else {
            setSuccess(false);
            setErrorMsg(response.message || "Giao dịch thanh toán thất bại.");
          }
        } 
        // Case 2: MoMo/ZaloPay mock checkout simulation
        else if (queryParams.orderId || queryParams.apptransid) {
          const txnRef = queryParams.orderId || queryParams.apptransid;
          const method = queryParams.orderId ? "momo" : "zalopay";
          const isSuccess = queryParams.resultCode === "0" || queryParams.status === "success" || queryParams.status === "1";
          
          const response = await verifyMockPayment(txnRef, method, isSuccess);
          if (response.success) {
            setSuccess(true);
            setOrder(response.data);
            toast.success("Thanh toán thành công (Mock)!");
            dispatch(fetchCart());
          } else {
            setSuccess(false);
            setErrorMsg(response.message || "Giao dịch thanh toán thất bại.");
          }
        } 
        // Case 3: No parameters found (Accessing directly)
        else {
          setLoading(false);
          setErrorMsg("Không tìm thấy thông tin giao dịch.");
        }
      } catch (err) {
        console.error("Payment verification failed:", err);
        setErrorMsg(err.response?.data?.message || "Có lỗi xảy ra khi xác minh giao dịch với hệ thống.");
      } finally {
        setLoading(false);
      }
    };

    verifyTransaction();
  }, [searchParams, dispatch]);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar />

      <main className="flex-1 flex items-center justify-center py-16 px-4">
        <div className="w-full max-w-xl bg-white rounded-3xl shadow-xl border border-slate-100 p-8 md:p-10 text-center transition-all duration-300">
          {loading ? (
            <div className="py-12 flex flex-col items-center">
              <Loader2 className="w-16 h-16 text-[#072B59] animate-spin mb-4" />
              <h2 className="text-2xl font-bold text-slate-800 mb-2">Đang xác thực giao dịch...</h2>
              <p className="text-slate-500">Vui lòng không tắt hoặc tải lại trang web lúc này.</p>
            </div>
          ) : success ? (
            <div className="animate-in fade-in zoom-in-95 duration-300">
              <div className="w-20 h-20 bg-emerald-50 rounded-full flex items-center justify-center mx-auto mb-6">
                <CheckCircle2 className="w-12 h-12 text-emerald-600" />
              </div>
              
              <h2 className="text-3xl font-bold text-slate-800 mb-2">Thanh toán thành công!</h2>
              <p className="text-emerald-600 font-medium mb-6">Đơn hàng của bạn đã hoàn tất xử lý.</p>

              {/* Receipt Details */}
              {order && (
                <div className="bg-slate-50 rounded-2xl p-6 text-left border border-slate-100 mb-8 space-y-4">
                  <div className="flex justify-between items-center text-sm border-b border-slate-200 pb-3">
                    <span className="text-slate-500 font-medium">Mã giao dịch (TxnRef)</span>
                    <span className="text-slate-800 font-bold font-mono">{order.txnRef}</span>
                  </div>

                  <div className="flex justify-between items-center text-sm border-b border-slate-200 pb-3">
                    <span className="text-slate-500 font-medium">Phương thức</span>
                    <span className="text-slate-850 font-semibold uppercase">{order.paymentMethod}</span>
                  </div>

                  <div className="flex justify-between items-center text-sm border-b border-slate-200 pb-3">
                    <span className="text-slate-500 font-medium">Thời gian</span>
                    <span className="text-slate-800">
                      {new Date(order.updatedAt || order.createdAt).toLocaleString("vi-VN")}
                    </span>
                  </div>

                  <div className="flex justify-between items-end pt-1">
                    <span className="text-slate-550 font-semibold">Tổng số tiền</span>
                    <span className="text-2xl font-black text-[#072B59]">
                      {Number(order.amount).toLocaleString("vi-VN")}đ
                    </span>
                  </div>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link
                  to="/my-courses"
                  className="inline-flex items-center justify-center gap-2 bg-[#072B59] hover:bg-blue-900 text-white font-bold py-3.5 px-8 rounded-xl transition-all shadow-md hover:shadow-lg active:scale-95 text-base"
                >
                  <BookOpen size={20} />
                  <span>Vào học ngay</span>
                  <ArrowRight size={18} />
                </Link>
                <Link
                  to="/"
                  className="inline-flex items-center justify-center bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-3.5 px-6 rounded-xl transition-all active:scale-95 text-base"
                >
                  Về trang chủ
                </Link>
              </div>
            </div>
          ) : (
            <div className="animate-in fade-in zoom-in-95 duration-300">
              <div className="w-20 h-20 bg-rose-50 rounded-full flex items-center justify-center mx-auto mb-6">
                <XCircle className="w-12 h-12 text-rose-600" />
              </div>
              
              <h2 className="text-3xl font-bold text-slate-800 mb-2">Thanh toán thất bại</h2>
              <p className="text-rose-600 font-medium mb-6">
                {errorMsg || "Giao dịch không thành công hoặc bị hủy bỏ."}
              </p>

              <div className="bg-slate-50 rounded-2xl p-6 text-left border border-slate-100 mb-8 flex items-center gap-4">
                <CreditCard className="text-slate-400 shrink-0" size={32} />
                <div>
                  <h4 className="font-semibold text-slate-700">Cần hỗ trợ?</h4>
                  <p className="text-sm text-slate-500">
                    Số tiền giao dịch chưa bị trừ khỏi tài khoản của bạn. Nếu có bất kỳ thắc mắc nào, hãy liên hệ hỗ trợ.
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link
                  to="/cart"
                  className="inline-flex items-center justify-center gap-2 bg-[#072B59] hover:bg-blue-900 text-white font-bold py-3.5 px-8 rounded-xl transition-all shadow-md active:scale-95 text-base"
                >
                  <ShoppingBag size={20} />
                  <span>Quay lại giỏ hàng</span>
                </Link>
                <Link
                  to="/"
                  className="inline-flex items-center justify-center bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-3.5 px-6 rounded-xl transition-all active:scale-95 text-base"
                >
                  Về trang chủ
                </Link>
              </div>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default PaymentResultPage;
