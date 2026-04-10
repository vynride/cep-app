import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/connectDB';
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

    // Get all contacts for the user
    const contacts = await Contact.find({ ownerId: decoded.userId })
      .populate('contactUserId', 'name phone')
      .sort({ createdAt: -1 });

    const formattedContacts = contacts.map((contact) => ({
      id: contact._id.toString(),
      contactUserId: contact.contactUserId._id.toString(),
      name: contact.name || (contact.contactUserId as any).name,
      phone: (contact.contactUserId as any).phone,
      nickname: contact.name,
    }));

    return NextResponse.json(
      { contacts: formattedContacts },
      { status: 200 }
    );
  } catch (error: any) {
    console.error('Error fetching contacts:', error);
    return NextResponse.json(
      { error: 'Failed to fetch contacts' },
      { status: 500 }
    );
  }
}
