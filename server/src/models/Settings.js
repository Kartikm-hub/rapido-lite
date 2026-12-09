import mongoose from 'mongoose';

export const DEFAULT_SETTINGS = {
  baseFare: 2000, // paise
  perKm: 800, // paise / km
  perMin: 125, // paise / min
  minFare: 3000, // paise
  captainSharePct: 80,
  surgeCap: 2.0,
  cancelFee: 2000, // paise
  serviceCenter: { lat: 27.4924, lng: 77.6737 },
  serviceRadiusM: 25000,
};

const settingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: 'global', unique: true },
    baseFare: { type: Number, default: DEFAULT_SETTINGS.baseFare },
    perKm: { type: Number, default: DEFAULT_SETTINGS.perKm },
    perMin: { type: Number, default: DEFAULT_SETTINGS.perMin },
    minFare: { type: Number, default: DEFAULT_SETTINGS.minFare },
    captainSharePct: { type: Number, default: DEFAULT_SETTINGS.captainSharePct, min: 0, max: 100 },
    surgeCap: { type: Number, default: DEFAULT_SETTINGS.surgeCap, min: 1, max: 10 },
    cancelFee: { type: Number, default: DEFAULT_SETTINGS.cancelFee },
    serviceCenter: {
      lat: { type: Number, default: DEFAULT_SETTINGS.serviceCenter.lat },
      lng: { type: Number, default: DEFAULT_SETTINGS.serviceCenter.lng },
    },
    serviceRadiusM: { type: Number, default: DEFAULT_SETTINGS.serviceRadiusM },
  },
  { timestamps: true }
);

export const Settings = mongoose.model('Settings', settingsSchema);
export default Settings;
