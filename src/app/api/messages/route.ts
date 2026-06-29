import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const action = searchParams.get("action");

  try {
    if (action === "users") {
      // Get all users
      const users = await prisma.user.findMany({
        select: { id: true, username: true, avatar: true, online: true },
      });
      return NextResponse.json({ users });
    }

    if (action === "conversations") {
      const userId = searchParams.get("userId");
      if (!userId) {
        return NextResponse.json({ error: "userId is required" }, { status: 400 });
      }

      const conversations = await prisma.conversation.findMany({
        where: {
          OR: [{ user1Id: userId }, { user2Id: userId }],
        },
        include: {
          user1: {
            select: { id: true, username: true, avatar: true, online: true },
          },
          user2: {
            select: { id: true, username: true, avatar: true, online: true },
          },
          messages: {
            orderBy: { createdAt: "asc" },
            include: {
              sender: {
                select: { id: true, username: true, avatar: true },
              },
            },
          },
        },
        orderBy: { updatedAt: "desc" },
      });

      return NextResponse.json({ conversations });
    }

    if (action === "messages") {
      const conversationId = searchParams.get("conversationId");
      if (!conversationId) {
        return NextResponse.json({ error: "conversationId is required" }, { status: 400 });
      }

      const messages = await prisma.message.findMany({
        where: { conversationId },
        orderBy: { createdAt: "asc" },
        include: {
          sender: {
            select: { id: true, username: true, avatar: true },
          },
        },
      });

      return NextResponse.json({ messages });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("API error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const action = searchParams.get("action");
  const body = await req.json();

  try {
    if (action === "register") {
      const { username } = body;
      if (!username) {
        return NextResponse.json({ error: "username is required" }, { status: 400 });
      }

      // Check if user exists, create if not
      let user = await prisma.user.findUnique({
        where: { username },
      });

      if (!user) {
        user = await prisma.user.create({
          data: { username },
        });
      }

      // Extract only serializable fields
      return NextResponse.json({
        user: {
          id: user.id,
          username: user.username,
          avatar: user.avatar,
          online: user.online,
        },
      });
    }

    if (action === "create-conversation") {
      const { user1Id, user2Id } = body;
      if (!user1Id || !user2Id) {
        return NextResponse.json({ error: "user1Id and user2Id are required" }, { status: 400 });
      }

      // Check if conversation already exists
      const existing = await prisma.conversation.findFirst({
        where: {
          OR: [
            { user1Id, user2Id },
            { user1Id: user2Id, user2Id: user1Id },
          ],
        },
        include: {
          user1: { select: { id: true, username: true, avatar: true, online: true } },
          user2: { select: { id: true, username: true, avatar: true, online: true } },
          messages: {
            orderBy: { createdAt: "asc" },
            include: {
              sender: { select: { id: true, username: true, avatar: true } },
            },
          },
        },
      });

      if (existing) {
        return NextResponse.json({ conversation: existing });
      }

      const conversation = await prisma.conversation.create({
        data: { user1Id, user2Id },
        include: {
          user1: { select: { id: true, username: true, avatar: true, online: true } },
          user2: { select: { id: true, username: true, avatar: true, online: true } },
          messages: {
            orderBy: { createdAt: "asc" },
            include: {
              sender: { select: { id: true, username: true, avatar: true } },
            },
          },
        },
      });

      return NextResponse.json({ conversation });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("API error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
