import { User } from '../models/User.js';
import { LedgerTransaction } from '../models/LedgerTransaction.js';
import { PlatformSettings } from '../models/PlatformSettings.js';
import { ApiError } from '../utils/ApiError.js';

export async function listWallet(user) {
  const [fresh, transactions] = await Promise.all([
    User.findById(user._id).select('walletBalancePaise totalEarningsPaise'),
    LedgerTransaction.find({ userId: user._id }).sort({ createdAt: -1 }).limit(30),
  ]);
  return { balancePaise: fresh?.walletBalancePaise || 0, earningsPaise: fresh?.totalEarningsPaise || 0, transactions };
}

export async function mockTopUp(user, amountPaise) {
  if (!Number.isInteger(amountPaise) || amountPaise < 10000 || amountPaise > 1000000) throw ApiError.badRequest('Top-ups must be between ₹100 and ₹10,000 for this demo');
  const dedupeKey = `topup:${user._id}:${Date.now()}:${Math.random().toString(36).slice(2)}`;
  const transaction = await LedgerTransaction.create({ userId: user._id, dedupeKey, type: 'MOCK_TOPUP', direction: 'CREDIT', amountPaise, description: 'Demo wallet top-up (no real payment)' });
  const updated = await User.findByIdAndUpdate(user._id, { $inc: { walletBalancePaise: amountPaise } }, { new: true });
  return { balancePaise: updated.walletBalancePaise, transaction };
}

export async function reserveRideFare(ride, rider) {
  const updated = await User.findOneAndUpdate({ _id: rider._id, walletBalancePaise: { $gte: ride.farePaise } }, { $inc: { walletBalancePaise: -ride.farePaise } }, { new: true });
  if (!updated) throw ApiError.conflict('INSUFFICIENT_WALLET', 'Add demo wallet funds or choose cash payment');
  try {
    await LedgerTransaction.create({ userId: rider._id, rideId: ride._id, dedupeKey: `ride:${ride._id}:rider-wallet-debit`, type: 'WALLET_FARE', direction: 'DEBIT', amountPaise: ride.farePaise, description: `Fare reserved for ride ${ride._id}` });
  } catch (error) { await User.updateOne({ _id: rider._id }, { $inc: { walletBalancePaise: ride.farePaise } }); throw error; }
}

export async function refundRideFare(ride) {
  if (ride.paymentMethod !== 'WALLET' || ride.paymentStatus !== 'REFUNDED') return;
  const key = `ride:${ride._id}:rider-wallet-refund`;
  if (await LedgerTransaction.exists({ dedupeKey: key })) return;
  await LedgerTransaction.create({ userId: ride.riderId, rideId: ride._id, dedupeKey: key, type: 'WALLET_REFUND', direction: 'CREDIT', amountPaise: ride.farePaise, description: `Refund for ride ${ride._id}` });
  await User.updateOne({ _id: ride.riderId }, { $inc: { walletBalancePaise: ride.farePaise } });
  await LedgerTransaction.updateOne({ dedupeKey: `ride:${ride._id}:rider-wallet-debit` }, { $set: { description: `Fare reservation refunded for ride ${ride._id}` } });
}

export async function settleCaptainEarning(ride) {
  const key = `ride:${ride._id}:captain-earning`;
  if (await LedgerTransaction.exists({ dedupeKey: key })) return;
  const settings = await PlatformSettings.findOne({ key: 'default' });
  const share = Math.round(ride.farePaise * (settings?.captainSharePercent ?? 80) / 100);
  if (ride.paymentMethod === 'CASH') await LedgerTransaction.create({ userId: ride.riderId, rideId: ride._id, dedupeKey: `ride:${ride._id}:rider-cash-payment`, type: 'CASH_FARE', direction: 'DEBIT', amountPaise: ride.farePaise, description: `Cash fare recorded for ride ${ride._id}` });
  await LedgerTransaction.create({ userId: ride.captainId, rideId: ride._id, dedupeKey: key, type: ride.paymentMethod === 'CASH' ? 'CASH_FARE' : 'CAPTAIN_EARNING', direction: 'CREDIT', amountPaise: share, description: `Captain share for ride ${ride._id}` });
  await User.updateOne({ _id: ride.captainId }, { $inc: { walletBalancePaise: share, totalEarningsPaise: share } });
}
