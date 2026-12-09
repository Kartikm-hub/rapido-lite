import mongoose from 'mongoose';

const estimateSchema = new mongoose.Schema(
  {
    riderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    pickup: {
      address: String,
      point: {
        type: { type: String, enum: ['Point'], default: 'Point' },
        coordinates: [Number],
      },
    },
    drop: {
      address: String,
      point: {
        type: { type: String, enum: ['Point'], default: 'Point' },
        coordinates: [Number],
      },
    },
    route: { geometry: mongoose.Schema.Types.Mixed, distanceM: Number, durationS: Number },
    fare: { base: Number, distance: Number, time: Number, surge: Number, total: Number },
    surge: { type: Number, default: 1 },
    routingSource: { type: String, enum: ['OSRM', 'HAVERSINE'], default: 'HAVERSINE' },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true }
);

// TTL: estimates expire 5 minutes after creation (FARE-1).
estimateSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const Estimate = mongoose.model('Estimate', estimateSchema);
export default Estimate;
