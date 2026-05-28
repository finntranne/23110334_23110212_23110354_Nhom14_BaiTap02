import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchProfile } from '../redux/slices/profileSlice';
import ProfileCard from '../components/profile/ProfileCard';
import EditProfileModal from '../components/profile/EditProfileModal';
import Loading from '../components/common/Loading';
import { Link } from 'react-router-dom';

/**
 * Page Profile
 */
const ProfilePage = () => {
  const dispatch = useDispatch();
  const { user, loading } = useSelector(state => state.profile);

  useEffect(() => {
    dispatch(fetchProfile());
  }, [dispatch]);

  return (
    <div className="min-h-screen bg-[#F4F6FA] py-12 px-4 sm:px-6 lg:px-8 font-[Be_Vietnam_Pro,sans-serif]">
      <div className="max-w-3xl mx-auto">
        <Link to="/" className="inline-flex items-center gap-2 text-[#718096] hover:text-[#185FA5] transition-colors mb-6 font-medium text-[15px]">
          <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24"><path d="M19 12H5"></path><polyline points="12 19 5 12 12 5"></polyline></svg>
          Quay về trang chủ
        </Link>
        {loading && !user ? (
          <Loading />
        ) : (
          <>
            <ProfileCard />
            <EditProfileModal />
          </>
        )}
      </div>
    </div>
  );
};

export default ProfilePage;
