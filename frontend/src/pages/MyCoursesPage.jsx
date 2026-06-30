import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, PlayCircle, Clock3, Award, ArrowLeft, X, AlertCircle, CheckCircle } from 'lucide-react';
import { useSelector, useDispatch } from 'react-redux';
import { fetchProfile } from '../redux/slices/profileSlice';
import { getMyCourses } from '../services/enrollmentAPI';
import { getUserOrders, cancelOrderImmediately, requestCancelOrder } from '../services/paymentAPI';
import { getImageUrl } from '../util/imageUrl';
import { Navbar, Footer } from '../components/common';

const formatAccumulatedTime = (seconds) => {
  if (!seconds) return "0h";
  const hours = seconds / 3600;
  if (hours < 1) {
    const mins = Math.round(seconds / 60);
    return `${mins}m`;
  }
  return `${Math.round(hours)}h`;
};

const MyCoursesPage = () => {
  const { user } = useSelector(state => state.auth);
  const { user: profileUser } = useSelector(state => state.profile);
  const dispatch = useDispatch();
  const [courses, setCourses] = useState([]);
  const [orders, setOrders] = useState({});
  const [loading, setLoading] = useState(true);
  const [cancelModal, setCancelModal] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [notification, setNotification] = useState(null);

  // Fetch profile on mount
  useEffect(() => {
    dispatch(fetchProfile());
  }, [dispatch]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const coursesRes = await getMyCourses();
        const ordersRes = await getUserOrders();

        if (coursesRes.data.success) {
          const validEnrollments = coursesRes.data.data.filter(e => e.course);
          const formattedCourses = validEnrollments.map(enrollment => {
            const thumbnail = getImageUrl(enrollment.course.thumbnail);
            return {
              id: enrollment.courseId || enrollment.course?.id || enrollment.course?._id,
              title: enrollment.course?.title || '',
              thumbnail,
              progress: enrollment.progress,
              totalLessons: enrollment.totalLessons || 0,
              completedLessons: enrollment.completedLessons,
              lastAccessed: "Gần đây",
              type: enrollment.course?.type || "video"
            };
          });
          setCourses(formattedCourses);
        }

        // Create a map of courseId -> order for quick lookup
        if (ordersRes.success && ordersRes.data) {
          const orderMap = {};
          ordersRes.data.forEach(order => {
            console.log('Order Debug:', {
              courseIds: order.courseIds,
              status: order.status,
              paymentMethod: order.paymentMethod,
              minutesPassed: order.minutesPassed,
              canCancelImmediately: order.canCancelImmediately
            });
            order.courseIds?.forEach(courseId => {
              orderMap[courseId] = order;
            });
          });
          setOrders(orderMap);
        }
      } catch (error) {
        console.error("Lỗi khi tải dữ liệu:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleCancelOrder = async (courseId, orderData) => {
    setCancelModal({ courseId, orderData });
    setCancelReason('');
  };

  const handleConfirmCancel = async () => {
    if (!cancelModal) return;

    const order = cancelModal.orderData;

    // Check if can cancel immediately
    if (order.canCancelImmediately) {
      setIsSubmitting(true);
      try {
        const res = await cancelOrderImmediately(order._id);
        if (res.success) {
          setNotification({
            type: 'success',
            title: 'Hủy đơn hàng thành công',
            message: 'Tiền sẽ được hoàn trả vào tài khoản VNPay của bạn trong 3-5 ngày làm việc.'
          });
          setCancelModal(null);
          // Reload page after 2 seconds
          setTimeout(() => window.location.reload(), 2000);
        } else {
          setNotification({
            type: 'error',
            title: 'Lỗi',
            message: res.message
          });
        }
      } catch (error) {
        setNotification({
          type: 'error',
          title: 'Lỗi',
          message: error.response?.data?.message || error.message
        });
      } finally {
        setIsSubmitting(false);
      }
    } else {
      // Send request to admin
      if (!cancelReason.trim()) {
        setNotification({
          type: 'error',
          title: 'Vui lòng nhập lý do',
          message: 'Bạn cần nhập lý do hủy đơn hàng'
        });
        return;
      }

      setIsSubmitting(true);
      try {
        const res = await requestCancelOrder(order._id, cancelReason);
        if (res.success) {
          setNotification({
            type: 'success',
            title: 'Yêu cầu hủy đã được gửi',
            message: 'Chúng tôi sẽ liên hệ bạn sớm!'
          });
          setCancelModal(null);
          setCancelReason('');
          // Reload page after 2 seconds
          setTimeout(() => window.location.reload(), 2000);
        } else {
          setNotification({
            type: 'error',
            title: 'Lỗi',
            message: res.message
          });
        }
      } catch (error) {
        setNotification({
          type: 'error',
          title: 'Lỗi',
          message: error.response?.data?.message || error.message
        });
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  const formatMinutes = (minutes) => {
    if (minutes < 1) return 'Vừa mới';
    if (minutes < 60) return `${Math.floor(minutes)} phút trước`;
    const hours = Math.floor(minutes / 60);
    return `${hours}h trước`;
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] font-[Be_Vietnam_Pro,sans-serif] pt-[76px] flex flex-col justify-between">
      <div className="flex-grow pb-12">
        <Navbar />
        {/* NOTIFICATION */}
        {notification && (
          <div className={`fixed top-4 right-4 z-[999] max-w-md rounded-xl shadow-lg p-4 border ${notification.type === 'success'
              ? 'bg-green-50 border-green-200'
              : 'bg-red-50 border-red-200'
            }`}>
            <div className="flex items-start gap-3">
              {notification.type === 'success' ? (
                <CheckCircle className="text-green-600 flex-shrink-0 mt-0.5" size={20} />
              ) : (
                <AlertCircle className="text-red-600 flex-shrink-0 mt-0.5" size={20} />
              )}
              <div className="flex-1">
                <p className={`font-semibold ${notification.type === 'success' ? 'text-green-800' : 'text-red-800'}`}>
                  {notification.title}
                </p>
                <p className={`text-sm mt-1 ${notification.type === 'success' ? 'text-green-700' : 'text-red-700'}`}>
                  {notification.message}
                </p>
              </div>
              <button
                onClick={() => setNotification(null)}
                className={`flex-shrink-0 ${notification.type === 'success' ? 'text-green-400 hover:text-green-600' : 'text-red-400 hover:text-red-600'}`}
              >
                <X size={18} />
              </button>
            </div>
          </div>
        )}
        <div className="container mx-auto px-6 max-w-6xl mt-8">
          {/* HEADER */}
          <div className="flex items-center gap-5 mb-8">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#ff4f5a] to-[#ff7e86] flex items-center justify-center text-white text-2xl font-bold border-2 border-white shadow-md overflow-hidden shrink-0">
              {(user?.image || profileUser?.image) ? (
                <img src={getImageUrl(user?.image || profileUser?.image)} alt="avatar" className="w-full h-full object-cover" />
              ) : (
                (profileUser?.full_name || user?.fullName || user?.email || "U").substring(0, 1).toUpperCase()
              )}
            </div>
            <div>
              <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Khóa học của tôi</h1>
              <p className="text-slate-500 text-sm mt-1">Tiếp tục hành trình học tập của bạn, {profileUser?.full_name || user?.fullName || 'bạn'}!</p>
            </div>
          </div>

          {/* STATS BOARD */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
            <div className="bg-white rounded-[16px] p-6 shadow-sm border border-[#E8ECF0] flex items-center gap-4">
              <div className="w-12 h-12 rounded-[12px] bg-[#ff4f5a]/5 text-[#ff4f5a] flex items-center justify-center">
                <BookOpen size={24} />
              </div>
              <div>
                <p className="text-sm text-[#718096] font-medium mb-1">Khóa học đang học</p>
                <h3 className="text-2xl font-bold text-[#0f172a]">{courses.filter(c => c.progress < 100).length}</h3>
              </div>
            </div>

            <div className="bg-white rounded-[16px] p-6 shadow-sm border border-[#E8ECF0] flex items-center gap-4">
              <div className="w-12 h-12 rounded-[12px] bg-[#EAF3DE] text-[#3B6D11] flex items-center justify-center">
                <Award size={24} />
              </div>
              <div>
                <p className="text-sm text-[#718096] font-medium mb-1">Khóa học hoàn thành</p>
                <h3 className="text-2xl font-bold text-[#0f172a]">{courses.filter(c => c.progress === 100).length}</h3>
              </div>
            </div>

            <div className="bg-white rounded-[16px] p-6 shadow-sm border border-[#E8ECF0] flex items-center gap-4">
              <div className="w-12 h-12 rounded-[12px] bg-[#EEEDFE] text-[#534AB7] flex items-center justify-center">
                <Clock3 size={24} />
              </div>
              <div>
                <p className="text-sm text-[#718096] font-medium mb-1">Giờ học tích lũy</p>
                <h3 className="text-2xl font-bold text-[#0f172a]">{formatAccumulatedTime(profileUser?.studyTime)}</h3>
              </div>
            </div>
          </div>

          {/* COURSE LIST */}
          <div className="space-y-6">
            <h2 className="text-xl font-bold text-[#0f172a] border-b border-[#E8ECF0] pb-3">Đang học gần đây</h2>

            {loading ? (
              <div className="text-center py-10">Đang tải...</div>
            ) : courses.length === 0 ? (
              <div className="text-center py-10 text-gray-500">Bạn chưa mua khóa học nào.</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {courses.map(course => {
                  const order = orders[course.id];
                  const canCancelImmediately = order?.canCancelImmediately;
                  const canRequestCancel = order?.canRequestCancel;
                  const minutesPassed = order?.minutesPassed;

                  return (
                    <div key={course.id} className="bg-white rounded-[16px] overflow-hidden border border-[#E8ECF0] shadow-sm transition-all duration-300 hover:shadow-md hover:-translate-y-1 flex flex-col">
                      <div className="h-40 relative">
                        <img
                          src={course.thumbnail}
                          alt={course.title}
                          className="w-full h-full object-cover"
                          onError={(e) => { e.target.src = "https://picsum.photos/400/200"; }}
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[rgba(0,0,0,0.7)] to-transparent"></div>
                        {course.progress === 100 && (
                          <div className="absolute top-3 right-3 bg-[#3B6D11] text-white text-xs font-bold px-2 py-1 rounded">HOÀN THÀNH</div>
                        )}
                        <div className="absolute bottom-3 left-4 right-4">
                          <h3 className="text-white font-bold text-lg leading-tight drop-shadow-md">{course.title}</h3>
                        </div>
                      </div>

                      <div className="p-5 flex flex-col flex-grow">
                        <div className="flex justify-between items-center mb-3">
                          <span className="text-xs text-[#718096] font-medium flex items-center gap-1">
                            <Clock3 size={12} /> {course.lastAccessed}
                          </span>
                          <span className="text-xs font-medium bg-[#F4F6FA] text-[#4A5568] px-2 py-1 rounded">
                            {course.type === 'video' ? 'VIDEO' : 'ZOOM'}
                          </span>
                        </div>

                        {/* Order time info */}
                        {order && minutesPassed !== undefined && (
                          <div className="text-xs text-[#718096] mb-3 pb-3 border-b border-[#E8ECF0]">
                            <p>Mua cách đây: <span className="font-medium">{formatMinutes(minutesPassed)}</span></p>
                            {canCancelImmediately && (
                              <p className="text-[#3B6D11] font-medium mt-1">✓ Có thể hoàn tiền tự động</p>
                            )}
                            {!canCancelImmediately && minutesPassed <= 30 && (
                              <p className="text-[#ff4f5a] font-medium mt-1">⏰ Còn {30 - Math.floor(minutesPassed)} phút</p>
                            )}
                          </div>
                        )}

                        {/* Progress Bar */}
                        <div className="mb-4 mt-auto">
                          <div className="flex justify-between text-sm mb-1 font-medium">
                            <span className="text-[#0f172a]">Tiến độ</span>
                            <span className={course.progress === 100 ? "text-[#3B6D11]" : "text-[#ff4f5a]"}>{course.progress}%</span>
                          </div>
                          <div className="h-2 w-full bg-[#E2E8F0] rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${course.progress === 100 ? 'bg-[#5DCAA5]' : 'bg-[#ff4f5a]'}`}
                              style={{ width: `${course.progress}%` }}
                            ></div>
                          </div>
                          <p className="text-xs text-[#718096] mt-1.5 text-right">
                            {course.completedLessons}/{course.totalLessons} bài học
                          </p>
                        </div>

                        <div className="flex flex-col gap-2">
                          <Link
                            to={`/learn/${course.id}`}
                            className={`w-full py-2.5 rounded-[8px] font-semibold text-sm flex items-center justify-center gap-2 transition-colors ${course.progress === 100
                                ? 'bg-[rgba(93,202,165,0.1)] text-[#3B6D11] hover:bg-[rgba(93,202,165,0.2)]'
                                : 'bg-[#ff4f5a] text-white hover:bg-[#e0434c] hover:shadow-md'
                              }`}
                          >
                            {course.progress === 100 ? (
                              <>
                                <Award size={16} />
                                Xem lại khóa học
                              </>
                            ) : (
                              <>
                                <PlayCircle size={16} />
                                Tiếp tục học
                              </>
                            )}
                          </Link>

                          {/* Cancel order button */}
                          {order && (canCancelImmediately || canRequestCancel) && course.progress < 100 && (
                            <button
                              onClick={() => handleCancelOrder(course.id, order)}
                              className="w-full py-2.5 rounded-[8px] font-semibold text-sm bg-red-50 text-red-600 hover:bg-red-100 transition-colors border border-red-200"
                            >
                              {canCancelImmediately ? '🔄 Hoàn tiền' : '📝 Yêu cầu hủy'}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Cancel Order Modal */}
        {cancelModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-md w-full mx-4 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-gray-800">
                  {cancelModal.orderData?.canCancelImmediately ? '🔄 Hoàn tiền' : '📝 Yêu cầu hủy đơn hàng'}
                </h3>
                <button
                  onClick={() => setCancelModal(null)}
                  className="text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <X size={24} />
                </button>
              </div>

              {cancelModal.orderData?.canCancelImmediately ? (
                <div>
                  <p className="text-sm text-gray-600 mb-4">
                    Đơn hàng của bạn được mua cách đây &lt;30 phút. Hệ thống sẽ xử lý hoàn tiền ngay.
                  </p>
                  <div className="bg-green-50 border border-green-200 rounded-xl p-4 mb-6">
                    <p className="text-sm text-green-800 font-medium">
                      ✓ Tiền sẽ được hoàn lại trong 3-5 ngày làm việc
                    </p>
                  </div>
                  <div className="flex gap-3">
                    <button
                      onClick={() => setCancelModal(null)}
                      className="flex-1 py-2.5 rounded-xl border border-gray-200 text-gray-600 text-sm font-semibold hover:bg-gray-50"
                    >
                      Hủy bỏ
                    </button>
                    <button
                      onClick={handleConfirmCancel}
                      disabled={isSubmitting}
                      className="flex-1 py-2.5 rounded-xl bg-red-500 text-white text-sm font-semibold hover:bg-red-600 disabled:opacity-60 transition-colors"
                    >
                      {isSubmitting ? 'Đang xử lý...' : 'Xác nhận hủy'}
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <p className="text-sm text-gray-600 mb-4">
                    Đơn hàng của bạn không đủ điều kiện hoàn tiền tự động. Vui lòng gửi yêu cầu hủy kèm lý do cho admin để được xem xét.
                  </p>
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 mb-4">
                    <p className="text-xs text-amber-700">
                      ℹ️ Lý do hủy: {cancelModal.orderData?.minutesPassed > 30 ? 'Vượt quá 30 phút' : 'Phương thức thanh toán không hỗ trợ hoàn tiền tự động'}
                    </p>
                  </div>
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Lý do yêu cầu hủy <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      value={cancelReason}
                      onChange={(e) => setCancelReason(e.target.value)}
                      placeholder="Vui lòng nhập lý do hủy đơn hàng..."
                      rows={4}
                      className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#ff4f5a]/30 focus:border-[#ff4f5a] resize-none"
                    />
                  </div>
                  <div className="flex gap-3">
                    <button
                      onClick={() => setCancelModal(null)}
                      disabled={isSubmitting}
                      className="flex-1 py-2.5 rounded-xl border border-gray-200 text-gray-600 text-sm font-semibold hover:bg-gray-50 disabled:opacity-60"
                    >
                      Hủy bỏ
                    </button>
                    <button
                      onClick={handleConfirmCancel}
                      disabled={isSubmitting || !cancelReason.trim()}
                      className="flex-1 py-2.5 rounded-xl bg-[#ff4f5a] text-white text-sm font-semibold hover:bg-[#ff7e86] disabled:opacity-60 transition-colors"
                    >
                      {isSubmitting ? 'Đang gửi...' : 'Gửi yêu cầu'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
      <Footer />
    </div>
  );
};

export default MyCoursesPage;
