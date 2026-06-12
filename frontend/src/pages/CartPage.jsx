import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchCart, removeFromCartThunk, checkoutThunk } from '../redux/slices/cartSlice';
import { fetchNotifications } from '../redux/slices/notificationSlice';
import { Link } from 'react-router-dom';
import { Trash2, ShoppingCart, ArrowLeft, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';

const CartPage = () => {
  const dispatch = useDispatch();
  const { items, loading } = useSelector((state) => state.cart);
  const [selectedItems, setSelectedItems] = useState([]);
  const [itemToDelete, setItemToDelete] = useState(null); // For confirm dialog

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
                        src={
                          item.Course?.thumbnail
                            ? (item.Course.thumbnail.startsWith("http") || item.Course.thumbnail.startsWith("/")
                              ? item.Course.thumbnail
                              : `/images/courses/${item.Course.thumbnail}`)
                            : "https://placehold.co/100x100"
                        }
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
                
                <div className="flex justify-between items-end mb-6 pt-4 border-t border-slate-100">
                  <span className="text-slate-600 font-medium">Tổng tiền</span>
                  <div className="text-right">
                    <span className="block text-2xl font-bold text-[#072B59]">
                      {calculateTotal().toLocaleString('vi-VN')}đ
                    </span>
                    <span className="text-xs text-slate-500">Đã bao gồm VAT nếu có</span>
                  </div>
                </div>
                
                <button
                  className="w-full bg-[#072B59] text-white py-4 rounded-xl font-bold hover:bg-blue-900 transition-all disabled:bg-slate-300 disabled:cursor-not-allowed shadow-md hover:shadow-lg active:scale-95"
                  disabled={selectedItems.length === 0}
                  onClick={() => {
                    dispatch(checkoutThunk(selectedItems))
                      .unwrap()
                      .then(() => {
                        toast.success('Đặt hàng thành công!');
                        setSelectedItems([]);
                        dispatch(fetchNotifications());
                      })
                      .catch((err) => toast.error(err || 'Có lỗi khi đặt hàng'));
                  }}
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
    </div>
  );
};

export default CartPage;
