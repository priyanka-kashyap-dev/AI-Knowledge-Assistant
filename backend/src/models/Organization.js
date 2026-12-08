import mongoose from 'mongoose';

const organizationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
    },
    assistantToken: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    usage: {
      questionsAsked: { type: Number, default: 0 },
      answered: { type: Number, default: 0 },
      unableToAnswer: { type: Number, default: 0 },
      humanReview: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

export const Organization = mongoose.model('Organization', organizationSchema);
