import { useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { io } from 'socket.io-client';
import { addNotification } from '../redux/slices/notificationSlice';

const SOCKET_URL = import.meta.env.VITE_API_URL?.replace('/api', '') || 'http://localhost:3000';

export const useSocketNotifications = () => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const socketRef = useRef(null);

  useEffect(() => {
    if (!user?.id) return;

    console.log("🔌 useSocketNotifications initialized for user:", user.id);

    // Connect to socket.io if not already connected
    if (!socketRef.current || !socketRef.current.connected) {
      console.log("📡 Connecting to Socket.IO at:", SOCKET_URL);
      
      socketRef.current = io(SOCKET_URL, {
        transports: ['websocket', 'polling'],
      });

      // Join user room for receiving notifications
      socketRef.current.on('connect', () => {
        console.log("✅ Socket connected! Emitting join_user_room...");
        socketRef.current.emit('join_user_room', user.id);
        console.log(`✅ Joined room: user_${user.id}`);
      });

      // Listen for real-time notifications
      socketRef.current.on('receive_notification', (notification) => {
        console.log("🔔 Received notification:", notification);
        dispatch(addNotification({
          ...notification,
          isRead: false,
        }));
        
        // Optional: Show toast notification
        if (window.toast) {
          window.toast.success(notification.title);
        }
      });

      socketRef.current.on('disconnect', () => {
        console.log('❌ Socket disconnected');
      });

      socketRef.current.on('connect_error', (error) => {
        console.error('❌ Socket connection error:', error);
      });
    }

    return () => {
      if (socketRef.current) {
        socketRef.current.off('receive_notification');
        socketRef.current.off('disconnect');
        socketRef.current.off('connect_error');
      }
    };
  }, [user?.id, dispatch]);
};

