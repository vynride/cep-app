import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { User, Contact, Conversation, Message } from "@/lib/models";

export async function POST(req: NextRequest) {
  try {
    console.log("🌱 Starting database seed...");

    // Connect with extended timeout
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.MONGODB_URI || "mongodb://localhost:27017/voicebridge", {
        serverSelectionTimeoutMS: 30000,
        socketTimeoutMS: 30000,
      });
    }

    // Create 5 users
    const users = await User.create([
      {
        name: "Alice Johnson",
        phone: "+1-555-0001",
        passwordHash: "hash_alice_123",
      },
      {
        name: "Bob Smith",
        phone: "+1-555-0002",
        passwordHash: "hash_bob_456",
      },
      {
        name: "Carol Williams",
        phone: "+1-555-0003",
        passwordHash: "hash_carol_789",
      },
      {
        name: "David Brown",
        phone: "+1-555-0004",
        passwordHash: "hash_david_012",
      },
      {
        name: "Emma Davis",
        phone: "+1-555-0005",
        passwordHash: "hash_emma_345",
      },
    ]);

    console.log(`✅ Created 5 users`);

    const [alice, bob, carol, david, emma] = users;

    // Create contacts
    const contacts = await Contact.create([
      // Alice's contacts
      { ownerId: alice._id, contactUserId: bob._id },
      { ownerId: alice._id, contactUserId: carol._id },
      { ownerId: alice._id, contactUserId: david._id },
      // Bob's contacts
      { ownerId: bob._id, contactUserId: alice._id },
      { ownerId: bob._id, contactUserId: carol._id },
      { ownerId: bob._id, contactUserId: emma._id },
      // Carol's contacts
      { ownerId: carol._id, contactUserId: alice._id },
      { ownerId: carol._id, contactUserId: bob._id },
      { ownerId: carol._id, contactUserId: david._id },
      { ownerId: carol._id, contactUserId: emma._id },
      // David's contacts
      { ownerId: david._id, contactUserId: alice._id },
      { ownerId: david._id, contactUserId: carol._id },
      { ownerId: david._id, contactUserId: emma._id },
      // Emma's contacts
      { ownerId: emma._id, contactUserId: bob._id },
      { ownerId: emma._id, contactUserId: carol._id },
      { ownerId: emma._id, contactUserId: david._id },
    ]);

    console.log(`✅ Created ${contacts.length} contacts`);

    // Helper function to build pairKey
    function buildPairKey(userA: mongoose.Types.ObjectId, userB: mongoose.Types.ObjectId) {
      return [userA.toString(), userB.toString()].sort().join(":");
    }

    // Create conversations
    const conversations = await Conversation.create([
      {
        participants: [alice._id, bob._id],
        pairKey: buildPairKey(alice._id, bob._id),
        lastMessage: "See you later!",
      },
      {
        participants: [alice._id, carol._id],
        pairKey: buildPairKey(alice._id, carol._id),
        lastMessage: "Looking forward to it!",
      },
      {
        participants: [alice._id, david._id],
        pairKey: buildPairKey(alice._id, david._id),
        lastMessage: "Great work today!",
      },
      {
        participants: [bob._id, carol._id],
        pairKey: buildPairKey(bob._id, carol._id),
        lastMessage: "How was your day?",
      },
      {
        participants: [bob._id, emma._id],
        pairKey: buildPairKey(bob._id, emma._id),
        lastMessage: "Let's catch up soon",
      },
      {
        participants: [carol._id, david._id],
        pairKey: buildPairKey(carol._id, david._id),
        lastMessage: "Thanks for your help!",
      },
      {
        participants: [carol._id, emma._id],
        pairKey: buildPairKey(carol._id, emma._id),
        lastMessage: "Sounds perfect!",
      },
      {
        participants: [david._id, emma._id],
        pairKey: buildPairKey(david._id, emma._id),
        lastMessage: "Talk tomorrow?",
      },
    ]);

    console.log(`✅ Created ${conversations.length} conversations`);

    // Create messages
    const messages = await Message.create([
      // Alice & Bob
      { conversationId: conversations[0]._id, senderId: alice._id, text: "Hey Bob! How are you doing?" },
      { conversationId: conversations[0]._id, senderId: bob._id, text: "Hi Alice! I'm doing great, thanks for asking!" },
      { conversationId: conversations[0]._id, senderId: alice._id, text: "That's awesome! Want to grab coffee later?" },
      { conversationId: conversations[0]._id, senderId: bob._id, text: "Sure, sounds good! How about 3 PM?" },
      { conversationId: conversations[0]._id, senderId: alice._id, text: "See you later!" },
      // Alice & Carol
      { conversationId: conversations[1]._id, senderId: carol._id, text: "Hi Alice! Did you finish the project?" },
      { conversationId: conversations[1]._id, senderId: alice._id, text: "Almost done! Just reviewing the details" },
      { conversationId: conversations[1]._id, senderId: carol._id, text: "Great! Let's review it tomorrow" },
      { conversationId: conversations[1]._id, senderId: alice._id, text: "Looking forward to it!" },
      // Alice & David
      { conversationId: conversations[2]._id, senderId: david._id, text: "Good morning Alice!" },
      { conversationId: conversations[2]._id, senderId: alice._id, text: "Good morning! How's everything?" },
      { conversationId: conversations[2]._id, senderId: david._id, text: "Everything is good. You did amazing work on that task" },
      { conversationId: conversations[2]._id, senderId: alice._id, text: "Great work today!" },
      // Bob & Carol
      { conversationId: conversations[3]._id, senderId: bob._id, text: "Hey Carol! How are you?" },
      { conversationId: conversations[3]._id, senderId: carol._id, text: "I'm good! Had a busy day though" },
      { conversationId: conversations[3]._id, senderId: bob._id, text: "How was your day?" },
      // Bob & Emma
      { conversationId: conversations[4]._id, senderId: emma._id, text: "Hi Bob! Long time no talk" },
      { conversationId: conversations[4]._id, senderId: bob._id, text: "Emma! I know, we should catch up!" },
      { conversationId: conversations[4]._id, senderId: emma._id, text: "Definitely! How about this weekend?" },
      { conversationId: conversations[4]._id, senderId: bob._id, text: "Let's catch up soon" },
      // Carol & David
      { conversationId: conversations[5]._id, senderId: carol._id, text: "David, I needed your input on something" },
      { conversationId: conversations[5]._id, senderId: david._id, text: "Sure, what do you need?" },
      { conversationId: conversations[5]._id, senderId: carol._id, text: "Can you review the proposal?" },
      { conversationId: conversations[5]._id, senderId: david._id, text: "Of course! Thanks for your help!" },
      // Carol & Emma
      { conversationId: conversations[6]._id, senderId: emma._id, text: "Carol! I have great news!" },
      { conversationId: conversations[6]._id, senderId: carol._id, text: "What is it? Tell me!" },
      { conversationId: conversations[6]._id, senderId: emma._id, text: "I got the promotion!" },
      { conversationId: conversations[6]._id, senderId: carol._id, text: "Sounds perfect!" },
      // David & Emma
      { conversationId: conversations[7]._id, senderId: david._id, text: "Emma, are you free tomorrow?" },
      { conversationId: conversations[7]._id, senderId: emma._id, text: "I think so, why?" },
      { conversationId: conversations[7]._id, senderId: david._id, text: "Want to discuss the new project?" },
      { conversationId: conversations[7]._id, senderId: emma._id, text: "Talk tomorrow?" },
    ]);

    console.log(`✅ Created ${messages.length} messages`);

    return NextResponse.json(
      {
        success: true,
        summary: {
          users: users.length,
          contacts: contacts.length,
          conversations: conversations.length,
          messages: messages.length,
          userIds: users.map((user: any) => ({
            name: user.name,
            phone: user.phone,
            id: user._id,
          })),
        },
      },
      { status: 200 }
    );
  } catch (error: any) {
    console.error("❌ Error seeding database:", error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || "Failed to seed database",
      },
      { status: 500 }
    );
  }
}
