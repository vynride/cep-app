import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/connectDB';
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

    // Get conversation with participants populated
    const conversation = await Conversation.findById(conversationId)
      .populate('participants', 'name phone')
      .lean();

    if (!conversation) {
      return NextResponse.json(
        { error: 'Conversation not found' },
        { status: 404 }
      );
    }

    // Verify user is part of this conversation
    const isParticipant = (conversation.participants as any[]).some(
      (p) => p._id.toString() === userId
    );

    if (!isParticipant) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 403 }
      );
    }

    // Get the other participant
    const otherParticipant = (conversation.participants as any[]).find(
      (p) => p._id.toString() !== userId
    );

    return NextResponse.json(
      {
        conversationId: conversation._id.toString(),
        contactName: otherParticipant?.name || 'Unknown',
        contactPhone: otherParticipant?.phone || '',
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Error fetching conversation:', error);
    return NextResponse.json(
      { error: 'Failed to fetch conversation' },
      { status: 500 }
    );
  }
}
