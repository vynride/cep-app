import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { Conversation, Contact } from "@/lib/models";

export async function GET(req: NextRequest) {
  try {
    await connectToDatabase();
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get("userId");

    if (!userId) {
      return NextResponse.json(
        { error: "userId is required" },
        { status: 400 }
      );
    }

    // Get all conversations where user is a participant
    const conversations = await Conversation.find({
      participants: userId,
    })
      .populate({
        path: "participants",
        select: "name phone",
      })
      .sort({ updatedAt: -1 })
      .lean();

    // Transform to include participant names and filter out current user
    const formattedConversations = conversations.map((conv: any) => {
      const otherParticipants = conv.participants.filter(
        (p: any) => p._id.toString() !== userId
      );

      return {
        ...conv,
        id: conv._id,
        participantNames: otherParticipants.map((p: any) => p.name).join(", "),
        otherParticipants,
      };
    });

    return NextResponse.json(
      {
        success: true,
        conversations: formattedConversations,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Error fetching conversations:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch conversations" },
      { status: 500 }
    );
  }
}
