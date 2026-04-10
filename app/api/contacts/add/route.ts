import { NextRequest, NextResponse } from 'next/server';
import connectDB from '@/lib/connectDB';
import User from '@/models/user.model';
import Contact from '@/models/contact.model';
import { verifyToken, normalizePhoneNumber } from '@/lib/auth';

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

    const { ownerId, phone, name } = await req.json();

    // Validate input
    if (!ownerId || !phone) {
      return NextResponse.json(
        { error: 'ownerId and phone are required' },
        { status: 400 }
      );
    }

    // Find user by phone
    const normalizedPhone = normalizePhoneNumber(phone);
    const contactUser = await User.findOne({ phone: normalizedPhone });
    if (!contactUser) {
      return NextResponse.json(
        { error: 'User with this phone number not found' },
        { status: 404 }
      );
    }

    // Prevent adding self as contact
    if (contactUser._id.toString() === ownerId) {
      return NextResponse.json(
        { error: 'Cannot add yourself as a contact' },
        { status: 400 }
      );
    }

    // Check if contact already exists
    const existingContact = await Contact.findOne({
      ownerId,
      contactUserId: contactUser._id,
    });

    if (existingContact) {
      return NextResponse.json(
        { error: 'This contact already exists' },
        { status: 409 }
      );
    }

    // Create new contact
    const newContact = new Contact({
      ownerId,
      contactUserId: contactUser._id,
      name: name?.trim() || null,
    });

    await newContact.save();

    return NextResponse.json(
      {
        message: 'Contact added successfully',
        contact: {
          id: newContact._id,
          name: newContact.name,
          contactName: contactUser.name,
          contactPhone: contactUser.phone,
        },
      },
      { status: 201 }
    );
  } catch (error: any) {
    console.error('Error adding contact:', error);
    return NextResponse.json(
      { error: 'Failed to add contact' },
      { status: 500 }
    );
  }
}
