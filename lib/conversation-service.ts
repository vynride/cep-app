import mongoose, { type Types } from "mongoose";
import { Conversation } from "@/lib/models";

function buildPairKey(userA: string, userB: string) {
  return [userA.toString(), userB.toString()].sort().join(":");
}

export async function findOrCreateConversation(userId: string, contactUserId: string) {
  const pairKey = buildPairKey(userId, contactUserId);

  let conversation = await Conversation.findOne({ pairKey });

  if (!conversation) {
    try {
      conversation = await Conversation.create({
        participants: [
          new mongoose.Types.ObjectId(userId) as Types.ObjectId,
          new mongoose.Types.ObjectId(contactUserId) as Types.ObjectId,
        ],
        pairKey,
      });
      console.log("Created new conversation:", { pairKey, id: conversation._id });
    } catch (error) {
      console.error("Error creating conversation:", error);
      // If another request created it concurrently, read it back.
      conversation = await Conversation.findOne({ pairKey });
      console.log("Found existing conversation after creation error:", { pairKey, id: conversation?._id });
    }
  } else {
    console.log("Found existing conversation:", { pairKey, id: conversation._id });
  }

  return conversation;
}
