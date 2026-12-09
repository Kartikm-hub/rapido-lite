import mongoose from 'mongoose';

const captainSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    vehicle: {
      number: { type: String, default: '' },
      model: { type: String, default: '' },
      colour: { type: String, default: '' },
    },
    docs: [{ type: String }],
    approved: { type: Boolean, default: false },
    status: { type: String, enum: ['OFFLINE', 'ONLINE', 'ON_TRIP'], default: 'OFFLINE', required: true },
    currentRideId: { type: mongoose.Schema.Types.ObjectId, ref: 'Ride', default: null },
    pendingOfferRideId: { type: mongoose.Schema.Types.ObjectId, ref: 'Ride', default: null },
    location: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], default: [77.6737, 27.4924] },
    },
    lastSeenAt: { type: Date, default: null },
    stats: {
      cancelRate: { type: Number, default: 0 },
      totalRides: { type: Number, default: 0 },
    },
    isSimulated: { type: Boolean, default: false },
  },
  { timestamps: true }
);

captainSchema.index({ location: '2dsphere' });
captainSchema.index({ status: 1, approved: 1 });
captainSchema.index({ currentRideId: 1 });

captainSchema.methods.toPublicJSON = function toPublicJSON() {
  return {
    id: this._id.toString(),
    userId: this.userId?.toString?.() || String(this.userId),
    vehicle: this.vehicle,
    approved: this.approved,
    status: this.status,
    currentRideId: this.currentRideId ? String(this.currentRideId) : null,
    pendingOfferRideId: this.pendingOfferRideId ? String(this.pendingOfferRideId) : null,
    stats: this.stats,
    lastSeenAt: this.lastSeenAt,
    isSimulated: this.isSimulated,
  };
};

export const Captain = mongoose.model('Captain', captainSchema);
export default Captain;
