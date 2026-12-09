import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    phone: { type: String, trim: true, default: '' },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['RIDER', 'CAPTAIN', 'ADMIN'], default: 'RIDER', required: true },
    rating: { avg: { type: Number, default: 0 }, count: { type: Number, default: 0 } },
    isActive: { type: Boolean, default: true },
    walletPaise: { type: Number, default: 0, min: 0 },
    cashDuePaise: { type: Number, default: 0, min: 0 },
    isSimulated: { type: Boolean, default: false },
  },
  { timestamps: true }
);

userSchema.index({ role: 1, createdAt: -1 });

userSchema.statics.hashPassword = (plain) => bcrypt.hashSync(plain, 10);
userSchema.methods.setPassword = function setPassword(plain) {
  this.passwordHash = bcrypt.hashSync(plain, 10);
  return this;
};
userSchema.methods.comparePassword = function comparePassword(plain) {
  return bcrypt.compareSync(plain, this.passwordHash || '');
};
userSchema.methods.toSafeJSON = function toSafeJSON() {
  return {
    id: this._id.toString(),
    name: this.name,
    phone: this.phone,
    email: this.email,
    role: this.role,
    rating: this.rating,
    isActive: this.isActive,
    walletPaise: this.walletPaise,
    cashDuePaise: this.cashDuePaise,
    isSimulated: this.isSimulated,
  };
};
userSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.passwordHash;
    return ret;
  },
});

export const User = mongoose.model('User', userSchema);
export default User;
