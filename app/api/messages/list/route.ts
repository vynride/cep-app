import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db";
import { Message } from "@/lib/models";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const conversationId = String(searchParams.get("conversationId") ?? "");

    if (!mongoose.Types.ObjectId.isValid(conversationId)) {
      return NextResponse.json(
        {
          status: "error",
          action: "list_messages",
          data: { message: "Invalid conversationId" },
        },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const messages = await Message.find({ conversationId }).sort({ createdAt: 1 }).lean();

    return NextResponse.json({
      status: "success",
      action: "list_messages",
      data: {
        messages: messages.map((item) => ({
          _id: item._id.toString(),
          conversationId: item.conversationId.toString(),
          senderId: item.senderId.toString(),
          text: item.text ?? "",
          createdAt: item.createdAt?.toISOString?.() ?? new Date().toISOString(),
        })),
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        status: "error",
        action: "list_messages",
        data: {
          message: error instanceof Error ? error.message : "Unexpected error",
        },
      },
      { status: 500 }
    );
  }
}
