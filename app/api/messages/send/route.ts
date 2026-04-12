import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db";
import { Conversation, Message } from "@/lib/models";
import { emitReceiveMessage } from "@/lib/socket-server";

const RETRY_DELAY = 500; // ms
const RETRY_COUNT = 2;

async function findConversationWithRetry(conversationId: string, attempt = 0): Promise<any> {
  let conversation = await Conversation.findById(conversationId);
  
  if (!conversation && attempt < RETRY_COUNT) {
    console.log(`[send_message] Retry ${attempt + 1}/${RETRY_COUNT}: Conversation not found, retrying...`);
    await new Promise(resolve => setTimeout(resolve, RETRY_DELAY));
    return findConversationWithRetry(conversationId, attempt + 1);
  }
  
  return conversation;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const conversationId = String(body?.conversationId ?? "");
    const text = String(body?.text ?? "").trim();
    const senderId = String(body?.senderId ?? "");

    console.log("[send_message] Request:", { conversationId, textLength: text.length, senderId });

    if (!conversationId || !text) {
      return NextResponse.json(
        {
          status: "error",
          action: "send_message",
          data: { message: "conversationId and text are required" },
        },
        { status: 400 }
      );
    }

    if (!mongoose.Types.ObjectId.isValid(conversationId)) {
      console.error("[send_message] Invalid conversationId:", conversationId);
      return NextResponse.json(
        {
          status: "error",
          action: "send_message",
          data: { message: `Invalid conversationId: ${conversationId}` },
        },
        { status: 400 }
      );
    }

    await connectToDatabase();

    // Find conversation with retry logic to handle race conditions
    const conversation = await findConversationWithRetry(conversationId);

    if (!conversation) {
      console.error("[send_message] Conversation not found after retries:", conversationId);
      // Log all conversations for debugging
      const allConvs = await Conversation.find().select("_id pairKey participants").limit(10);
      console.error("[send_message] Available conversations:", allConvs.map(c => ({
        id: c._id.toString(),
        pairKey: c.pairKey,
      })));
      return NextResponse.json(
        {
          status: "error",
          action: "send_message",
          data: { message: "Conversation not found" },
        },
        { status: 404 }
      );
    }

    console.log("[send_message] Found conversation:", conversationId);

    // Determine sender ID
    let finalSenderId = senderId;
    if (!finalSenderId || !mongoose.Types.ObjectId.isValid(finalSenderId)) {
      finalSenderId = conversation.participants[0]?.toString();
    }

    if (!finalSenderId || !mongoose.Types.ObjectId.isValid(finalSenderId)) {
      return NextResponse.json(
        {
          status: "error",
          action: "send_message",
          data: { message: "Invalid or missing senderId" },
        },
        { status: 400 }
      );
    }

    // Create message
    const now = new Date();
    const message = await Message.create({
      conversationId: new mongoose.Types.ObjectId(conversationId),
      senderId: new mongoose.Types.ObjectId(finalSenderId),
      text,
      createdAt: now,
      updatedAt: now,
    });

    console.log("[send_message] Created message:", message._id.toString());

    // Update conversation's lastMessage
    conversation.lastMessage = text;
    await conversation.save();

    // Prepare payload for socket emission
    const payload = {
      _id: message._id.toString(),
      text: message.text ?? "",
      senderId: message.senderId.toString(),
      conversationId: message.conversationId.toString(),
      createdAt: message.createdAt.toISOString(),
    };

    console.log("[send_message] About to emit via socket:", payload);
    emitReceiveMessage(payload);
    console.log("[send_message] Socket emit complete");

    return NextResponse.json({
      status: "success",
      action: "send_message",
      data: {
        message: payload,
      },
    });
  } catch (error) {
    console.error("[send_message] Error:", error);
    return NextResponse.json(
      {
        status: "error",
        action: "send_message",
        data: {
          message: error instanceof Error ? error.message : "Unexpected error",
        },
      },
      { status: 500 }
    );
  }
}
