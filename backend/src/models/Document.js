import mongoose from 'mongoose';

const documentSchema = new mongoose.Schema(
  {
    orgId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Organization',
      required: true,
      index: true,
    },
    fileName: {
      type: String,
      required: true,
      trim: true,
    },
    pageCount: {
      type: Number,
      required: true,
    },
    sizeBytes: {
      type: Number,
      required: true,
    },
    chunkCount: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ['processing', 'ready', 'failed'],
      default: 'processing',
    },
    errorMessage: {
      type: String,
      default: null,
    },
  },
  { timestamps: true }
);

documentSchema.index({ orgId: 1, createdAt: -1 });

export const Document = mongoose.model('Document', documentSchema);
