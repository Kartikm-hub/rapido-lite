import { Settings, DEFAULT_SETTINGS } from '../models/Settings.js';

let cache = null;
let cachedAt = 0;
const TTL_MS = 10_000;

/** Single settings document, created from defaults on first read. */
export async function getSettings({ fresh = false } = {}) {
  if (!fresh && cache && Date.now() - cachedAt < TTL_MS) return cache;
  let doc = await Settings.findOne({ key: 'global' });
  if (!doc) {
    doc = await Settings.create({ key: 'global', ...DEFAULT_SETTINGS });
  }
  cache = doc;
  cachedAt = Date.now();
  return doc;
}

export const invalidateSettings = () => {
  cache = null;
  cachedAt = 0;
};

export const settingsToJSON = (s) => ({
  baseFare: s.baseFare,
  perKm: s.perKm,
  perMin: s.perMin,
  minFare: s.minFare,
  captainSharePct: s.captainSharePct,
  surgeCap: s.surgeCap,
  cancelFee: s.cancelFee,
  serviceCenter: s.serviceCenter,
  serviceRadiusM: s.serviceRadiusM,
  updatedAt: s.updatedAt,
});

export default { getSettings, invalidateSettings, settingsToJSON };
