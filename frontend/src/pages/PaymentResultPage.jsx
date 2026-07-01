import React, { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { useDispatch } from "react-redux";
import { fetchCart } from "../redux/slices/cartSlice";
import { CheckCircle2, XCircle, Loader2, ArrowRight, BookOpen, CreditCard, Calendar, ShoppingBag } from "lucide-react";
import { verifyVNPayResult, verifyMockPayment, getVietQRConfig, verifyPayOSResult } from "../services/paymentAPI";
import { Navbar, Footer } from "../components/common";
import toast from "react-hot-toast";

const PaymentResultPage = () => {
  const dispatch = useDispatch();
  const [searchParams] = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState(false);
  const [order, setOrder] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [vietqrPending, setVietqrPending] = useState(false);
  const [showPendingConfirm, setShowPendingConfirm] = useState(false);
  const [vietqrInfo, setVietqrInfo] = useState({
    orderId: "",
    amount: 0,
    bankId: "BIDV",
    bankName: "BIDV (Ngân hàng TMCP Đầu tư và Phát triển Việt Nam)",
    accountNo: "7351331514",
    accountName: "CONG TY CONG NGHE UTE TECH",
    template: "compact2"
  });

  const handleConfirmVietQR = () => {
    setVietqrPending(false);
    setShowPendingConfirm(true);
    toast.success("Yêu cầu thanh toán đã được ghi nhận!");
  };

  const handleCancelVietQR = async () => {
    setLoading(true);
    try {
      await verifyMockPayment(vietqrInfo.orderId, "vietqr", false);
      setSuccess(false);
      setErrorMsg("Giao dịch đã bị hủy bỏ bởi người dùng.");
      setVietqrPending(false);
    } catch (err) {
      console.error("VietQR cancellation failed:", err);
      setVietqrPending(false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const verifyTransaction = async () => {
      try {
        const queryParams = Object.fromEntries(searchParams.entries());

        // Case 0: VietQR checkout redirect
        if (queryParams.method === "vietqr") {
          setVietqrPending(true);
          // Set initial transaction reference and amount immediately
          setVietqrInfo(prev => ({
            ...prev,
            orderId: queryParams.orderId || "",
            amount: Number(queryParams.amount) || 0
          }));

          // Fetch bank account details from backend configuration API
          getVietQRConfig()
            .then(res => {
              if (res.success && res.data) {
                setVietqrInfo(prev => ({
                  ...prev,
                  bankId: res.data.bankId,
                  bankName: res.data.bankName,
                  accountNo: res.data.accountNo,
                  accountName: res.data.accountName,
                  template: res.data.template
                }));
              }
              setLoading(false);
            })
            .catch(err => {
              console.error("Failed to load VietQR config:", err);
              setLoading(false); // Proceed with default fallback bank details
            });
          return;
        }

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
        // Case 1.5: PayOS checkout redirect return
        else if (queryParams.orderCode) {
          const response = await verifyPayOSResult(queryParams);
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
          ) : vietqrPending ? (
            <div className="animate-in fade-in zoom-in-95 duration-300 font-sans">
              <h2 className="text-2xl font-bold text-slate-800 mb-2">Thanh toán qua VietQR</h2>
              <p className="text-slate-500 text-sm mb-6">Vui lòng quét mã QR dưới đây bằng ứng dụng ngân hàng của bạn để thực hiện chuyển khoản.</p>

              {/* QR Code Frame */}
              <div className="bg-slate-50 border border-slate-200 rounded-3xl p-6 mb-6 inline-block mx-auto shadow-inner">
                <img
                  src={`https://img.vietqr.io/image/${vietqrInfo.bankId}-${vietqrInfo.accountNo}-${vietqrInfo.template}.png?amount=${vietqrInfo.amount}&addInfo=${encodeURIComponent(`Thanh toan don hang ${vietqrInfo.orderId}`)}&accountName=${encodeURIComponent(vietqrInfo.accountName)}`}
                  alt="VietQR Code"
                  className="w-64 h-64 mx-auto object-contain bg-white p-2 rounded-2xl border border-slate-100"
                />
              </div>

              {/* Banking Details */}
              <div className="bg-slate-50 rounded-2xl p-6 text-left border border-slate-150 mb-6 space-y-3">
                <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-500 font-medium">Ngân hàng</span>
                  <span className="text-slate-800 font-bold">{vietqrInfo.bankName}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-500 font-medium">Số tài khoản</span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-800 font-bold font-mono">{vietqrInfo.accountNo}</span>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(vietqrInfo.accountNo);
                        toast.success("Đã sao chép số tài khoản!");
                      }}
                      className="text-xs text-blue-600 hover:text-blue-800 font-medium border-0 bg-transparent cursor-pointer"
                    >
                      Sao chép
                    </button>
                  </div>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-500 font-medium">Chủ tài khoản</span>
                  <span className="text-slate-850 font-semibold uppercase">{vietqrInfo.accountName}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-500 font-medium">Số tiền</span>
                  <span className="text-slate-800 font-bold text-lg text-emerald-600">
                    {vietqrInfo.amount.toLocaleString("vi-VN")}đ
                  </span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-slate-500 font-medium">Nội dung chuyển khoản</span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-800 font-bold font-mono text-xs bg-slate-200 px-2 py-0.5 rounded text-amber-900">
                      Thanh toan don hang {vietqrInfo.orderId}
                    </span>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(`Thanh toan don hang ${vietqrInfo.orderId}`);
                        toast.success("Đã sao chép nội dung!");
                      }}
                      className="text-xs text-blue-600 hover:text-blue-800 font-medium border-0 bg-transparent cursor-pointer"
                    >
                      Sao chép
                    </button>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <button
                  onClick={handleConfirmVietQR}
                  className="inline-flex items-center justify-center gap-2 bg-[#072B59] hover:bg-blue-900 text-white font-bold py-3.5 px-6 rounded-xl transition-all shadow-md hover:shadow-lg active:scale-95 text-base border-0 cursor-pointer"
                >
                  <span>Xác nhận đã chuyển khoản</span>
                </button>
                <button
                  onClick={handleCancelVietQR}
                  className="inline-flex items-center justify-center bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-600 font-semibold py-3.5 px-6 rounded-xl transition-all active:scale-95 text-base border border-slate-200 hover:border-rose-250 cursor-pointer"
                >
                  Hủy giao dịch
                </button>
              </div>
            </div>
          ) : showPendingConfirm ? (
            <div className="animate-in fade-in zoom-in-95 duration-300 font-sans">
              <div className="w-20 h-20 bg-amber-50 rounded-full flex items-center justify-center mx-auto mb-6">
                <Loader2 className="w-12 h-12 text-amber-500 animate-spin" />
              </div>

              <h2 className="text-2xl font-bold text-slate-800 mb-2">Đang chờ xác nhận...</h2>
              <p className="text-amber-600 font-semibold mb-6">Giao dịch của bạn đang được Ban quản trị đối soát.</p>

              <div className="bg-slate-50 rounded-2xl p-6 text-left border border-slate-100 mb-8 space-y-4">
                <p className="text-sm text-slate-600 leading-relaxed">
                  Hệ thống đã ghi nhận yêu cầu thanh toán của đơn hàng <strong className="font-mono text-indigo-700">#{vietqrInfo.orderId.slice(-8).toUpperCase()}</strong>. Khóa học sẽ tự động được mở khóa ngay sau khi Admin xác nhận giao dịch chuyển khoản thành công của bạn.
                </p>
                <div className="border-t border-slate-200 pt-3 flex items-center gap-3">
                  <CreditCard className="text-slate-400 shrink-0" size={32} />
                  <div>
                    <h4 className="font-bold text-xs text-slate-700 uppercase tracking-wider">Lưu ý</h4>
                    <p className="text-xs text-slate-500">
                      Thời gian đối soát thường diễn ra từ 2 - 15 phút. Nếu sau 15 phút chưa được kích hoạt, vui lòng liên hệ bộ phận hỗ trợ.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link
                  to="/my-courses"
                  className="inline-flex items-center justify-center gap-2 bg-[#072B59] hover:bg-blue-900 text-white font-bold py-3.5 px-8 rounded-xl transition-all shadow-md hover:shadow-lg active:scale-95 text-base border-0"
                >
                  <BookOpen size={20} />
                  <span>Khóa học của tôi</span>
                  <ArrowRight size={18} />
                </Link>
                <Link
                  to="/"
                  className="inline-flex items-center justify-center bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-3.5 px-6 rounded-xl transition-all active:scale-95 text-base border border-slate-200"
                >
                  Về trang chủ
                </Link>
              </div>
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
