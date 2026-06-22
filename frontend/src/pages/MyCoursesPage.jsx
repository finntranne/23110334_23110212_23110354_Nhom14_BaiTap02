import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, PlayCircle, Clock3, Award, ArrowLeft } from 'lucide-react';
import { useSelector, useDispatch } from 'react-redux';
import { fetchProfile } from '../redux/slices/profileSlice';
import { getMyCourses } from '../services/enrollmentAPI';
import { getImageUrl } from '../util/imageUrl';

const MyCoursesPage = () => {
  const { user } = useSelector(state => state.auth);
  const { user: profileUser } = useSelector(state => state.profile);
  const dispatch = useDispatch();
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch profile if not loaded
  useEffect(() => {
    if (!profileUser) {
      dispatch(fetchProfile());
    }
  }, [profileUser, dispatch]);

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        const res = await getMyCourses();
        if (res.data.success) {
          // Format data to match UI expectations
          const validEnrollments = res.data.data.filter(e => e.course);
          const formattedCourses = validEnrollments.map(enrollment => {
            const thumbnail = getImageUrl(enrollment.course.thumbnail);
            return {
              id: enrollment.courseId || enrollment.course?.id || enrollment.course?._id,
              title: enrollment.course?.title || '',
              thumbnail,
              progress: enrollment.progress,
              totalLessons: enrollment.course?.lessonCount || 10,
              completedLessons: enrollment.completedLessons,
              lastAccessed: "Gần đây",
              type: enrollment.course?.type || "video"
            };
          });
          setCourses(formattedCourses);
        }
      } catch (error) {
        console.error("Lỗi khi tải khóa học của tôi:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchCourses();
  }, []);

  return (
    <div className="min-h-screen bg-[#F4F6FA] pb-12 font-[Be_Vietnam_Pro,sans-serif]">
      {/* HEADER */}
      <div className="bg-[#0f172a] text-white py-10 relative overflow-hidden">
        <div className="absolute inset-0 pointer-events-none" style={{ backgroundImage: 'radial-gradient(rgba(255,255,255,0.02) 1px, transparent 0)', backgroundSize: '24px 24px' }}></div>
        <div className="container mx-auto px-6 max-w-6xl relative z-10">
          <Link to="/" className="inline-flex items-center gap-2 text-slate-300 hover:text-white transition-colors mb-6 text-sm font-medium">
            <ArrowLeft size={16} />
            Quay lại trang chủ
          </Link>
          <div className="flex items-center gap-5">
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#ff4f5a] to-[#ff7e86] flex items-center justify-center text-white text-2xl font-bold border-2 border-[rgba(255,255,255,0.2)] shadow-[0_4px_15px_rgba(0,0,0,0.3)]">
              {(user?.image || profileUser?.image) ? (
                <img src={getImageUrl(user?.image || profileUser?.image)} alt="avatar" className="w-full h-full rounded-full object-cover" />
              ) : (
                (profileUser?.full_name || user?.fullName || user?.email || "U").substring(0, 1).toUpperCase()
              )}
            </div>
            <div>
              <h1 className="text-3xl font-bold mb-1 tracking-tight">Khóa học của tôi</h1>
              <p className="text-slate-300 text-sm">Tiếp tục hành trình học tập của bạn, {profileUser?.full_name || user?.fullName || 'bạn'}!</p>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-6 max-w-6xl mt-8">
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
              <h3 className="text-2xl font-bold text-[#0f172a]">128h</h3>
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
            {courses.map(course => (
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
                  
                  <Link 
                    to={`/learn/${course.id}`} 
                    className={`w-full py-2.5 rounded-[8px] font-semibold text-sm flex items-center justify-center gap-2 transition-colors ${
                      course.progress === 100 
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
                </div>
              </div>
            ))}
          </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MyCoursesPage;
