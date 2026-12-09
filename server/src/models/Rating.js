import mongoose from 'mongoose';

const ratingSchema = new mongoose.Schema(
  {
    rideId: { type: mongoose.Schema.Types.ObjectId, ref: 'Ride', required: true },
    from: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    to: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    stars: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, default: '', maxlength: 500 },
  },
  { timestamps: true }
);

ratingSchema.index({ rideId: 1, from: 1 }, { unique: true });
ratingSchema.index({ to: 1 });

export const Rating = mongoose.model('Rating', ratingSchema);
export default Rating;
