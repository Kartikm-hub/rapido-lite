import mongoose from 'mongoose';

const pointSchema = new mongoose.Schema({
  lat: { type: Number, required: true }, lng: { type: Number, required: true }, address: { type: String, required: true },
}, { _id: false });

const rideSchema = new mongoose.Schema({
  riderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  captainId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  seedKey: { type: String, sparse: true, unique: true },
  pickup: { type: pointSchema, required: true },
  destination: { type: pointSchema, required: true },
  routeLine: { type: [[Number]], default: [] },
  distanceKm: { type: Number, required: true }, etaMinutes: { type: Number, required: true }, farePaise: { type: Number, required: true },
  surgeMultiplier: { type: Number, default: 1 }, surgeCell: { type: String, default: null },
  status: { type: String, enum: ['REQUESTED', 'ACCEPTED', 'ARRIVED', 'STARTED', 'COMPLETED', 'CANCELLED', 'NO_CAPTAIN'], default: 'REQUESTED', index: true },
  otpHash: { type: String, select: false },
  paymentMethod: { type: String, enum: ['CASH', 'WALLET'], default: 'CASH' },
  paymentStatus: { type: String, enum: ['PENDING', 'REQUESTED', 'RESERVED', 'PAID', 'REFUNDED'], default: 'PENDING' },
  cancellationReason: String,
  completedAt: Date,
}, { timestamps: true });

rideSchema.index({ status: 1, createdAt: -1 });
rideSchema.index({ riderId: 1, status: 1 });
rideSchema.index({ status: 1, surgeCell: 1, createdAt: -1 });
export const Ride = mongoose.models.Ride || mongoose.model('Ride', rideSchema);
