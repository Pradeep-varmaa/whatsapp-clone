"use client";

import { useState, useEffect } from "react";
import { getSocket } from "@/lib/socket";
import LoginScreen from "@/components/LoginScreen";
import Sidebar from "@/components/Sidebar";
import ChatWindow from "@/components/ChatWindow";

export type User = {
  id: string;
  username: string;
  avatar: string;
  online: boolean;
};

export type Message = {
  id: string;
  content: string;
  senderId: string;
  conversationId: string;
  createdAt: string;
  sender: {
    id: string;
    username: string;
    avatar: string;
  };
};

export type Conversation = {
  id: string;
  user1Id: string;
  user2Id: string;
  createdAt: string;
  updatedAt: string;
  user1: User;
  user2: User;
  messages: Message[];
};

export default function Home() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversation, setActiveConversation] = useState<Conversation | null>(null);
  const [onlineUsers, setOnlineUsers] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const socket = getSocket();

    // Listen for online users updates
    socket.on("online-users", (users: { userId: string; username: string }[]) => {
      setOnlineUsers(users.map((u) => u.userId));
    });

    socket.on("user-online", (data: { userId: string }) => {
      setOnlineUsers((prev) => {
        if (prev.includes(data.userId)) return prev;
        return [...prev, data.userId];
      });
    });

    socket.on("user-offline", (data: { userId: string }) => {
      setOnlineUsers((prev) => prev.filter((id) => id !== data.userId));
    });

    // Listen for new messages to update sidebar in real-time
    socket.on("new-message", (message: Message) => {
      // Update sidebar conversation's last message and reorder
      setConversations((prev) => {
        const updated = prev.map((conv) => {
          if (conv.id === message.conversationId) {
            return {
              ...conv,
              updatedAt: new Date().toISOString(),
              messages: [...conv.messages, message],
            };
          }
          return conv;
        });
        // Reorder by updatedAt
        return updated.sort(
          (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
        );
      });
    });

    return () => {
      socket.off("online-users");
      socket.off("user-online");
      socket.off("user-offline");
      socket.off("new-message");
    };
  }, []);

  const handleLogin = async (username: string) => {
    try {
      // Register or fetch user
      const res = await fetch("/api/messages?action=register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username }),
      });
      const data = await res.json();
      setCurrentUser(data.user);

      // Register with socket
      const socket = getSocket();
      socket.emit("register-user", {
        userId: data.user.id,
        username: data.user.username,
      });

      // Fetch conversations
      const convRes = await fetch(`/api/messages?action=conversations&userId=${data.user.id}`);
      const convData = await convRes.json();
      setConversations(convData.conversations || []);

      setLoading(false);
    } catch (error) {
      console.error("Login error:", error);
    }
  };

  const handleSelectConversation = async (conversation: Conversation) => {
    setActiveConversation(conversation);
    const socket = getSocket();
    socket.emit("join-conversation", conversation.id);

    // Fetch fresh messages
    const res = await fetch(
      `/api/messages?action=messages&conversationId=${conversation.id}`
    );
    const data = await res.json();
    setActiveConversation((prev) =>
      prev?.id === conversation.id
        ? { ...prev, messages: data.messages || [] }
        : prev
    );
  };

  const handleNewConversation = async (otherUser: User) => {
    if (!currentUser) return;

    // Check if conversation already exists
    const existing = conversations.find(
      (c) =>
        (c.user1Id === currentUser.id && c.user2Id === otherUser.id) ||
        (c.user1Id === otherUser.id && c.user2Id === currentUser.id)
    );

    if (existing) {
      handleSelectConversation(existing);
      return;
    }

    try {
      const res = await fetch("/api/messages?action=create-conversation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user1Id: currentUser.id,
          user2Id: otherUser.id,
        }),
      });
      const data = await res.json();
      setConversations((prev) => [data.conversation, ...prev]);
      handleSelectConversation(data.conversation);
    } catch (error) {
      console.error("Create conversation error:", error);
    }
  };

  const handleSendMessage = async (content: string) => {
    if (!currentUser || !activeConversation || !content.trim()) return;

    const socket = getSocket();
    socket.emit("send-message", {
      conversationId: activeConversation.id,
      senderId: currentUser.id,
      content: content.trim(),
    });
  };

  const handleStartTyping = () => {
    if (!currentUser || !activeConversation) return;
    const socket = getSocket();
    socket.emit("typing", {
      conversationId: activeConversation.id,
      userId: currentUser.id,
      username: currentUser.username,
    });
  };

  const handleStopTyping = () => {
    if (!currentUser || !activeConversation) return;
    const socket = getSocket();
    socket.emit("stop-typing", {
      conversationId: activeConversation.id,
      userId: currentUser.id,
    });
  };

  if (!currentUser) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  return (
    <div className="flex h-screen bg-[#111B21]">
      <Sidebar
        currentUser={currentUser}
        conversations={conversations}
        onlineUsers={onlineUsers}
        activeConversationId={activeConversation?.id}
        onSelectConversation={handleSelectConversation}
        onNewConversation={handleNewConversation}
      />
      <ChatWindow
        currentUser={currentUser}
        conversation={activeConversation}
        onlineUsers={onlineUsers}
        onSendMessage={handleSendMessage}
        onStartTyping={handleStartTyping}
        onStopTyping={handleStopTyping}
      />
    </div>
  );
}
