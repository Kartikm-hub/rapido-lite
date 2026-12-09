import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';

export const generateOtp = () => String(crypto.randomInt(1000, 10000));
export const hashOtp = (otp) => bcrypt.hashSync(String(otp), 8);
export const compareOtp = (otp, hash) => (hash ? bcrypt.compareSync(String(otp), hash) : false);
