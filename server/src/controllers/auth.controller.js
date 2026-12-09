import { User } from '../models/User.js';
import { Captain } from '../models/Captain.js';
import { AppError } from '../utils/errors.js';
import { created, ok } from '../utils/respond.js';
import { signToken } from '../middlewares/auth.js';

export async function register(req, res) {
  const { name, email, password, phone, role } = req.body;
  const existing = await User.findOne({ email });
  if (existing) throw new AppError('VALIDATION_ERROR', 'Email is already registered');
  const user = new User({ name, email, phone: phone || '', role: role || 'RIDER' });
  user.setPassword(password);
  await user.save();
  if (user.role === 'CAPTAIN') {
    await Captain.create({ userId: user._id, isSimulated: false });
  }
  return created(res, { token: signToken(user), user: user.toSafeJSON() });
}

export async function login(req, res) {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !user.isActive || !user.comparePassword(password)) {
    throw new AppError('UNAUTHENTICATED', 'Invalid email or password');
  }
  let captain = null;
  if (user.role === 'CAPTAIN') captain = await Captain.findOne({ userId: user._id }).lean();
  return ok(res, {
    token: signToken(user),
    user: user.toSafeJSON(),
    captain: captain ? { id: String(captain._id), approved: captain.approved, status: captain.status } : null,
  });
}

export async function me(req, res) {
  const captain = req.user.role === 'CAPTAIN' ? await Captain.findOne({ userId: req.user._id }).lean() : null;
  return ok(res, {
    user: req.user.toSafeJSON(),
    captain: captain
      ? {
          id: String(captain._id),
          vehicle: captain.vehicle,
          docs: captain.docs,
          approved: captain.approved,
          status: captain.status,
          stats: captain.stats,
        }
      : null,
  });
}

export default { register, login, me };
