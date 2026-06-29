"use client";

import { useState, useEffect, useRef } from "react";
import { getSocket } from "@/lib/socket";
import type { User, Conversation, Message } from "@/app/page";

interface ChatWindowProps {
  currentUser: User;
  conversation: Conversation | null;
  onlineUsers: string[];
  onSendMessage: (content: string) => void;
  onStartTyping: () => void;
  onStopTyping: () => void;
}

export default function ChatWindow({
  currentUser,
  conversation,
  onlineUsers,
  onSendMessage,
  onStartTyping,
  onStopTyping,
}: ChatWindowProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState("");
  const [typingUser, setTypingUser] = useState<string | null>(null);
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Update messages when conversation changes or new message arrives
  useEffect(() => {
    if (!conversation) {
      setMessages([]);
      return;
    }
    setMessages(conversation.messages || []);
  }, [conversation?.id]);

  // Listen for new messages and typing events
  useEffect(() => {
    const socket = getSocket();

    const handleNewMessage = (message: Message) => {
      if (conversation && message.conversationId === conversation.id) {
        setMessages((prev) => [...prev, message]);
      }
    };

    const handleTyping = (data: { userId: string; username: string }) => {
      if (data.userId !== currentUser.id) {
        setTypingUser(data.username);
      }
    };

    const handleStopTyping = (data: { userId: string }) => {
      if (data.userId !== currentUser.id) {
        setTypingUser(null);
      }
    };

    socket.on("new-message", handleNewMessage);
    socket.on("user-typing", handleTyping);
    socket.on("user-stop-typing", handleStopTyping);

    return () => {
      socket.off("new-message", handleNewMessage);
      socket.off("user-typing", handleTyping);
      socket.off("user-stop-typing", handleStopTyping);
    };
  }, [conversation?.id, currentUser.id]);

  // Auto scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typingUser]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value);

    if (!isTyping) {
      setIsTyping(true);
      onStartTyping();
    }

    // Reset typing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      onStopTyping();
    }, 2000);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim()) return;
    onSendMessage(inputValue);
    setInputValue("");
    setIsTyping(false);
    onStopTyping();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  // Get other user
  const getOtherUser = (): User | null => {
    if (!conversation) return null;
    return conversation.user1Id === currentUser.id
      ? conversation.user2
      : conversation.user1;
  };

  const otherUser = getOtherUser();
  const isOnline = otherUser ? onlineUsers.includes(otherUser.id) : false;

  // Format message time
  const formatMessageTime = (dateStr: string): string => {
    const date = new Date(dateStr);
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  // If no conversation selected
  if (!conversation || !otherUser) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-[#222E35]">
        <div className="text-center">
          <div className="w-24 h-24 mx-auto mb-6 rounded-full bg-[#313D45] flex items-center justify-center">
            <svg
              viewBox="0 0 39 39"
              className="w-12 h-12"
              fill="#667781"
            >
              <path d="M10.7 32.8l.6.3c2.5 1.5 5.3 2.2 8.1 2.2 8.8 0 16-7.2 16-16 0-4.3-1.7-8.3-4.7-11.3s-7-4.7-11.3-4.7c-8.8 0-16 7.2-15.9 16.1 0 3 .9 5.9 2.4 8.4l.4.6-1.6 5.9 6-1.5z" />
            </svg>
          </div>
          <h2 className="text-2xl font-light text-[#8696A0] mb-1">
            WhatsApp Clone
          </h2>
          <p className="text-[#667781] text-sm">
            Select a conversation or start a new chat
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-screen bg-[#0B141A]">
      {/* Chat Header */}
      <div className="h-16 px-4 flex items-center justify-between bg-[#202C33] border-b border-[#313D45]">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="w-10 h-10 rounded-full bg-[#6B717E] flex items-center justify-center text-white font-semibold text-sm">
              {otherUser.username.charAt(0).toUpperCase()}
            </div>
            {isOnline && (
              <div className="absolute bottom-0 right-0 w-3 h-3 bg-[#25D366] rounded-full border-2 border-[#202C33]" />
            )}
          </div>
          <div>
            <h3 className="text-[#E9EDEF] font-medium text-base">
              {otherUser.username}
            </h3>
            <p className="text-[#8696A0] text-xs">
              {isOnline ? "Online" : "Offline"}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <button className="p-2 rounded-full hover:bg-[#2A3942] text-[#8696A0] hover:text-[#E9EDEF] transition-all">
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor">
              <path d="M12 7a2 2 0 10-.001 3.999A2 2 0 0012 7zm0 8a2 2 0 10-.001 3.999A2 2 0 0012 15zm0-4a2 2 0 10-.001 3.999A2 2 0 0012 11z" />
            </svg>
          </button>
        </div>
      </div>

      {/* Messages Area */}
      <div
        className="flex-1 overflow-y-auto px-12 py-6"
        style={{
          backgroundImage: `
            radial-gradient(ellipse at 20% 50%, rgba(0, 92, 75, 0.05) 0%, transparent 50%),
            radial-gradient(ellipse at 80% 20%, rgba(0, 92, 75, 0.03) 0%, transparent 50%),
            radial-gradient(ellipse at 50% 80%, rgba(0, 92, 75, 0.04) 0%, transparent 50%)
          `,
        }}
      >
        {/* Date separator if needed */}
        {messages.length > 0 && (
          <div className="text-center mb-4">
            <span className="inline-block px-3 py-1 text-xs text-[#8696A0]">
              Messages
            </span>
          </div>
        )}

        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <div className="w-16 h-16 rounded-full bg-[#202C33] flex items-center justify-center mb-4">
              <svg
                viewBox="0 0 24 24"
                className="w-8 h-8 text-[#667781]"
                fill="currentColor"
              >
                <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H6l-2 2V4h16v12z" />
              </svg>
            </div>
            <p className="text-[#667781] text-sm">No messages yet</p>
            <p className="text-[#667781] text-xs mt-1">Send a message to start the conversation</p>
          </div>
        )}

        {messages.map((message) => {
          const isOwn = message.senderId === currentUser.id;
          return (
            <div
              key={message.id}
              className={`flex mb-1 ${isOwn ? "justify-end" : "justify-start"} animate-message-in`}
            >
              <div
                className={`max-w-[65%] px-3 py-2 rounded-lg ${
                  isOwn
                    ? "bg-[#005C4B] text-white rounded-br-sm"
                    : "bg-[#202C33] text-[#E9EDEF] rounded-bl-sm"
                }`}
              >
                {!isOwn && (
                  <p className="text-[#25D366] text-xs font-medium mb-1">
                    {message.sender.username}
                  </p>
                )}
                <p className="text-sm whitespace-pre-wrap break-words">
                  {message.content}
                </p>
                <div className="flex items-center justify-end gap-1 mt-1">
                  <span className="text-[10px] text-[#8696A0]">
                    {formatMessageTime(message.createdAt)}
                  </span>
                  {isOwn && (
                    <svg
                      viewBox="0 0 16 11"
                      className="w-4 h-3 text-[#8696A0]"
                      fill="currentColor"
                    >
                      <path d="M11.071.653a.457.457 0 00-.304-.102.493.493 0 00-.381.178l-6.19 7.636-2.011-2.095a.463.463 0 00-.336-.153.457.457 0 00-.333.166.519.519 0 00-.118.357.507.507 0 00.165.327l2.487 2.588a.48.48 0 00.338.152h.012a.478.478 0 00.34-.154l6.661-8.22a.505.505 0 00.118-.34.51.51 0 00-.168-.336z" />
                    </svg>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {/* Typing indicator */}
        {typingUser && (
          <div className="flex justify-start mb-1 animate-message-in">
            <div className="bg-[#202C33] text-[#8696A0] text-sm px-4 py-3 rounded-lg rounded-bl-sm">
              <div className="flex items-center gap-1">
                <span>{typingUser}</span>
                <span className="ml-1">is typing</span>
                <span className="flex gap-0.5 ml-1">
                  <span className="typing-dot w-1.5 h-1.5 bg-[#8696A0] rounded-full inline-block" />
                  <span className="typing-dot w-1.5 h-1.5 bg-[#8696A0] rounded-full inline-block" />
                  <span className="typing-dot w-1.5 h-1.5 bg-[#8696A0] rounded-full inline-block" />
                </span>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Message Input */}
      <div className="px-4 py-3 bg-[#202C33]">
        <form onSubmit={handleSubmit} className="flex items-center gap-3">
          {/* Emoji/Attachment button */}
          <button
            type="button"
            className="p-2 rounded-full hover:bg-[#2A3942] text-[#8696A0] hover:text-[#E9EDEF] transition-all"
          >
            <svg viewBox="0 0 24 24" className="w-6 h-6" fill="currentColor">
              <path d="M9.153 11.603c.795 0 1.439-.879 1.439-1.962s-.644-1.962-1.439-1.962-1.439.879-1.439 1.962.644 1.962 1.439 1.962zm-3.204 1.362c-.026.307.131.572.521.619 1.107.136 2.245.527 3.205 1.154.596.38 1.129.846 1.56 1.375.168.206.425.134.467-.115.243-1.428.598-2.816 1.254-4.071.129-.247-.002-.535-.275-.456-2.888.834-5.993.834-7.732-.06-.476-.245-.994.186-.768.656.379.899 1.034 1.698 1.768 2.414zm13.337-3.551c-1.371-1.308-1.973-1.877-3.394-3.445-.585-.645-.539-1.414.02-2.045.551-.621 1.497-.084 1.787.184.284.261 2.432 2.297 3.381 3.385.317.363.389.896-.061 1.271-.428.356-1.208-.015-1.733-.35zm-19.081 7.932c.128.43.322.848.563 1.24.32.518.727.978 1.202 1.36 1.287 1.043 2.808 1.617 4.401 1.617 1.34 0 2.627-.438 3.695-1.254.664-.508 1.212-1.131 1.616-1.854.26-.466.432-.975.51-1.506.06-.407-.284-.763-.704-.735-.688.045-1.38.09-2.068.14-.603.045-1.189.173-1.735.39-.178.07-.38-.02-.416-.184a65.84 65.84 0 01-.097-1.034c-.063-.703-.5-1.21-1.093-1.473-.563-.25-1.157-.346-1.737-.444-.448-.076-.827.282-.78.717.086.814.206 1.636.32 2.453.037.26-.14.503-.375.52-.548.042-1.095.083-1.642.116-.467.028-.842-.29-.935-.699z" />
            </svg>
          </button>

          <div className="flex-1 relative">
            <input
              type="text"
              value={inputValue}
              onChange={handleInputChange}
              onKeyDown={handleKeyDown}
              placeholder="Type a message"
              className="w-full px-4 py-2.5 bg-[#2A3942] border border-[#313D45] rounded-lg text-[#E9EDEF] placeholder-[#667781] focus:border-[#25D366] focus:ring-1 focus:ring-[#25D366] transition-all text-sm"
              autoFocus
            />
          </div>

          <button
            type="submit"
            disabled={!inputValue.trim()}
            className="p-2.5 bg-[#25D366] rounded-full text-white disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#20BD5A] transition-all"
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor">
              <path d="M1.101 21.757L23.8 12.028 1.101 2.3l.011 7.912 13.623 1.816-13.623 1.817-.011 7.912z" />
            </svg>
          </button>
        </form>
      </div>
    </div>
  );
}
