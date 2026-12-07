import mongoose from 'mongoose';

/**
 * Tracks checkout idempotency keys per farmer to atomically prevent duplicate
 * multi-supplier order submissions even under concurrent requests.
 */
const checkoutSubmissionSchema = new mongoose.Schema(
  {
    farmer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    idempotencyKey: {
      type: String,
      required: true,
      trim: true,
    },
    checkoutGroupId: {
      type: String,
      required: true,
      trim: true,
    },
    orderNumbers: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

checkoutSubmissionSchema.index(
  { farmer: 1, idempotencyKey: 1 },
  { unique: true }
);

const CheckoutSubmission = mongoose.model(
  'CheckoutSubmission',
  checkoutSubmissionSchema
);

export default CheckoutSubmission;
