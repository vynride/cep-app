import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/connectDB';
import Message from '@/models/message.model';
import Conversation from '@/models/conversation.model';
import { verifyToken } from '@/lib/auth';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connectDB();

    // Get token from cookies to verify authentication
    const token = req.cookies.get('token')?.value;
    if (!token) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const decoded = verifyToken(token);
    if (!decoded) {
      return NextResponse.json(
        { error: 'Invalid token' },
        { status: 401 }
      );
    }

    const { id: conversationId } = await params;
    const userId = decoded.userId;

    // Verify user is part of this conversation
    const conversation = await Conversation.findById(conversationId).lean();
    if (!conversation) {
      return NextResponse.json(
        { error: 'Conversation not found' },
        { status: 404 }
      );
    }

    const isParticipant = conversation.participants.some(
      (p) => p.toString() === userId
    );
    if (!isParticipant) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 403 }
      );
    }

    // Get messages
    const messages = await Message.find({ conversationId })
      .populate('senderId', 'name phone')
      .sort({ createdAt: 1 })
      .lean();

    const formattedMessages = messages.map((msg) => ({
      id: msg._id.toString(),
      text: msg.text,
      createdAt: msg.createdAt,
      isSent: (msg.senderId as any)._id.toString() === userId,
      senderName: (msg.senderId as any).name,
      isRead: true,
    }));

    return NextResponse.json(
      { messages: formattedMessages },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Error fetching messages:', error);
    return NextResponse.json(
      { error: 'Failed to fetch messages' },
      { status: 500 }
    );
  }
}
