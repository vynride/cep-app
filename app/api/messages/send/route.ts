import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/connectDB';
import Message from '@/models/message.model';
import Conversation from '@/models/conversation.model';
import { verifyToken } from '@/lib/auth';

export async function POST(req: NextRequest) {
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

    const { conversationId, text } = await req.json();
    const senderId = decoded.userId;

    // Validate input
    if (!conversationId || !text) {
      return NextResponse.json(
        { error: 'conversationId and text are required' },
        { status: 400 }
      );
    }

    // Verify conversation exists and user is a participant
    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return NextResponse.json(
        { error: 'Conversation not found' },
        { status: 404 }
      );
    }

    const isParticipant = conversation.participants.some(
      (p) => p.toString() === senderId
    );
    if (!isParticipant) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 403 }
      );
    }

    // Create new message
    const newMessage = new Message({
      conversationId,
      senderId,
      text: text.trim(),
    });

    await newMessage.save();

    // Populate sender info for response
    await newMessage.populate('senderId', 'name phone');

    return NextResponse.json(
      {
        message: {
          id: newMessage._id.toString(),
          conversationId: newMessage.conversationId.toString(),
          senderId: newMessage.senderId._id?.toString(),
          senderName: (newMessage.senderId as any).name,
          text: newMessage.text,
          createdAt: newMessage.createdAt,
        },
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('Error sending message:', error);
    return NextResponse.json(
      { error: 'Failed to send message' },
      { status: 500 }
    );
  }
}
