require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { MONGODB_URI, SUPERADMIN_EMAIL, SUPERADMIN_PASSWORD, SUPERADMIN_NAME } = process.env;

if (!MONGODB_URI) { console.error('Missing MONGODB_URI in server/.env'); process.exit(1); }
if (!SUPERADMIN_PASSWORD) { console.error('Set SUPERADMIN_PASSWORD in server/.env first'); process.exit(1); }

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  brand: { type: String, default: '' },
  role: { type: String, enum: ['superadmin', 'admin'], default: 'admin' },
  active: { type: Boolean, default: true },
}, { timestamps: true });
const User = mongoose.models.User || mongoose.model('User', userSchema);

(async () => {
  await mongoose.connect(MONGODB_URI, { dbName: 'dokanvara', serverSelectionTimeoutMS: 10000 });
  const email = (SUPERADMIN_EMAIL || 'superadmin@dokanvara.com').toLowerCase();
  await User.findOneAndUpdate(
    { email },
    { $set: {
      name: SUPERADMIN_NAME || 'Super Admin',
      email,
      password: bcrypt.hashSync(SUPERADMIN_PASSWORD, 10),
      role: 'superadmin',
      active: true,
    } },
    { upsert: true, returnDocument: 'after' },
  );
  console.log(`Superadmin ready: ${email}`);
  await mongoose.disconnect();
})().catch((e) => { console.error('Seed failed:', e.message); process.exit(1); });
