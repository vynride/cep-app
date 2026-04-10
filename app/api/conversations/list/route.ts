import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/connectDB';
import Conversation from '@/models/conversation.model';
import Message from '@/models/message.model';
import Contact from '@/models/contact.model';
import User from '@/models/user.model';
import { verifyToken } from '@/lib/auth';

export async function GET(req: NextRequest) {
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

    const userId = decoded.userId;

    // Get all conversations for the user
    const conversations = await Conversation.find({ participants: userId })
      .populate('participants', 'name phone')
      .lean();

    // Build conversation list with last message info
    const conversationList = await Promise.all(
      conversations.map(async (conv) => {
        // Get the other participant
        const otherParticipant = (conv.participants as any[]).find(
          (p) => p._id.toString() !== userId
        );

        if (!otherParticipant) return null;

        // Get last message
        const lastMessage = await Message.findOne({
          conversationId: conv._id,
        })
          .sort({ createdAt: -1 })
          .select('text senderId createdAt')
          .lean();

        // Check if this person is in user's contacts
        const contact = await Contact.findOne({
          ownerId: userId,
          contactUserId: otherParticipant._id,
        }).lean();

        // Use nickname if available, otherwise use actual name, fallback to phone
        const displayName = contact?.name || otherParticipant.name || otherParticipant.phone;

        return {
          id: conv._id.toString(),
          contactName: displayName,
          contactUserId: otherParticipant._id.toString(),
          userPhone: otherParticipant.phone,
          userName: otherParticipant.name,
          lastMessage: lastMessage?.text || 'No messages yet',
          timestamp: lastMessage?.createdAt || conv.updatedAt || new Date(),
          unreadCount: 0, // Can be implemented with actual unread logic
          isContact: !!contact,
        };
      })
    );

    // Filter out null entries and sort by timestamp
    const validConversations = conversationList
      .filter((c) => c !== null)
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    return NextResponse.json(
      { conversations: validConversations },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Error fetching conversations:', error);
    return NextResponse.json(
      { error: 'Failed to fetch conversations' },
      { status: 500 }
    );
  }
}
