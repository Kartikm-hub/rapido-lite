import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: { type: String, required: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['RIDER', 'CAPTAIN', 'ADMIN'], required: true, index: true },
  captainStatus: { type: String, enum: ['NOT_APPLICABLE', 'PENDING', 'APPROVED', 'REJECTED'], default: 'NOT_APPLICABLE', index: true },
  bike: { make: String, model: String, color: String, plate: String },
  onlineStatus: { type: String, enum: ['OFFLINE', 'ONLINE', 'ON_TRIP'], default: 'OFFLINE', index: true },
  location: { lat: Number, lng: Number, updatedAt: Date, cell: String },
  currentRideId: { type: mongoose.Schema.Types.ObjectId, ref: 'Ride', default: null },
  completedRides: { type: Number, default: 0 },
  totalEarningsPaise: { type: Number, default: 0 },
  walletBalancePaise: { type: Number, default: 0 },
}, { timestamps: true, minimize: false });

userSchema.index({ role: 1, captainStatus: 1, onlineStatus: 1 });
userSchema.index({ onlineStatus: 1, 'location.updatedAt': 1 });
export const User = mongoose.models.User || mongoose.model('User', userSchema);
