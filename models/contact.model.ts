import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IContact extends Document {
  ownerId: Types.ObjectId;
  contactUserId: Types.ObjectId;
  name?: string;
  createdAt: Date;
  updatedAt: Date;
}

const contactSchema = new Schema<IContact>(
  {
    ownerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    contactUserId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    name: {
      type: String,
      trim: true,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

contactSchema.index({ ownerId: 1, contactUserId: 1 }, { unique: true });

const Contact = mongoose.models.Contact || mongoose.model<IContact>('Contact', contactSchema);

export default Contact;
