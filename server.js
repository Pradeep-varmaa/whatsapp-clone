const { createServer } = require("http");
const { Server } = require("socket.io");
const { PrismaClient } = require("@prisma/client");
const next = require("next");

const dev = process.env.NODE_ENV !== "production";
const app = next({ dev, dir: __dirname });
const handle = app.getRequestHandler();

const prisma = new PrismaClient();

app.prepare().then(() => {
  const httpServer = createServer((req, res) => {
    handle(req, res);
  });

  const io = new Server(httpServer, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
  });

  // Track online users: socketId -> { userId, username }
  const onlineUsers = new Map();

  io.on("connection", (socket) => {
    console.log(`🟢 User connected: ${socket.id}`);

    // User registers with their username when they join
    socket.on("register-user", async ({ userId, username }) => {
      onlineUsers.set(socket.id, { userId, username });

      // Update user as online
      await prisma.user.update({
        where: { id: userId },
        data: { online: true },
      });

      // Broadcast online status to all connected clients
      socket.broadcast.emit("user-online", { userId, username });

      // Send current online users to the newly connected user
      const onlineUserIds = Array.from(onlineUsers.values()).map((u) => ({
        userId: u.userId,
        username: u.username,
      }));
      socket.emit("online-users", onlineUserIds);
    });

    // Handle joining a conversation room
    socket.on("join-conversation", (conversationId) => {
      socket.join(conversationId);
      console.log(`  → Joined room: ${conversationId}`);
    });

    // Handle sending a message
    socket.on("send-message", async (data) => {
      const { conversationId, senderId, content } = data;

      try {
        // Save message to database
        const message = await prisma.message.create({
          data: {
            content,
            senderId,
            conversationId,
          },
          include: {
            sender: {
              select: { id: true, username: true, avatar: true },
            },
          },
        });

        // Update conversation's updatedAt
        await prisma.conversation.update({
          where: { id: conversationId },
          data: { updatedAt: new Date() },
        });

        // Emit to all clients in the conversation room
        io.to(conversationId).emit("new-message", message);
      } catch (error) {
        console.error("Error saving message:", error);
        socket.emit("message-error", { error: "Failed to send message" });
      }
    });

    // Handle typing indicator
    socket.on("typing", ({ conversationId, userId, username }) => {
      socket.to(conversationId).emit("user-typing", { userId, username });
    });

    socket.on("stop-typing", ({ conversationId, userId }) => {
      socket.to(conversationId).emit("user-stop-typing", { userId });
    });

    // Handle disconnection
    socket.on("disconnect", async () => {
      const user = onlineUsers.get(socket.id);
      if (user) {
        // Update user as offline
        await prisma.user.update({
          where: { id: user.userId },
          data: { online: false },
        });

        // Broadcast offline status
        socket.broadcast.emit("user-offline", {
          userId: user.userId,
          username: user.username,
        });

        onlineUsers.delete(socket.id);
        console.log(`🔴 User disconnected: ${user.username}`);
      }
    });
  });

  const PORT = process.env.PORT || 3000;
  httpServer.listen(PORT, () => {
    console.log(`🚀 Server ready on http://localhost:${PORT}`);
  });
});
