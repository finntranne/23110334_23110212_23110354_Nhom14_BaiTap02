import React, { useState, useEffect, useRef } from "react";
import { useSelector } from "react-redux";
import { io } from "socket.io-client";

const SOCKET_URL = import.meta.env.VITE_API_URL?.replace("/api", "") || "http://localhost:3000";

export default function ChatBubble() {
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [unreadCount, setUnreadCount] = useState(0);
  const [socket, setSocket] = useState(null);
  const [isBotTyping, setIsBotTyping] = useState(false);
  const chatEndRef = useRef(null);

  // Only show the support chat bubble to authenticated students (not admins or teachers)
  const isStudent = 
    isAuthenticated && 
    user && 
    user.role?.toLowerCase() !== "admin" && 
    user.role?.toLowerCase() !== "teacher";

  useEffect(() => {
    if (!isStudent) return;

    // Establish socket connection for student chat
    const s = io(SOCKET_URL, { 
      transports: ["websocket", "polling"] 
    });
    setSocket(s);

    s.on("connect", () => {
      s.emit("join_user_room", user.id);
      // Retrieve conversation history
      s.emit("get_chat_history", user.id);
    });

    s.on("chat_history", (history) => {
      setMessages(history);
    });

    s.on("receive_message", (msg) => {
      setMessages((prev) => [...prev, msg]);
      if (!isOpen) {
        setUnreadCount((count) => count + 1);
      }
    });

    s.on("bot_typing", ({ isTyping }) => {
      setIsBotTyping(isTyping);
    });

    return () => {
      s.off("receive_message");
      s.off("bot_typing");
      s.disconnect();
    };
  }, [isStudent, user?.id, isOpen]);

  // Auto-scroll to the bottom of the message container on new message
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleToggle = () => {
    setIsOpen(!isOpen);
    if (!isOpen) {
      setUnreadCount(0); // Reset unread messages badge on open
    }
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!input.trim() || !socket) return;

    const messageText = input.trim();

    // Emit event to notify backend and Admin Chat room
    socket.emit("user_send_message", {
      userId: user.id,
      message: messageText,
      userName: user.fullName || "Học viên",
    });

    // Append to local message state
    const myMsg = {
      id: Date.now(),
      from: "user",
      fromId: user.id,
      fromName: user.fullName || "Học viên",
      text: messageText,
      time: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, myMsg]);
    setInput("");
  };

  if (!isStudent) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 font-sans">
      {/* Chat window panel */}
      {isOpen && (
        <div className="mb-4 w-96 h-[480px] bg-white rounded-2xl shadow-2xl border border-gray-100 flex flex-col overflow-hidden animate-slide-in-up">
          {/* Header */}
          <div className="px-5 py-4 bg-gradient-to-r from-red-500 to-rose-600 text-white flex justify-between items-center shadow-md">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center font-bold text-sm">
                💬
              </div>
              <div>
                <p className="font-semibold text-sm">Hỗ trợ học viên</p>
                <p className="text-[11px] text-red-100">Đội ngũ hỗ trợ trực tuyến</p>
              </div>
            </div>
            <button 
              onClick={handleToggle}
              className="text-white hover:text-red-200 transition-colors p-1"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" className="w-5 h-5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
              </svg>
            </button>
          </div>

          {/* Conversation messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-gray-400 px-6 text-center space-y-2">
                <div className="text-3xl">👋</div>
                <p className="text-xs font-semibold text-gray-600">Xin chào {user.fullName || "bạn"}!</p>
                <p className="text-[11px] text-gray-400">Nếu bạn cần trợ giúp hoặc tư vấn về khóa học, hãy nhắn tin dưới đây nhé. Chúng tôi luôn sẵn sàng hỗ trợ bạn.</p>
              </div>
            ) : (
              messages.map((msg, i) => {
                const isMe = msg.from === "user";
                const isAI = !isMe && msg.fromName === "Trợ lý AI";
                return (
                  <div key={msg.id || i} className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}>
                    {isAI && (
                      <span className="text-[10px] text-indigo-500 font-semibold mb-0.5 ml-2 flex items-center gap-1">
                        🤖 Trợ lý AI
                      </span>
                    )}
                    <div className={`max-w-[75%] px-4 py-2.5 rounded-2xl text-sm shadow-sm ${
                      isMe 
                        ? "bg-red-500 text-white rounded-tr-none" 
                        : isAI
                          ? "bg-indigo-50 text-indigo-950 border border-indigo-100 rounded-tl-none shadow-sm"
                          : "bg-white text-gray-800 border border-gray-100 rounded-tl-none"
                    }`}>
                      <p className="leading-relaxed break-words">{msg.text}</p>
                      <span className={`block text-[9px] mt-1 text-right ${
                        isMe 
                          ? "text-red-100" 
                          : isAI
                            ? "text-indigo-400"
                            : "text-gray-400"
                      }`}>
                        {new Date(msg.time).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}
                      </span>
                    </div>
                  </div>
                );
              })
            )}

            {/* AI Typing Indicator */}
            {isBotTyping && (
              <div className="flex flex-col items-start animate-pulse">
                <span className="text-[10px] text-indigo-400 font-semibold mb-0.5 ml-2">
                  🤖 Trợ lý AI đang trả lời...
                </span>
                <div className="flex items-center space-x-1 bg-indigo-50 border border-indigo-100 px-4 py-3 rounded-2xl rounded-tl-none shadow-sm">
                  <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }}></div>
                  <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }}></div>
                  <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }}></div>
                </div>
              </div>
            )}

            <div ref={chatEndRef} />
          </div>

          {/* Chat input box */}
          <form onSubmit={handleSendMessage} className="p-3 border-t border-gray-100 bg-white flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Nhập câu hỏi của bạn..."
              className="flex-1 px-4 py-2 bg-gray-50 border border-gray-200 rounded-full text-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:bg-white transition-all"
            />
            <button
              type="submit"
              disabled={!input.trim()}
              className="p-2 bg-red-500 hover:bg-red-600 disabled:opacity-50 text-white rounded-full shadow transition-all duration-200 flex-shrink-0"
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                <path d="M3.478 2.405a.75.75 0 00-.926.94l2.432 7.905H13.5a.75.75 0 010 1.5H4.984l-2.432 7.905a.75.75 0 00.926.94 60.519 60.519 0 0018.445-8.986.75.75 0 000-1.218A60.517 60.517 0 003.478 2.405z" />
              </svg>
            </button>
          </form>
        </div>
      )}

      {/* Floating Action Button (FAB) */}
      <button
        onClick={handleToggle}
        className="w-14 h-14 bg-gradient-to-br from-red-500 to-rose-600 hover:from-red-600 hover:to-rose-700 text-white rounded-full flex items-center justify-center shadow-lg hover:shadow-xl hover:scale-105 transition-all duration-300 relative group"
        aria-label="Liên hệ hỗ trợ"
      >
        {isOpen ? (
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6">
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        ) : (
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-6 h-6">
            <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 9.75a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a.75.75 0 01-1.074-.765 7.99 7.99 0 001.257-3.707C3.595 14.824 3 13.487 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z" />
          </svg>
        )}

        {/* Unread message count badge */}
        {!isOpen && unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-yellow-500 text-white font-bold text-xs w-5 h-5 rounded-full flex items-center justify-center border-2 border-white animate-bounce">
            {unreadCount}
          </span>
        )}
      </button>
    </div>
  );
}
