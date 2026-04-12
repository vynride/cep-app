import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { Message } from "@/lib/models";

export async function GET(req: NextRequest) {
  try {
    await connectToDatabase();
    const { searchParams } = new URL(req.url);
    const conversationId = searchParams.get("conversationId");

    if (!conversationId) {
      return NextResponse.json(
        { error: "conversationId is required" },
        { status: 400 }
      );
    }

    // Fetch all messages for the conversation, sorted by creation date
    const messages = await Message.find({
      conversationId,
    })
      .populate({
        path: "senderId",
        select: "name phone",
      })
      .sort({ createdAt: 1 })
      .lean();

    const formattedMessages = messages.map((msg: any) => ({
      id: msg._id.toString(),
      text: msg.text,
      conversationId: msg.conversationId.toString(),
      senderId: msg.senderId?._id?.toString() || msg.senderId,
      senderName: msg.senderId?.name || "Unknown",
      createdAt: msg.createdAt,
    }));

    return NextResponse.json(
      {
        success: true,
        messages: formattedMessages,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Error fetching messages:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch messages" },
      { status: 500 }
    );
  }
}
