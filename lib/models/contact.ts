import { Schema, model, models, type InferSchemaType, type Types } from "mongoose";

const contactSchema = new Schema(
  {
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    contactUserId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    conversationId: {
      type: Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

contactSchema.index({ ownerId: 1, contactUserId: 1 }, { unique: true });

export type ContactDocument = InferSchemaType<typeof contactSchema> & {
  ownerId: Types.ObjectId;
  contactUserId: Types.ObjectId;
};

export const Contact = models.Contact || model("Contact", contactSchema);
