import { NextResponse } from "next/server";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db";
import { findOrCreateConversation } from "@/lib/conversation-service";
import { Contact, Message, User, Conversation } from "@/lib/models";
import { clearVoiceSession, getVoiceSession, setVoiceSession } from "@/lib/voice-session-store";
import { emitReceiveMessage } from "@/lib/socket-server";

function normalizePhone(phone: string) {
  return phone.replace(/[^\d+]/g, "");
}

function buildSuccess(action: string, data: Record<string, unknown>) {
  return NextResponse.json({ status: "success", action, data });
}

function buildError(action: string, message: string, status = 400) {
  return NextResponse.json({ status: "error", action, data: { message } }, { status });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const userId = String(body?.userId ?? "");
    const rawCommandText = String(body?.commandText ?? "").trim();
    const normalizedText = rawCommandText.toLowerCase();
    const activeConversationIdFromBody = String(body?.activeConversationId ?? "").trim();

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return buildError("voice_command", "Invalid userId", 400);
    }

    if (!rawCommandText) {
      return buildError("voice_command", "commandText is required", 400);
    }

    await connectToDatabase();

    const session = getVoiceSession(userId);

    if (session?.state === "awaiting_number") {
      const normalizedPhone = normalizePhone(rawCommandText);
      const foundUser = await User.findOne({ phone: normalizedPhone }).lean();

      if (!foundUser?._id) {
        return buildSuccess("save_contact", {
          state: "awaiting_number",
          pendingName: session.pendingContactName,
          message: "user not found",
        });
      }

      const alreadyExists = await Contact.findOne({
        ownerId: userId,
        contactUserId: foundUser._id,
      }).lean();

      if (alreadyExists) {
        clearVoiceSession(userId);
        return buildSuccess("save_contact", {
          state: "completed",
          message: "Contact already exists",
          contactId: alreadyExists._id.toString(),
        });
      }

      const created = await Contact.create({
        ownerId: userId,
        contactUserId: foundUser._id,
      });

      clearVoiceSession(userId);

      return buildSuccess("save_contact", {
        state: "completed",
        message: "Contact created successfully",
        contact: {
          _id: created._id.toString(),
          name: session.pendingContactName ?? foundUser.name,
          phone: foundUser.phone,
          contactUserId: foundUser._id.toString(),
        },
      });
    }

    if (normalizedText.startsWith("open chat ")) {
      const contactName = rawCommandText.slice("open chat ".length).trim();
      if (!contactName) {
        return buildError("open_chat", "Please provide contact name", 400);
      }

      const users = await User.find(
        {
          name: {
            $regex: `^${contactName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
            $options: "i",
          },
        },
        { _id: 1, name: 1 }
      ).lean();

      if (!users.length) {
        return buildError("open_chat", "Contact not found", 404);
      }

      const matchingContact = await Contact.findOne({
        ownerId: userId,
        contactUserId: { $in: users.map((u) => u._id) },
      }).lean();

      if (!matchingContact) {
        return buildError("open_chat", "Contact not found", 404);
      }

      const conversation = await findOrCreateConversation(userId, matchingContact.contactUserId.toString());

      setVoiceSession(userId, {
        state: "idle",
        activeConversationId: conversation?._id?.toString(),
      });

      return buildSuccess("open_chat", {
        conversationId: conversation?._id?.toString(),
      });
    }

    if (normalizedText.startsWith("save contact ")) {
      const contactName = rawCommandText.slice("save contact ".length).trim();
      if (!contactName) {
        return buildError("save_contact", "Please provide contact name", 400);
      }

      setVoiceSession(userId, {
        state: "awaiting_number",
        pendingContactName: contactName,
      });

      return buildSuccess("save_contact", {
        state: "awaiting_number",
        pendingName: contactName,
        message: "Please provide phone number",
      });
    }

    if (normalizedText.startsWith("send ")) {
      const messageText = rawCommandText.slice("send ".length).trim();
      const sessionConversationId = session?.activeConversationId;
      const activeConversationId = activeConversationIdFromBody || sessionConversationId;

      if (!activeConversationId) {
        return buildError("send_message", "please open a chat first", 400);
      }

      if (!mongoose.Types.ObjectId.isValid(activeConversationId)) {
        return buildError("send_message", "Invalid activeConversationId", 400);
      }

      if (!messageText) {
        return buildError("send_message", "Message text is required", 400);
      }

      const conversation = await Conversation.findById(activeConversationId).lean();
      if (!conversation?._id) {
        return buildError("send_message", "Conversation not found", 404);
      }

      const message = await Message.create({
        conversationId: activeConversationId,
        senderId: userId,
        text: messageText,
      });

      await Conversation.findByIdAndUpdate(activeConversationId, {
        $set: { lastMessage: messageText },
      });

      const payload = {
        _id: message._id.toString(),
        text: message.text ?? "",
        senderId: message.senderId.toString(),
        conversationId: message.conversationId.toString(),
        createdAt: message.createdAt.toISOString(),
      };

      emitReceiveMessage(payload);

      return buildSuccess("send_message", {
        message: payload,
      });
    }

    return buildError("voice_command", "Unsupported command", 400);
  } catch (error) {
    return buildError("voice_command", error instanceof Error ? error.message : "Unexpected error", 500);
  }
}
