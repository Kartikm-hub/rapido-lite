import { PlatformSettings } from '../models/PlatformSettings.js';
import { getSurgeForCell } from './surge.service.js';

export async function estimateFare(distanceKm, etaMinutes, pickup) {
  let settings = await PlatformSettings.findOne({ key: 'default' }).lean();
  if (!settings) settings = await PlatformSettings.findOneAndUpdate({ key: 'default' }, { $setOnInsert: { key: 'default' } }, { upsert: true, new: true }).lean();
  const baseFarePaise = Math.max(settings.minimumFarePaise, Math.round(settings.baseFarePaise + settings.perKmPaise * distanceKm + settings.perMinutePaise * etaMinutes));
  const surge = pickup ? await getSurgeForCell(pickup) : { cell: null, multiplier: 1, demand: 0, supply: 0 };
  const farePaise = Math.round((baseFarePaise * surge.multiplier) / 100) * 100;
  return { farePaise, baseFarePaise, surgeMultiplier: surge.multiplier, surgeCell: surge.cell, surgeDemand: surge.demand, surgeSupply: surge.supply, currency: 'INR' };
}
