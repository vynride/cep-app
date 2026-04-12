import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db";
import { Contact, User, Conversation } from "@/lib/models";

function normalizePhone(phone: string) {
  return phone.replace(/[^\d+]/g, "");
}

function buildSuccess(data: Record<string, unknown>) {
  return NextResponse.json({ status: "success", data });
}

function buildError(message: string, status = 400) {
  return NextResponse.json({ status: "error", data: { message } }, { status });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const userId = String(body?.userId ?? "").trim();
    const name = String(body?.name ?? "").trim();
    const phone = String(body?.phone ?? "").trim();

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return buildError("Invalid userId", 400);
    }

    if (!name) {
      return buildError("Name is required", 400);
    }

    if (!phone) {
      return buildError("Phone number is required", 400);
    }

    await connectToDatabase();

    const normalizedPhone = normalizePhone(phone);
    const foundUser = await User.findOne({ phone: normalizedPhone }).lean();

    if (!foundUser?._id) {
      return buildError("User not found with this phone number", 404);
    }

    // Prevent self-contact
    if (foundUser._id.toString() === userId) {
      return buildError("Cannot add yourself as a contact", 400);
    }

    // Check for duplicate
    const alreadyExists = await Contact.findOne({
      ownerId: userId,
      contactUserId: foundUser._id,
    }).lean();

    if (alreadyExists) {
      return buildSuccess({
        message: "Contact already exists",
        contactId: alreadyExists._id.toString(),
        conversationId: alreadyExists.conversationId?.toString(),
      });
    }

    // Create conversation between the two users
    const userObjectId = new mongoose.Types.ObjectId(userId);
    const pairKey = [userObjectId.toString(), foundUser._id.toString()].sort().join(":");
    
    let conversation = await Conversation.findOne({ pairKey });

    if (!conversation) {
      conversation = await Conversation.create({
        participants: [userObjectId, foundUser._id],
        pairKey,
      });
      console.log("Conversation created:", { id: conversation._id.toString(), pairKey });
    }

    // Create contact with conversationId
    const created = await Contact.create({
      ownerId: userId,
      contactUserId: foundUser._id,
      conversationId: conversation._id,
    });

    return buildSuccess({
      message: "Contact created successfully",
      contact: {
        _id: created._id.toString(),
        name: foundUser.name,
        phone: foundUser.phone,
        contactUserId: foundUser._id.toString(),
        conversationId: conversation._id.toString(),
      },
    });
  } catch (error) {
    return buildError(error instanceof Error ? error.message : "Unexpected error", 500);
  }
}
