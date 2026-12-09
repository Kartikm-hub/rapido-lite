import mongoose from 'mongoose';

const pointSchema = new mongoose.Schema(
  {
    address: { type: String, default: '' },
    point: {
      type: { type: String, enum: ['Point'], default: 'Point' },
      coordinates: { type: [Number], default: [0, 0] },
    },
  },
  { _id: false }
);

const fareSchema = new mongoose.Schema(
  {
    base: { type: Number, default: 0 },
    distance: { type: Number, default: 0 },
    time: { type: Number, default: 0 },
    surge: { type: Number, default: 1 },
    total: { type: Number, default: 0 },
  },
  { _id: false }
);

export const RIDE_STATUS = [
  'REQUESTED',
  'ACCEPTED',
  'ARRIVED',
  'STARTED',
  'COMPLETED',
  'CANCELLED',
  'NO_CAPTAIN',
];
export const TERMINAL_STATUS = ['COMPLETED', 'CANCELLED', 'NO_CAPTAIN'];

const rideSchema = new mongoose.Schema(
  {
    riderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    captainId: { type: mongoose.Schema.Types.ObjectId, ref: 'Captain', default: null },
    pickup: { type: pointSchema, required: true },
    drop: { type: pointSchema, required: true },
    route: {
      geometry: { type: mongoose.Schema.Types.Mixed, default: null },
      distanceM: { type: Number, default: 0 },
      durationS: { type: Number, default: 0 },
    },
    status: { type: String, enum: RIDE_STATUS, default: 'REQUESTED', required: true },
    otpHash: { type: String, default: null, select: false },
    otpAttempts: { type: Number, default: 0 },
    fare: { type: fareSchema, default: () => ({}) },
    estimatedKm: { type: Number, default: 0 },
    actualDistanceM: { type: Number, default: 0 },
    actualDurationS: { type: Number, default: 0 },
    paymentMethod: { type: String, enum: ['WALLET', 'CASH'], default: 'WALLET' },
    cashDuePaise: { type: Number, default: 0 },
    cancelledBy: { type: String, enum: ['RIDER', 'CAPTAIN', 'ADMIN', null], default: null },
    cancelReason: { type: String, default: null },
    cancelFeePaise: { type: Number, default: 0 },
    share: {
      token: { type: String, default: null },
      expiresAt: { type: Date, default: null },
    },
    isSimulated: { type: Boolean, default: false },
    acceptedAt: Date,
    arrivedAt: Date,
    startedAt: Date,
    completedAt: Date,
    cancelledAt: Date,
  },
  { timestamps: true }
);

rideSchema.index({ riderId: 1, createdAt: -1 });
rideSchema.index({ captainId: 1, createdAt: -1 });
rideSchema.index({ status: 1 });
rideSchema.index({ 'share.token': 1 }, { sparse: true });

export const Ride = mongoose.model('Ride', rideSchema);
export default Ride;
