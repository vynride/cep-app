import { NextRequest, NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/db";
import { Contact, User } from "@/lib/models";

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

    // Get all contacts for the user
    const contacts = await Contact.find({
      ownerId: userId,
    })
      .populate({
        path: "contactUserId",
        select: "_id name phone",
      })
      .sort({ createdAt: -1 })
      .lean();

    // Format contacts
    const formattedContacts = contacts.map((contact: any) => ({
      ...contact,
      id: contact._id.toString(),
      contactName: contact.contactUserId?.name || "Unknown",
      contactPhone: contact.contactUserId?.phone || "N/A",
      contactUserId: contact.contactUserId?._id?.toString() || contact.contactUserId?.toString(),
    }));

    return NextResponse.json(
      {
        success: true,
        contacts: formattedContacts,
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("Error fetching contacts:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch contacts" },
      { status: 500 }
    );
  }
}
