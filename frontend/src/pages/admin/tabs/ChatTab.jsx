import React, { useState, useEffect, useRef, useCallback } from "react";
import { io } from "socket.io-client";
import { useSelector } from "react-redux";

const SOCKET_URL = import.meta.env.VITE_API_URL?.replace("/api", "") || "http://localhost:3000";

function timeAgo(date) {
  const now = Date.now();
  const d = new Date(date).getTime();
  const diff = Math.floor((now - d) / 1000);
  if (diff < 60) return `${diff}s trước`;
  if (diff < 3600) return `${Math.floor(diff / 60)}p trước`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h trước`;
  return new Date(date).toLocaleDateString("vi-VN");
}

export default function ChatTab() {
  const { user } = useSelector(state => state.auth);
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [chatUsers, setChatUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const messagesEndRef = useRef(null);
  const socketRef = useRef(null);
  const selectedUserRef = useRef(null);

  // Sync ref with selectedUser state to avoid closure issues in socket callbacks
  useEffect(() => {
    selectedUserRef.current = selectedUser;
  }, [selectedUser]);

  // Connect socket
  useEffect(() => {
    const s = io(SOCKET_URL, { transports: ["websocket", "polling"] });
    socketRef.current = s;
    setSocket(s);

    s.on("connect", () => {
      setConnected(true);
      s.emit("join_admin_room");
      s.emit("get_chat_users");
    });
    s.on("disconnect", () => setConnected(false));

    s.on("chat_users_list", (list) => {
      setChatUsers(list.sort((a, b) => {
        const ta = a.lastMessage?.time ? new Date(a.lastMessage.time).getTime() : 0;
        const tb = b.lastMessage?.time ? new Date(b.lastMessage.time).getTime() : 0;
        return tb - ta;
      }));
    });

    s.on("receive_user_message", ({ userId, userName, msg }) => {
      const isCurrent = selectedUserRef.current?.userId === userId;

      setChatUsers(prev => {
        const existing = prev.find(u => u.userId === userId);
        if (existing) {
          return prev.map(u => u.userId === userId
            ? { ...u, userName: userName || u.userName, lastMessage: msg, messageCount: isCurrent ? 0 : u.messageCount + 1 }
            : u
          );
        }
        return [{ userId, userName, lastMessage: msg, messageCount: isCurrent ? 0 : 1 }, ...prev];
      });
      setMessages(prev => {
        if (selectedUserRef.current?.userId === userId) return [...prev, msg];
        return prev;
      });
    });

    s.on("message_sent", ({ toUserId, msg }) => {
      setMessages(prev => {
        if (selectedUserRef.current?.userId === toUserId) return [...prev, msg];
        return prev;
      });
      setChatUsers(prev => {
        return prev.map(u => u.userId === toUserId
          ? { ...u, lastMessage: msg }
          : u
        );
      });
    });

    return () => { s.disconnect(); };
  }, []);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Load history when user selected
  useEffect(() => {
    if (selectedUser && socketRef.current) {
      socketRef.current.emit("get_chat_history", selectedUser.userId);
      socketRef.current.once("chat_history", (history) => {
        setMessages(history);
      });
    } else {
      setMessages([]);
    }
  }, [selectedUser]);

  const handleSelectUser = (u) => {
    setSelectedUser(u);
    setChatUsers(prev => prev.map(user => 
      user.userId === u.userId ? { ...user, messageCount: 0 } : user
    ));
  };

  const sendMessage = () => {
    if (!input.trim() || !selectedUser || !socketRef.current) return;
    socketRef.current.emit("admin_send_message", {
      toUserId: selectedUser.userId,
      message: input.trim(),
      adminName: user?.fullName || "Admin"
    });
    setInput("");
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="h-[calc(100vh-8rem)] flex gap-4 rounded-2xl overflow-hidden">
      {/* Left: User List */}
      <div className="w-72 flex-shrink-0 bg-white rounded-2xl shadow-sm border border-gray-100 flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100">
          <div className="flex items-center gap-2 mb-3">
            <h3 className="font-bold text-gray-800 text-sm">💬 Hỗ trợ khách hàng</h3>
            <span className={`w-2 h-2 rounded-full flex-shrink-0 ${connected ? "bg-green-500 animate-pulse" : "bg-red-400"}`} />
          </div>
          <p className="text-xs text-gray-400">{connected ? "Đang kết nối" : "Mất kết nối"}</p>
        </div>
        <div className="flex-1 overflow-y-auto">
          {chatUsers.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-gray-400 p-6 text-center">
              <div className="text-4xl mb-3">💬</div>
              <p className="text-sm">Chưa có khách hàng nào nhắn tin</p>
            </div>
          ) : chatUsers.map(u => (
            <button key={u.userId}
              onClick={() => handleSelectUser(u)}
              className={`w-full text-left px-4 py-3.5 border-b border-gray-50 transition-all ${selectedUser?.userId === u.userId ? "bg-indigo-50 border-l-4 border-l-indigo-500" : "hover:bg-gray-50"}`}>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-400 to-violet-500 flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                  {(u.userName || u.lastMessage?.fromName || u.userId || "?")[0].toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-800 truncate">{u.userName || u.lastMessage?.fromName || `User ${u.userId?.slice(-6)}`}</p>
                  <p className="text-xs text-gray-400 truncate">{u.lastMessage?.text || "—"}</p>
                </div>
                <div className="text-right flex-shrink-0">
                  {u.lastMessage?.time && (
                    <p className="text-xs text-gray-400">{timeAgo(u.lastMessage.time)}</p>
                  )}
                  {u.messageCount > 0 && (
                    <span className="inline-block w-5 h-5 bg-indigo-500 text-white rounded-full text-xs font-bold flex items-center justify-center mt-0.5">
                      {u.messageCount > 9 ? "9+" : u.messageCount}
                    </span>
                  )}
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Right: Chat Area */}
      <div className="flex-1 bg-white rounded-2xl shadow-sm border border-gray-100 flex flex-col overflow-hidden">
        {!selectedUser ? (
          <div className="flex-1 flex flex-col items-center justify-center text-gray-400">
            <div className="text-5xl mb-4">💬</div>
            <p className="text-lg font-medium">Chọn một khách hàng để bắt đầu chat</p>
            <p className="text-sm mt-2">Danh sách khách hàng nhắn tin ở bên trái</p>
          </div>
        ) : (
          <>
            {/* Chat Header */}
            <div className="px-6 py-4 border-b border-gray-100 flex items-center gap-3 bg-gradient-to-r from-indigo-50 to-violet-50">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-400 to-violet-500 flex items-center justify-center text-white font-bold">
                {(selectedUser.userName || selectedUser.lastMessage?.fromName || selectedUser.userId || "?")[0].toUpperCase()}
              </div>
              <div>
                <p className="font-bold text-gray-800">{selectedUser.userName || selectedUser.lastMessage?.fromName || `Khách hàng ${selectedUser.userId?.slice(-6)}`}</p>
                <p className="text-xs text-gray-500">ID: {selectedUser.userId?.slice(-12)}</p>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4"
              style={{ background: "linear-gradient(180deg, #f8faff 0%, #f5f7ff 100%)" }}>
              {messages.length === 0 ? (
                <div className="flex items-center justify-center h-full text-gray-400">
                  <p className="text-sm">Chưa có tin nhắn nào</p>
                </div>
              ) : messages.map((msg, i) => {
                const isAdmin = msg.from === "admin";
                return (
                  <div key={msg.id || i} className={`flex ${isAdmin ? "justify-end" : "justify-start"}`}>
                    {!isAdmin && (
                      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-gray-400 to-gray-500 flex items-center justify-center text-white text-xs font-bold mr-2 flex-shrink-0 mt-1">
                        {(msg.fromName || "K")[0].toUpperCase()}
                      </div>
                    )}
                    <div className={`max-w-xs lg:max-w-md`}>
                      <div className={`px-4 py-2.5 rounded-2xl text-sm shadow-sm ${
                        isAdmin
                          ? "bg-gradient-to-br from-indigo-600 to-violet-600 text-white rounded-tr-md"
                          : "bg-white text-gray-800 border border-gray-100 rounded-tl-md"
                      }`}>
                        {msg.text}
                      </div>
                      <p className={`text-xs text-gray-400 mt-1 ${isAdmin ? "text-right" : "text-left"}`}>
                        {timeAgo(msg.time)}
                      </p>
                    </div>
                    {isAdmin && (
                      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white text-xs font-bold ml-2 flex-shrink-0 mt-1">
                        A
                      </div>
                    )}
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="px-5 py-4 border-t border-gray-100 bg-white">
              <div className="flex items-center gap-3">
                <input
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Nhập tin nhắn... (Enter để gửi)"
                  className="flex-1 px-5 py-3 rounded-full border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-gray-50"
                />
                <button onClick={sendMessage} disabled={!input.trim()}
                  className="w-11 h-11 rounded-full bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shadow hover:shadow-md hover:scale-105 transition-all disabled:opacity-40 disabled:scale-100 flex-shrink-0">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                    <path d="M3.478 2.405a.75.75 0 00-.926.94l2.432 7.905H13.5a.75.75 0 010 1.5H4.984l-2.432 7.905a.75.75 0 00.926.94 60.519 60.519 0 0018.445-8.986.75.75 0 000-1.218A60.517 60.517 0 003.478 2.405z" />
                  </svg>
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
