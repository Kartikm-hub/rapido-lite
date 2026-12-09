import mongoose from 'mongoose';

const schema = new mongoose.Schema({
  key: { type: String, unique: true, default: 'default' },
  baseFarePaise: { type: Number, default: 2000 },
  perKmPaise: { type: Number, default: 800 },
  perMinutePaise: { type: Number, default: 125 },
  minimumFarePaise: { type: Number, default: 3000 },
  captainSharePercent: { type: Number, default: 80 },
  surgeCap: { type: Number, min: 1, max: 3, default: 1.5 },
}, { timestamps: true });

export const PlatformSettings = mongoose.models.PlatformSettings || mongoose.model('PlatformSettings', schema);
