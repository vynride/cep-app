import { Schema, model, models, type InferSchemaType, type Types } from "mongoose";

const conversationSchema = new Schema(
  {
    participants: {
      type: [
        {
          type: Schema.Types.ObjectId,
          ref: "User",
          required: true,
        },
      ],
      required: true,
      validate: {
        validator: (value: Types.ObjectId[]) => value.length === 2,
        message: "Conversation participants must contain exactly 2 users.",
      },
    },
    lastMessage: {
      type: String,
      required: false,
      trim: true,
    },
    pairKey: {
      type: String,
      required: true,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

conversationSchema.index({ pairKey: 1 }, { unique: true });

export type ConversationDocument = InferSchemaType<typeof conversationSchema> & {
  participants: Types.ObjectId[];
};

export const Conversation = models.Conversation || model("Conversation", conversationSchema);
