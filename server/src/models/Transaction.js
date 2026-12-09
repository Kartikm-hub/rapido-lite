import mongoose from 'mongoose';

export const TX_TYPES = [
  'RIDE_PAYMENT',
  'CAPTAIN_EARNING',
  'PLATFORM_FEE',
  'CANCEL_FEE',
  'TOPUP',
  'CASH_DUE',
  'ADJUSTMENT',
];

const transactionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: { type: String, enum: TX_TYPES, required: true },
    direction: { type: String, enum: ['DEBIT', 'CREDIT'], required: true },
    amountPaise: { type: Number, required: true, min: 0 },
    balanceAfterPaise: { type: Number, required: true },
    rideId: { type: mongoose.Schema.Types.ObjectId, ref: 'Ride', default: null },
    note: { type: String, default: '' },
  },
  { timestamps: true }
);

transactionSchema.index({ userId: 1, createdAt: -1 });
transactionSchema.index({ rideId: 1 });

export const Transaction = mongoose.model('Transaction', transactionSchema);
export default Transaction;
