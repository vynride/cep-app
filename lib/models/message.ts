import { Schema, model, models, type InferSchemaType, type Types } from "mongoose";

const messageSchema = new Schema(
  {
    conversationId: {
      type: Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
    },
    senderId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    text: {
      type: String,
      required: false,
      trim: true,
    },
    audioUrl: {
      type: String,
      required: false,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

messageSchema.index({ conversationId: 1 });

export type MessageDocument = InferSchemaType<typeof messageSchema> & {
  conversationId: Types.ObjectId;
  senderId: Types.ObjectId;
};

export const Message = models.Message || model("Message", messageSchema);
