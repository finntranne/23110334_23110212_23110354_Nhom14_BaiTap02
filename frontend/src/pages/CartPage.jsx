import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchCart, removeFromCartThunk } from '../redux/slices/cartSlice';
import { fetchNotifications } from '../redux/slices/notificationSlice';
import { Link } from 'react-router-dom';
import { Trash2, ShoppingCart, ArrowLeft, AlertCircle, CreditCard, Wallet, ShieldCheck, X, Loader2, Tag, Ticket, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { createPaymentUrl } from '../services/paymentAPI';
import { applyCouponAPI } from '../services/couponAPI';
import { getImageUrl } from '../util/imageUrl';

const CartPage = () => {
  const dispatch = useDispatch();
  const { items, loading } = useSelector((state) => state.cart);
  const [selectedItems, setSelectedItems] = useState([]);
  const [itemToDelete, setItemToDelete] = useState(null); // For confirm dialog
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("vnpay");
  const [paymentLoading, setPaymentLoading] = useState(false);

  // Coupon States
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponError, setCouponError] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);

  const handleApplyCoupon = async (codeToApply = couponCode) => {
    const cleanCode = codeToApply?.trim();
    if (!cleanCode) {
      toast.error("Vui lòng nhập mã giảm giá");
      return;
    }
    if (selectedItems.length === 0) {
      toast.error("Vui lòng chọn ít nhất một khóa học để áp dụng mã giảm giá");
      return;
    }

    setCouponLoading(true);
    setCouponError("");
    try {
      const res = await applyCouponAPI(cleanCode, selectedItems);
      if (res.success) {
        setAppliedCoupon(res.data);
        toast.success("Áp dụng mã giảm giá thành công!");
      } else {
        setAppliedCoupon(null);
        setCouponError(res.message || "Mã giảm giá không hợp lệ");
      }
    } catch (err) {
      setAppliedCoupon(null);
      setCouponError(err.response?.data?.message || "Mã giảm giá không hợp lệ hoặc không đủ điều kiện");
    } finally {
      setCouponLoading(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponCode("");
    setCouponError("");
  };

  // Re-verify or reset coupon when selectedItems change
  useEffect(() => {
    if (appliedCoupon) {
      if (selectedItems.length > 0) {
        // Silently re-verify the coupon with the new selection to update discounts
        const reVerify = async () => {
          try {
            const res = await applyCouponAPI(appliedCoupon.code, selectedItems);
            if (res.success) {
              setAppliedCoupon(res.data);
            } else {
              setAppliedCoupon(null);
              setCouponError(res.message || "Mã không còn hiệu lực với các sản phẩm được chọn");
            }
          } catch (err) {
            setAppliedCoupon(null);
            setCouponError("Mã không đủ điều kiện cho các sản phẩm được chọn");
          }
        };
        reVerify();
      } else {
        setAppliedCoupon(null);
        setCouponError("");
      }
    }
  }, [selectedItems]);

  const { user } = useSelector((state) => state.auth);

  const handleProceedToPayment = async () => {
    if (user?.isBanned) {
      toast.error("Tài khoản của bạn đã bị khóa vui lòng liên hệ quản trị viên để hỗ trợ");
      return;
    }
    setPaymentLoading(true);
    try {
      const response = await createPaymentUrl(selectedItems, paymentMethod, appliedCoupon?.code);
      if (response.success && response.data?.paymentUrl) {
        toast.success("Đang chuyển hướng tới cổng thanh toán...");
        window.location.href = response.data.paymentUrl;
      } else {
        toast.error(response.message || "Không thể tạo liên kết thanh toán.");
      }
    } catch (err) {
      console.error("Payment error:", err);
      toast.error(err.response?.data?.message || "Có lỗi xảy ra khi tạo liên kết thanh toán.");
    } finally {
      setPaymentLoading(false);
      setShowPaymentModal(false);
    }
  };

  useEffect(() => {
    dispatch(fetchCart());
  }, [dispatch]);

  useEffect(() => {
    if (items) {
      setSelectedItems(items.map((item) => item.courseId));
    }
  }, [items]);

  const confirmRemove = (courseId) => {
    setItemToDelete(courseId);
  };

  const handleRemove = () => {
    if (!itemToDelete) return;
    dispatch(removeFromCartThunk(itemToDelete))
      .unwrap()
      .then(() => {
        toast.success('Xóa khỏi giỏ hàng thành công');
        setItemToDelete(null);
      })
      .catch((err) => {
        toast.error(err || 'Có lỗi xảy ra khi xóa khỏi giỏ hàng');
        setItemToDelete(null);
      });
  };

  const handleToggleSelect = (courseId) => {
    setSelectedItems((prev) =>
      prev.includes(courseId)
        ? prev.filter((id) => id !== courseId)
        : [...prev, courseId]
    );
  };

  const calculateTotal = () => {
    if (!items || items.length === 0) return 0;
    const selectedCourses = items.filter((item) => selectedItems.includes(item.courseId));
    return selectedCourses.reduce((total, item) => {
      const price = parseFloat(item.Course?.price || 0);
      return total + price;
    }, 0);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-10 h-10 border-4 border-[#072B59] border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-10">
      {/* Header section with primary color */}
      <div className="bg-[#072B59] text-white py-8">
        <div className="container mx-auto px-4 max-w-5xl">
          <Link to="/" className="inline-flex items-center gap-2 text-slate-300 hover:text-white transition-colors mb-4">
            <ArrowLeft size={18} />
            <span>Quay về trang chủ</span>
          </Link>
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <ShoppingCart size={32} /> Giỏ hàng của bạn
          </h1>
        </div>
      </div>

      <div className="container mx-auto px-4 max-w-5xl mt-8">
        {(!items || items.length === 0) ? (
          <div className="text-center py-16 bg-white rounded-2xl shadow-sm border border-slate-100">
            <ShoppingCart size={64} className="mx-auto text-slate-300 mb-4" />
            <h2 className="text-xl font-semibold text-slate-700 mb-2">Giỏ hàng đang trống</h2>
            <p className="text-slate-500 mb-6">Bạn chưa thêm khóa học nào vào giỏ hàng.</p>
            <Link to="/courses" className="inline-block bg-[#072B59] text-white font-semibold py-3 px-8 rounded-xl hover:bg-blue-900 transition-colors">
              Khám phá khóa học
            </Link>
          </div>
        ) : (
          <div className="flex flex-col lg:flex-row gap-8">
            {/* Danh sách sản phẩm */}
            <div className="lg:w-2/3">
              <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                <div className="bg-slate-50 px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                  <span className="font-semibold text-slate-700">Tất cả ({items.length} khóa học)</span>
                </div>
                <ul className="divide-y divide-slate-100">
                  {items.map((item) => (
                    <li key={item.id} className="p-6 flex items-start gap-4 hover:bg-slate-50 transition-colors">
                      <div className="pt-2">
                        <input
                          type="checkbox"
                          className="w-5 h-5 text-[#072B59] rounded border-slate-300 focus:ring-[#072B59]"
                          checked={selectedItems.includes(item.courseId)}
                          onChange={() => handleToggleSelect(item.courseId)}
                        />
                      </div>
                      <img
                        src={getImageUrl(item.Course?.thumbnail)}
                        alt={item.Course?.title}
                        className="w-28 h-20 object-cover rounded-lg shadow-sm"
                      />
                      <div className="flex-1 min-w-0">
                        <h3 className="text-lg font-bold text-slate-800 line-clamp-2">
                          {item.Course?.title}
                        </h3>
                        <p className="text-slate-500 text-sm mt-1 mb-2 line-clamp-1">
                          {item.Course?.description}
                        </p>
                        <div className="font-bold text-[#072B59] text-lg">
                          {Number(item.Course?.price || 0).toLocaleString('vi-VN')}đ
                        </div>
                      </div>
                      <button
                        onClick={() => confirmRemove(item.courseId)}
                        className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                        title="Xóa khóa học"
                      >
                        <Trash2 size={22} />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Tóm tắt đơn hàng */}
            <div className="lg:w-1/3">
              <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 sticky top-24">
                <h2 className="text-xl font-bold mb-6 text-slate-800 border-b pb-4">Tóm tắt đơn hàng</h2>

                <div className="flex justify-between mb-4 text-slate-600">
                  <span>Khóa học đã chọn</span>
                  <span className="font-semibold text-slate-800">{selectedItems.length}</span>
                </div>

                {/* Coupon Code Input */}
                <div className="mt-4 mb-6 pt-4 border-t border-slate-100">
                  <span className="text-slate-600 font-semibold text-sm flex items-center gap-1.5 mb-2.5">
                    <Ticket size={16} className="text-[#072B59]" /> Khuyến mãi / Mã giảm giá
                  </span>

                  {!appliedCoupon ? (
                    <div className="space-y-2">
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <input
                            type="text"
                            placeholder="MÃ GIẢM GIÁ"
                            value={couponCode}
                            onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                            disabled={selectedItems.length === 0 || couponLoading}
                            className="w-full pl-3 pr-2 py-2.5 text-sm uppercase font-semibold tracking-wider rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-[#072B59] focus:border-transparent transition-all disabled:bg-slate-50 disabled:cursor-not-allowed"
                          />
                        </div>
                        <button
                          onClick={() => handleApplyCoupon()}
                          disabled={selectedItems.length === 0 || couponLoading || !couponCode}
                          className="px-4 py-2.5 bg-[#072B59] hover:bg-blue-900 text-white font-bold text-sm rounded-xl transition-all shadow-sm hover:shadow active:scale-95 disabled:bg-slate-300 disabled:cursor-not-allowed flex items-center justify-center shrink-0 min-w-[80px]"
                        >
                          {couponLoading ? (
                            <Loader2 className="animate-spin text-white" size={16} />
                          ) : (
                            "Áp dụng"
                          )}
                        </button>
                      </div>
                      {couponError && (
                        <p className="text-xs text-red-500 font-medium mt-1.5 flex items-center gap-1">
                          <AlertCircle size={12} /> {couponError}
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3.5 flex items-center justify-between gap-3 animate-in fade-in slide-in-from-top-2 duration-200">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center shrink-0">
                          <Tag className="text-emerald-700" size={16} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-emerald-800 tracking-wide uppercase truncate">
                            {appliedCoupon.code}
                          </p>
                          <p className="text-[10px] text-emerald-600 font-medium">
                            {appliedCoupon.type === 'percent'
                              ? `Giảm ${appliedCoupon.value}%`
                              : `Giảm ${appliedCoupon.value.toLocaleString('vi-VN')}đ`}
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={handleRemoveCoupon}
                        className="p-1.5 text-emerald-700 hover:text-red-500 hover:bg-emerald-100 rounded-full transition-all shrink-0"
                        title="Hủy áp dụng"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  )}
                </div>

                <div className="space-y-3 pt-4 border-t border-slate-100 mb-6">
                  {appliedCoupon && (
                    <>
                      <div className="flex justify-between text-sm text-slate-500">
                        <span>Tạm tính</span>
                        <span className="font-medium">{calculateTotal().toLocaleString('vi-VN')}đ</span>
                      </div>
                      <div className="flex justify-between text-sm text-emerald-600 font-medium items-center">
                        <span className="flex items-center gap-1">
                          Khấu trừ <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-1.5 py-0.5 rounded uppercase tracking-wider">{appliedCoupon.code}</span>
                        </span>
                        <span>-{appliedCoupon.discountAmount.toLocaleString('vi-VN')}đ</span>
                      </div>
                    </>
                  )}

                  <div className="flex justify-between items-end pt-2">
                    <span className="text-slate-700 font-bold">Tổng thanh toán</span>
                    <div className="text-right">
                      <span className="block text-2xl font-black text-[#072B59] leading-none">
                        {(appliedCoupon ? appliedCoupon.finalAmount : calculateTotal()).toLocaleString('vi-VN')}đ
                      </span>
                      <span className="text-[10px] text-slate-400 mt-1 block">Đã bao gồm VAT nếu có</span>
                    </div>
                  </div>
                </div>

                <button
                  className="w-full bg-[#072B59] text-white py-4 rounded-xl font-bold hover:bg-blue-900 transition-all disabled:bg-slate-300 disabled:cursor-not-allowed shadow-md hover:shadow-lg active:scale-95"
                  disabled={selectedItems.length === 0}
                  onClick={() => setShowPaymentModal(true)}
                >
                  Thanh toán
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Confirm Delete Modal */}
      {itemToDelete && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-sm shadow-xl animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center shrink-0">
                <AlertCircle className="text-red-600" size={24} />
              </div>
              <h3 className="text-lg font-bold text-slate-800">Xóa khóa học?</h3>
            </div>
            <p className="text-slate-600 mb-6 pl-14">
              Bạn có chắc chắn muốn xóa khóa học này khỏi giỏ hàng không?
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setItemToDelete(null)}
                className="px-4 py-2 font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
              >
                Hủy bỏ
              </button>
              <button
                onClick={handleRemove}
                className="px-4 py-2 font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors shadow-sm"
              >
                Xóa ngay
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Payment Selection Modal */}
      {showPaymentModal && (
        <div className="fixed inset-0 bg-black/55 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl p-6 md:p-8 w-full max-w-md shadow-2xl relative animate-in fade-in zoom-in-95 duration-200">
            <button
              onClick={() => setShowPaymentModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-650 p-1.5 hover:bg-slate-100 rounded-full transition-all"
            >
              <X size={20} />
            </button>

            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center shrink-0">
                <CreditCard className="text-[#072B59]" size={22} />
              </div>
              <h3 className="text-xl font-bold text-slate-800">Phương thức thanh toán</h3>
            </div>

            <div className="space-y-3 mb-8">
              {/* VNPay Option */}
              <label
                className={`flex items-start gap-4 p-4 rounded-2xl border-2 cursor-pointer transition-all hover:bg-slate-50 ${paymentMethod === "vnpay" ? "border-[#072B59] bg-blue-50/20" : "border-slate-200"
                  }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value="vnpay"
                  checked={paymentMethod === "vnpay"}
                  onChange={() => setPaymentMethod("vnpay")}
                  className="w-5 h-5 text-[#072B59] focus:ring-[#072B59] border-slate-300 mt-0.5 shrink-0"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-800">Thanh toán qua VNPay</span>

                  </div>
                  <p className="text-xs text-slate-500 mt-1">Hỗ trợ ATM nội địa, Thẻ quốc tế Visa/Mastercard và mã QR</p>
                </div>
              </label>

              {/* MoMo Option */}
              {/* <label
                className={`flex items-start gap-4 p-4 rounded-2xl border-2 cursor-pointer transition-all hover:bg-slate-50 ${paymentMethod === "momo" ? "border-[#072B59] bg-blue-50/20" : "border-slate-200"
                  }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value="momo"
                  checked={paymentMethod === "momo"}
                  onChange={() => setPaymentMethod("momo")}
                  className="w-5 h-5 text-[#072B59] focus:ring-[#072B59] border-slate-300 mt-0.5 shrink-0"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-800">Ví điện tử MoMo</span>
                    <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded-md uppercase tracking-wider shrink-0">Demo / Thử nghiệm</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">Chuyển hướng qua trang mô phỏng ví điện tử MoMo</p>
                </div>
              </label> */}

              {/* ZaloPay Option */}
              {/* <label
                className={`flex items-start gap-4 p-4 rounded-2xl border-2 cursor-pointer transition-all hover:bg-slate-50 ${paymentMethod === "zalopay" ? "border-[#072B59] bg-blue-50/20" : "border-slate-200"
                  }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value="zalopay"
                  checked={paymentMethod === "zalopay"}
                  onChange={() => setPaymentMethod("zalopay")}
                  className="w-5 h-5 text-[#072B59] focus:ring-[#072B59] border-slate-300 mt-0.5 shrink-0"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-800">Ví điện tử ZaloPay</span>
                    <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded-md uppercase tracking-wider shrink-0">Demo / Thử nghiệm</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">Chuyển hướng qua trang mô phỏng ví điện tử ZaloPay</p>
                </div>
              </label> */}

              {/* VietQR Option */}
              <label
                className={`flex items-start gap-4 p-4 rounded-2xl border-2 cursor-pointer transition-all hover:bg-slate-50 ${paymentMethod === "vietqr" ? "border-[#072B59] bg-blue-50/20" : "border-slate-200"
                  }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value="vietqr"
                  checked={paymentMethod === "vietqr"}
                  onChange={() => setPaymentMethod("vietqr")}
                  className="w-5 h-5 text-[#072B59] focus:ring-[#072B59] border-slate-300 mt-0.5 shrink-0"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-800">Chuyển khoản VietQR</span>

                  </div>
                  <p className="text-xs text-slate-500 mt-1">Thanh toán bằng mã QR ngân hàng hoặc chuyển khoản nhanh 24/7</p>
                </div>
              </label>

              {/* Fast Test / Auto Success Option */}
              <label
                className={`flex items-start gap-4 p-4 rounded-2xl border-2 cursor-pointer transition-all hover:bg-slate-50 ${paymentMethod === "test" ? "border-emerald-550 bg-emerald-50/20" : "border-slate-200"
                  }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  value="test"
                  checked={paymentMethod === "test"}
                  onChange={() => setPaymentMethod("test")}
                  className="w-5 h-5 text-[#072B59] focus:ring-[#072B59] border-slate-300 mt-0.5 shrink-0"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-800">Thanh toán dùng thử</span>

                  </div>
                  <p className="text-xs text-slate-500 mt-1">Mặc định thành công để kiểm tra tính năng nhanh chóng</p>
                </div>
              </label>
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-6">
              <div className="text-left">
                <span className="text-xs text-slate-500 block">Tổng tiền thanh toán</span>
                {appliedCoupon && (
                  <span className="text-xs line-through text-slate-400 block -mb-0.5">
                    {calculateTotal().toLocaleString("vi-VN")}đ
                  </span>
                )}
                <span className="text-xl font-extrabold text-[#072B59]">
                  {(appliedCoupon ? appliedCoupon.finalAmount : calculateTotal()).toLocaleString("vi-VN")}đ
                </span>
              </div>
              <div className="flex gap-3 shrink-0">
                <button
                  onClick={() => setShowPaymentModal(false)}
                  className="px-4 py-2.5 text-sm font-semibold text-slate-650 hover:bg-slate-100 rounded-xl transition-all"
                  disabled={paymentLoading}
                >
                  Hủy
                </button>
                <button
                  onClick={handleProceedToPayment}
                  className="bg-[#072B59] hover:bg-blue-900 text-white font-bold py-2.5 px-5 text-sm rounded-xl transition-all shadow-md active:scale-95 flex items-center gap-2"
                  disabled={paymentLoading}
                >
                  {paymentLoading ? (
                    <>
                      <Loader2 className="animate-spin text-white" size={16} />
                      <span>Đang kết nối...</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck size={16} />
                      <span>Thanh toán ngay</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CartPage;
