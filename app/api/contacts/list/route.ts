import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db";
import { Contact } from "@/lib/models";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = String(searchParams.get("userId") ?? "");

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return NextResponse.json(
        {
          status: "error",
          action: "list_contacts",
          data: { message: "Invalid userId" },
        },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const contacts = await Contact.find({ ownerId: userId })
      .populate("contactUserId", "name phone")
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({
      status: "success",
      action: "list_contacts",
      data: {
        contacts: contacts
          .map((item) => {
            const user = item.contactUserId as { _id: mongoose.Types.ObjectId; name?: string; phone?: string };
            if (!user?._id) return null;
            if (!user.name && !user.phone) return null;

            return {
              _id: item._id.toString(),
              contactUserId: user._id.toString(),
              conversationId: item.conversationId?.toString(),
              name: user.name ?? "Unknown",
              phone: user.phone ?? "",
            };
          })
          .filter(Boolean),
      },
    });
  } catch (error) {
    return NextResponse.json(
      {
        status: "error",
        action: "list_contacts",
        data: {
          message: error instanceof Error ? error.message : "Unexpected error",
        },
      },
      { status: 500 }
    );
  }
}
