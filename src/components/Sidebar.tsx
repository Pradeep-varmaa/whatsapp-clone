"use client";

import { useState, useEffect } from "react";
import type { User, Conversation } from "@/app/page";

interface SidebarProps {
  currentUser: User;
  conversations: Conversation[];
  onlineUsers: string[];
  activeConversationId?: string;
  onSelectConversation: (conversation: Conversation) => void;
  onNewConversation: (otherUser: User) => void;
}

export default function Sidebar({
  currentUser,
  conversations,
  onlineUsers,
  activeConversationId,
  onSelectConversation,
  onNewConversation,
}: SidebarProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [users, setUsers] = useState<User[]>([]);
  const [showNewChat, setShowNewChat] = useState(false);
  const [searchResults, setSearchResults] = useState<User[]>([]);

  // Fetch all users for new chat
  useEffect(() => {
    if (!showNewChat) return;
    fetch(`/api/messages?action=users`)
      .then((res) => res.json())
      .then((data) => {
        setUsers((data.users || []).filter((u: User) => u.id !== currentUser.id));
      });
  }, [showNewChat, currentUser.id]);

  // Search users
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }
    const filtered = users.filter((u) =>
      u.username.toLowerCase().includes(searchQuery.toLowerCase())
    );
    setSearchResults(filtered);
  }, [searchQuery, users]);

  // Get other user in conversation
  const getOtherUser = (conversation: Conversation): User => {
    return conversation.user1Id === currentUser.id
      ? conversation.user2
      : conversation.user1;
  };

  // Get last message
  const getLastMessage = (conversation: Conversation): string => {
    const msgs = conversation.messages;
    if (msgs.length === 0) return "No messages yet";
    const last = msgs[msgs.length - 1];
    const prefix = last.senderId === currentUser.id ? "You: " : "";
    return prefix + last.content;
  };

  // Format time
  const formatTime = (dateStr: string): string => {
    const date = new Date(dateStr);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days === 0) {
      return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    }
    if (days === 1) return "Yesterday";
    return date.toLocaleDateString([], { day: "numeric", month: "short" });
  };

  // Sort conversations by updatedAt
  const sortedConversations = [...conversations].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );

  return (
    <div className="w-[420px] min-w-[420px] bg-[#111B21] border-r border-[#313D45] flex flex-col h-screen">
      {/* Header */}
      <div className="h-16 px-4 flex items-center justify-between bg-[#202C33]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#6B717E] flex items-center justify-center text-white font-semibold text-sm">
            {currentUser.username.charAt(0).toUpperCase()}
          </div>
          <span className="text-[#E9EDEF] font-medium">{currentUser.username}</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowNewChat(!showNewChat)}
            className="p-2 rounded-full hover:bg-[#2A3942] text-[#8696A0] hover:text-[#E9EDEF] transition-all"
            title="New chat"
          >
            <svg viewBox="0 0 24 24" className="w-6 h-6" fill="currentColor">
              <path d="M19.005 3.175H4.674C3.642 3.175 3 3.789 3 4.821V21.02l3.544-3.514h12.461c1.033 0 2.064-1.006 2.064-2.04V4.821c-.001-1.032-1.032-1.646-2.064-1.646zm-4.989 9.261H9.054v-1.673h4.962v1.673z" />
            </svg>
          </button>
        </div>
      </div>

      {/* New Chat Modal */}
      {showNewChat && (
        <div className="bg-[#111B21] border-b border-[#313D45] p-4">
          <div className="mb-3">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search users..."
              className="w-full px-3 py-2 bg-[#2A3942] border border-[#313D45] rounded-lg text-[#E9EDEF] placeholder-[#667781] focus:border-[#25D366] focus:ring-1 focus:ring-[#25D366] transition-all text-sm"
              autoFocus
            />
          </div>
          <div className="max-h-48 overflow-y-auto space-y-1">
            {searchResults.length === 0 && searchQuery && (
              <p className="text-[#667781] text-sm text-center py-4">
                No users found
              </p>
            )}
            {searchResults.map((user) => (
              <button
                key={user.id}
                onClick={() => {
                  onNewConversation(user);
                  setShowNewChat(false);
                  setSearchQuery("");
                }}
                className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-[#202C33] transition-all"
              >
                <div className="w-10 h-10 rounded-full bg-[#6B717E] flex items-center justify-center text-white font-semibold text-sm">
                  {user.username.charAt(0).toUpperCase()}
                </div>
                <div className="flex-1 text-left">
                  <p className="text-[#E9EDEF] text-sm font-medium">{user.username}</p>
                  <p className="text-[#8696A0] text-xs">
                    {onlineUsers.includes(user.id) ? "Online" : "Offline"}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Search conversations */}
      <div className="p-2 border-b border-[#313D45]">
        <div className="relative">
          <svg
            viewBox="0 0 24 24"
            className="w-5 h-5 absolute left-3 top-1/2 -translate-y-1/2 text-[#667781]"
            fill="currentColor"
          >
            <path d="M15.009 13.805h-.636l-.22-.219a5.184 5.184 0 001.256-3.386 5.207 5.207 0 10-5.207 5.207 5.184 5.184 0 003.385-1.255l.221.22v.635l4.004 3.999 1.194-1.195-3.997-4.006zm-4.808 0a3.605 3.605 0 110-7.21 3.605 3.605 0 010 7.21z" />
          </svg>
          <input
            type="text"
            placeholder="Search or start new chat"
            className="w-full pl-10 pr-4 py-2 bg-[#202C33] rounded-lg text-[#E9EDEF] placeholder-[#667781] text-sm focus:bg-[#2A3942] transition-all"
          />
        </div>
      </div>

      {/* Conversations list */}
      <div className="flex-1 overflow-y-auto">
        {sortedConversations.map((conversation) => {
          const otherUser = getOtherUser(conversation);
          const isActive = conversation.id === activeConversationId;
          const isOnline = onlineUsers.includes(otherUser.id);

          return (
            <button
              key={conversation.id}
              onClick={() => onSelectConversation(conversation)}
              className={`w-full flex items-center gap-3 px-4 py-3 border-b border-[#313D45] transition-all ${
                isActive
                  ? "bg-[#2A3942]"
                  : "hover:bg-[#202C33]"
              }`}
            >
              {/* Avatar with online indicator */}
              <div className="relative flex-shrink-0">
                <div className="w-12 h-12 rounded-full bg-[#6B717E] flex items-center justify-center text-white font-semibold">
                  {otherUser.username.charAt(0).toUpperCase()}
                </div>
                {isOnline && (
                  <div className="absolute bottom-0 right-0 w-3 h-3 bg-[#25D366] rounded-full border-2 border-[#111B21]" />
                )}
              </div>

              {/* Conversation info */}
              <div className="flex-1 min-w-0 text-left">
                <div className="flex items-center justify-between">
                  <h3 className="text-[#E9EDEF] font-medium text-base truncate">
                    {otherUser.username}
                  </h3>
                  <span className="text-[#667781] text-xs flex-shrink-0 ml-2">
                    {formatTime(conversation.updatedAt)}
                  </span>
                </div>
                <p className="text-[#8696A0] text-sm truncate mt-0.5">
                  {getLastMessage(conversation)}
                </p>
              </div>
            </button>
          );
        })}

        {sortedConversations.length === 0 && !showNewChat && (
          <div className="flex flex-col items-center justify-center h-full text-center px-8">
            <svg
              viewBox="0 0 303 172"
              className="w-48 h-28 mb-4 opacity-30"
              fill="#667781"
            >
              <path d="M229.565 160.229c-2.135 0-3.868-1.732-3.868-3.868V13.985c0-2.135 1.733-3.868 3.868-3.868h66.615c2.135 0 3.868 1.733 3.868 3.868v142.376c0 2.136-1.733 3.868-3.868 3.868h-66.615zm0-147.58c-.752 0-1.362.611-1.362 1.362v142.376c0 .751.61 1.362 1.362 1.362h66.615c.751 0 1.362-.611 1.362-1.362V13.985c0-.751-.61-1.362-1.362-1.362h-66.615z" />
              <path d="M246.083 152.812c-.827 1.97-2.778 3.207-4.889 3.207h-18.483c-2.111 0-4.062-1.237-4.889-3.207l-8.197-19.491h44.655l-8.197 19.491z" />
              <path d="M204.914 133.321h93.417c2.135 0 3.868 1.732 3.868 3.868v18.99c0 2.136-1.733 3.868-3.868 3.868h-93.417c-2.135 0-3.868-1.732-3.868-3.868v-18.99c0-2.136 1.733-3.868 3.868-3.868z" />
              <circle cx="251.622" cy="146.746" r="7.956" />
              <path d="M262.39 51.082c-18.635 0-33.744 15.109-33.744 33.744s15.109 33.744 33.744 33.744 33.744-15.109 33.744-33.744-15.109-33.744-33.744-33.744zm0 63.982c-16.642 0-30.238-13.596-30.238-30.238s13.596-30.238 30.238-30.238 30.238 13.596 30.238 30.238-13.596 30.238-30.238 30.238z" />
              <path d="M269.155 81.553h-4.023v-4.023c0-1.48-1.198-2.679-2.679-2.679s-2.679 1.199-2.679 2.679v4.023h-4.023c-1.48 0-2.679 1.198-2.679 2.679s1.199 2.679 2.679 2.679h4.023v4.023c0 1.48 1.198 2.679 2.679 2.679s2.679-1.199 2.679-2.679v-4.023h4.023c1.48 0 2.679-1.198 2.679-2.679s-1.199-2.679-2.679-2.679z" />
            </svg>
            <p className="text-[#8696A0] text-sm">
              Click the <span className="text-[#25D366]">compose</span> button (<svg viewBox="0 0 24 24" className="w-4 h-4 inline-block align-text-bottom fill-current"><path d="M19.005 3.175H4.674C3.642 3.175 3 3.789 3 4.821V21.02l3.544-3.514h12.461c1.033 0 2.064-1.006 2.064-2.04V4.821c-.001-1.032-1.032-1.646-2.064-1.646zm-4.989 9.261H9.054v-1.673h4.962v1.673z" /></svg>) to start a new chat
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
