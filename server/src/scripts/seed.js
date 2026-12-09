import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { Ride } from '../models/Ride.js';

const localDemo = process.env.NODE_ENV !== 'production';
const email = (process.env.ADMIN_EMAIL || (localDemo ? 'admin@rapido.test' : '')).trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD || (localDemo ? 'DemoAdmin123!' : '');
if (!process.env.MONGO_URI || !email || !password || password.length < 10) {
  console.error('Set MONGO_URI, ADMIN_EMAIL and ADMIN_PASSWORD (at least 10 characters) in server/.env before seeding.');
  process.exit(1);
}
try {
  await mongoose.connect(process.env.MONGO_URI);
  const existing = await User.findOne({ email });
  if (existing && existing.role !== 'ADMIN') throw new Error('ADMIN_EMAIL already belongs to a non-admin account. Choose a separate admin email.');
  const passwordHash = await bcrypt.hash(password, 12);
  await User.findOneAndUpdate({ email }, { $set: { name: 'Platform Admin', email, phone: '0000000000', passwordHash, role: 'ADMIN', captainStatus: 'NOT_APPLICABLE' } }, { upsert: true, new: true, setDefaultsOnInsert: true });
  console.log(`Admin account ready for ${email}${!process.env.ADMIN_EMAIL && localDemo ? ' (local demo default)' : ''}`);
  // Repeatable, clearly labelled academic demo accounts; never use this password outside local demo data.
  const demoPasswordHash = await bcrypt.hash('DemoRide123!', 12);
  const riders = [];
  for (let i = 1; i <= 5; i++) {
    const rider = await User.findOneAndUpdate({ email: `demo.rider${i}@rapido.test` }, { $set: { name: `Demo Rider ${i}`, email: `demo.rider${i}@rapido.test`, phone: `90000000${String(i).padStart(2, '0')}`, role: 'RIDER', passwordHash: demoPasswordHash, captainStatus: 'NOT_APPLICABLE' } }, { upsert: true, new: true, setDefaultsOnInsert: true });
    riders.push(rider);
  }
  const captains = [];
  for (let i = 1; i <= 25; i++) {
    const captain = await User.findOneAndUpdate({ email: `demo.captain${String(i).padStart(2, '0')}@rapido.test` }, { $set: { name: `Demo Captain ${i}`, email: `demo.captain${String(i).padStart(2, '0')}@rapido.test`, phone: `91000000${String(i).padStart(2, '0')}`, role: 'CAPTAIN', passwordHash: demoPasswordHash, captainStatus: 'APPROVED', onlineStatus: 'OFFLINE', currentRideId: null, completedRides: i <= 5 ? 2 : 1, bike: { make: 'Honda', model: 'Activa', color: 'Black', plate: `DEMO${String(i).padStart(4, '0')}` } } }, { upsert: true, new: true, setDefaultsOnInsert: true });
    captains.push(captain);
  }
  const center = (process.env.SERVICE_CENTER || '27.4924,77.6737').split(',').map(Number);
  for (let i = 0; i < 30; i++) {
    const rider = riders[i % riders.length]; const captain = captains[i % captains.length];
    const pickup = { lat: center[0] + 0.002 * i, lng: center[1] + 0.001 * i, address: `Demo pickup ${i + 1}` };
    const destination = { lat: pickup.lat + 0.01, lng: pickup.lng + 0.006, address: `Demo destination ${i + 1}` };
    const seedKey = `demo-completed-${i + 1}`;
    await Ride.updateOne({ seedKey }, { $setOnInsert: { seedKey, riderId: rider._id, captainId: captain._id, pickup, destination, distanceKm: 2.3, etaMinutes: 12, farePaise: 5000, surgeMultiplier: 1, status: 'COMPLETED', paymentMethod: 'CASH', paymentStatus: 'PAID', completedAt: new Date(Date.now() - (30 - i) * 86400000) } }, { upsert: true });
  }
  console.log('Demo data ready: 5 riders, 25 approved captains, 30 completed rides. Password: DemoRide123!');
} finally { await mongoose.disconnect(); }
