import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/connectDB';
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

    const { contactUserId } = await req.json();
    const userId = decoded.userId;

    // Validate input
    if (!contactUserId) {
      return NextResponse.json(
        { error: 'contactUserId is required' },
        { status: 400 }
      );
    }

    if (userId === contactUserId) {
      return NextResponse.json(
        { error: 'Cannot create conversation with yourself' },
        { status: 400 }
      );
    }

    // Check if conversation already exists
    const existingConversation = await Conversation.findOne({
      participants: { $all: [userId, contactUserId] },
    });

    if (existingConversation) {
      return NextResponse.json(
        {
          conversationId: existingConversation._id.toString(),
          created: false,
        },
        { status: 200 }
      );
    }

    // Create new conversation
    const newConversation = new Conversation({
      participants: [userId, contactUserId],
    });

    await newConversation.save();

    return NextResponse.json(
      {
        conversationId: newConversation._id.toString(),
        created: true,
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('Error finding or creating conversation:', error);
    return NextResponse.json(
      { error: 'Failed to find or create conversation' },
      { status: 500 }
    );
  }
}
