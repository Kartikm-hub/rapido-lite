import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  rideId: { type: mongoose.Schema.Types.ObjectId, ref: 'Ride', default: null },
  dedupeKey: { type: String, required: true, unique: true },
  type: { type: String, enum: ['MOCK_TOPUP', 'WALLET_FARE', 'CASH_FARE', 'CAPTAIN_EARNING', 'WALLET_REFUND'], required: true },
  direction: { type: String, enum: ['CREDIT', 'DEBIT'], required: true },
  amountPaise: { type: Number, required: true, min: 1 },
  description: { type: String, required: true },
}, { timestamps: true });

schema.index({ userId: 1, createdAt: -1 });
export const LedgerTransaction = mongoose.models.LedgerTransaction || mongoose.model('LedgerTransaction', schema);
