import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';

const publicUser = (user) => ({
  id: String(user._id), name: user.name, email: user.email, phone: user.phone, role: user.role,
  captainStatus: user.captainStatus, bike: user.bike, onlineStatus: user.onlineStatus,
  location: user.location, completedRides: user.completedRides, totalEarningsPaise: user.totalEarningsPaise, walletBalancePaise: user.walletBalancePaise,
});

const issue = (user) => ({ token: jwt.sign({ sub: String(user._id), role: user.role }, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN }), user: publicUser(user) });

export async function register(input) {
  const email = input.email.trim().toLowerCase();
  if (await User.exists({ email })) throw ApiError.conflict('EMAIL_EXISTS', 'An account already uses this email');
  const role = input.role;
  const user = await User.create({
    name: input.name.trim(), email, phone: input.phone.trim(), role,
    captainStatus: role === 'CAPTAIN' ? 'PENDING' : 'NOT_APPLICABLE',
    passwordHash: await bcrypt.hash(input.password, 12),
  });
  return issue(user);
}

export async function login({ email, password }) {
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select('+passwordHash');
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) throw ApiError.unauthorized('Email or password is incorrect');
  return issue(user);
}

export const me = (user) => publicUser(user);
export const sanitizeUser = publicUser;
