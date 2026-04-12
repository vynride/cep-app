import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db";
import { findOrCreateConversation } from "@/lib/conversation-service";
import { Conversation } from "@/lib/models";
import { emitChatOpened } from "@/lib/socket-server";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const userId = String(body?.userId ?? "");
    const contactUserId = String(body?.contactUserId ?? "");

    console.log("[findOrCreate] Request:", { userId, contactUserId });

    if (!userId || !contactUserId) {
      return NextResponse.json(
        {
          status: "error",
          action: "find_or_create_conversation",
          data: { message: "userId and contactUserId are required" },
        },
        { status: 400 }
      );
    }

    if (!mongoose.Types.ObjectId.isValid(userId) || !mongoose.Types.ObjectId.isValid(contactUserId)) {
      return NextResponse.json(
        {
          status: "error",
          action: "find_or_create_conversation",
          data: { message: `Invalid userId or contactUserId` },
        },
        { status: 400 }
      );
    }

    await connectToDatabase();
    const conversation = await findOrCreateConversation(userId, contactUserId);

    if (!conversation || !conversation._id) {
      console.error("[findOrCreate] Failed to create conversation");
      return NextResponse.json(
        {
          status: "error",
          action: "find_or_create_conversation",
          data: { message: "Failed to create or retrieve conversation" },
        },
        { status: 500 }
      );
    }

    // Verify conversation was persisted
    const verifyConv = await Conversation.findById(conversation._id);
    if (!verifyConv) {
      console.error("[findOrCreate] Verification failed:", { id: conversation._id.toString() });
      return NextResponse.json(
        {
          status: "error",
          action: "find_or_create_conversation",
          data: { message: "Conversation verification failed" },
        },
        { status: 500 }
      );
    }

    const conversationId = conversation._id.toString();
    console.log("[findOrCreate] Success:", { conversationId });

    // Emit socket event to notify frontend
    emitChatOpened({ conversationId, userId: userId.toString() });

    return NextResponse.json({
      status: "success",
      action: "find_or_create_conversation",
      data: {
        conversationId,
        conversation: {
          _id: conversationId,
          participants: conversation.participants.map(p => p.toString()),
          pairKey: conversation.pairKey,
        },
      },
    });
  } catch (error) {
    console.error("[findOrCreate] Error:", error);
    return NextResponse.json(
      {
        status: "error",
        action: "find_or_create_conversation",
        data: {
          message: error instanceof Error ? error.message : "Unexpected error",
        },
      },
      { status: 500 }
    );
  }
}
