require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');

const { MONGODB_URI, JWT_SECRET } = process.env;
const PORT = process.env.PORT || 4000;
if (!MONGODB_URI || !JWT_SECRET) {
  console.error('Missing MONGODB_URI or JWT_SECRET in server/.env');
  process.exit(1);
}

mongoose
  .connect(MONGODB_URI, { dbName: 'dokanvara', serverSelectionTimeoutMS: 10000 })
  .then(() => console.log('MongoDB connected (db: dokanvara)'))
  .catch((e) => { console.error('MongoDB connection failed:', e.message); process.exit(1); });

// ---------- Models ----------
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  brand: { type: String, default: '' },
  logoData: { type: String, default: '' },
  role: { type: String, enum: ['superadmin', 'admin'], default: 'admin' },
  active: { type: Boolean, default: true },
}, { timestamps: true });

const renterSchema = new mongoose.Schema({
  name: { type: String, required: true },
  shop: { type: String, default: '' },
  market: { type: String, default: '' },
  phone: { type: String, required: true },
  pin: { type: String, required: true },
  rent: { type: Number, default: 0 },
  adminId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  close: { type: Boolean, default: false },
}, { timestamps: true });
renterSchema.index({ adminId: 1, phone: 1 }, { unique: true });

const billSchema = new mongoose.Schema({
  renterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Renter', required: true, index: true },
  adminId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  ym: { type: String, required: true },
  rent: { type: Number, default: 0 },
  elec: { type: Number, default: 0 },
  other: { type: Number, default: 0 },
  paid: { type: Number, default: 0 },
}, { timestamps: true });
billSchema.index({ renterId: 1, ym: 1 }, { unique: true });

const noteSchema = new mongoose.Schema({
  title: { type: String, required: true },
  text: { type: String, default: '' },
  adminId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
}, { timestamps: true });

const User = mongoose.model('User', userSchema);
const Renter = mongoose.model('Renter', renterSchema);
const Bill = mongoose.model('Bill', billSchema);
const Note = mongoose.model('Note', noteSchema);

// ---------- Helpers ----------
const hash = (s) => bcrypt.hashSync(String(s), 10);
const sign = (sub, role) => jwt.sign({ sub: String(sub), role }, JWT_SECRET, { expiresIn: '30d' });
const num = (v) => Number(v) || 0;
const money = (n) => '৳' + Math.round(num(n)).toLocaleString('en-US');
const ymOk = (s) => /^\d{4}-\d{2}$/.test(s || '');
const safeRenter = (r) => { const o = r.toObject ? r.toObject() : { ...r }; delete o.pin; delete o.__v; return o; };
// Public URL serving the owner's uploaded logo (short string, safe to store on device).
const logoUrlFor = (req, u) => (u?.logoData ? `${req.protocol}://${req.get('host')}/logo/${u._id}?v=${u.updatedAt ? new Date(u.updatedAt).getTime() : 0}` : undefined);

function auth(req, res, next) {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : '';
  if (!token) return res.status(401).json({ error: 'Login required' });
  try { req.user = jwt.verify(token, JWT_SECRET); next(); }
  catch { res.status(401).json({ error: 'Session expired, please log in again' }); }
}
const requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : res.status(403).json({ error: 'Access denied' });
const adminOnly = [auth, requireRole('admin', 'superadmin')];
const superOnly = [auth, requireRole('superadmin')];

function waPhone(phone) {
  let d = String(phone || '').replace(/\D/g, '');
  if (d.startsWith('0')) d = '88' + d.slice(1);
  else if (d.length === 10 && d.startsWith('1')) d = '88' + d;
  return d;
}

function billMessage(bill, renter, lang, kind) {
  const total = bill.rent + bill.elec + bill.other;
  const due = total - bill.paid;
  if (lang === 'bn') {
    const head = kind === 'invoice' ? 'ইনভয়েস' : 'রিমাইন্ডার';
    return `${head}\nদোকান: ${renter.shop || renter.name}\nমাস: ${bill.ym}\nভাড়া: ${money(bill.rent)}\nবিদ্যুৎ বিল: ${money(bill.elec)}\nঅন্যান্য: ${money(bill.other)}\nমোট: ${money(total)}\nপরিশোধ: ${money(bill.paid)}\nবকেয়া: ${money(due)}`;
  }
  const head = kind === 'invoice' ? 'Invoice' : 'Payment reminder';
  return `${head}\nShop: ${renter.shop || renter.name}\nMonth: ${bill.ym}\nRent: ${money(bill.rent)}\nElectricity: ${money(bill.elec)}\nOther: ${money(bill.other)}\nTotal: ${money(total)}\nPaid: ${money(bill.paid)}\nOutstanding: ${money(due)}`;
}

// ---------- App ----------
const app = express();
app.use(cors());
app.use(express.json({ limit: '5mb' }));

app.get('/health', (req, res) => res.json({ ok: true, db: mongoose.connection.readyState === 1 }));

// Login: admins/superadmin by email+password, renters by phone+PIN
app.post('/auth/login', async (req, res, next) => {
  try {
    const id = String(req.body?.id || '').trim();
    const password = String(req.body?.password || '');
    if (!id || !password) return res.status(400).json({ error: 'Email/phone and password are required' });

    const user = await User.findOne({ email: id.toLowerCase() });
    if (user && bcrypt.compareSync(password, user.password)) {
      if (user.active === false) {
        return res.status(403).json({ error: 'Your owner account is waiting for superadmin approval. Please try again later.' });
      }
      return res.json({ token: sign(user._id, user.role), role: user.role, name: user.name, brand: user.brand || undefined, logoUrl: logoUrlFor(req, user) });
    }
    const renter = await Renter.findOne({ phone: id });
    if (renter && !renter.close && bcrypt.compareSync(password, renter.pin)) {
      const admin = renter.adminId ? await User.findById(renter.adminId).select('brand logoData updatedAt') : null;
      return res.json({ token: sign(renter._id, 'renter'), role: 'renter', name: renter.name, brand: admin?.brand || undefined, logoUrl: logoUrlFor(req, admin) });
    }
    res.status(401).json({ error: 'Invalid login details' });
  } catch (e) { next(e); }
});

// Owner (admin) self-signup. Renters CANNOT sign up — owners create renter
// accounts themselves (phone = username, PIN = password) via POST /admin/renters.
// New owners start inactive (pending) until the one superadmin activates them.
app.post('/auth/register-owner', async (req, res, next) => {
  try {
    const name = String(req.body?.name || '').trim();
    const brand = String(req.body?.brand || '').trim();
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    if (!name || !brand || !email || !password) {
      return res.status(400).json({ error: 'Name, shop name, email and password are required' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'A valid email is required' });
    if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' });
    await User.create({ name, brand, email, password: hash(password), role: 'admin', active: false });
    res.status(201).json({ pending: true, message: 'Account created. Please wait for superadmin approval, then log in.' });
  } catch (e) {
    if (e.code === 11000) return res.status(409).json({ error: 'This email is already registered' });
    next(e);
  }
});

// ---------- Admin ----------
app.get('/admin/dashboard', ...adminOnly, async (req, res, next) => {
  try {
    const year = String(req.query.year || new Date().getFullYear());
    const bills = await Bill.find({ adminId: req.user.sub, ym: new RegExp(`^${year}-`) }).lean();
    const byYm = {};
    for (const b of bills) {
      byYm[b.ym] ||= { _id: b.ym, billed: 0, collected: 0 };
      byYm[b.ym].billed += b.rent + b.elec + b.other;
      byYm[b.ym].collected += b.paid;
    }
    res.json(Object.values(byYm).sort((a, b) => a._id.localeCompare(b._id)));
  } catch (e) { next(e); }
});

app.get('/admin/renters', ...adminOnly, async (req, res, next) => {
  try {
    const renters = await Renter.find({ adminId: req.user.sub }).sort({ name: 1 });
    res.json(renters.map(safeRenter));
  } catch (e) { next(e); }
});

app.post('/admin/renters', ...adminOnly, async (req, res, next) => {
  try {
    const { name, shop = '', market = '', phone, pin, rent } = req.body || {};
    if (!name?.trim() || !String(phone || '').trim() || !String(pin || '').trim()) {
      return res.status(400).json({ error: 'Name, phone and PIN are required' });
    }
    const renter = await Renter.create({
      name: name.trim(), shop, market, phone: String(phone).trim(),
      pin: hash(pin), rent: num(rent), adminId: req.user.sub,
    });
    res.status(201).json(safeRenter(renter));
  } catch (e) { next(e); }
});

// Renters with outstanding dues (for the dashboard), highest first
app.get('/admin/dues', ...adminOnly, async (req, res, next) => {
  try {
    const [renters, bills] = await Promise.all([
      Renter.find({ adminId: req.user.sub, close: { $ne: true } }).select('name shop market').lean(),
      Bill.find({ adminId: req.user.sub }).select('renterId rent elec other paid').lean(),
    ]);
    const dueByRenter = {};
    for (const b of bills) {
      const due = num(b.rent) + num(b.elec) + num(b.other) - num(b.paid);
      dueByRenter[String(b.renterId)] = (dueByRenter[String(b.renterId)] || 0) + due;
    }
    res.json(renters
      .map((r) => ({ _id: r._id, name: r.name, shop: r.shop, market: r.market, due: dueByRenter[String(r._id)] || 0 }))
      .filter((r) => r.due > 0)
      .sort((a, b) => b.due - a.due));
  } catch (e) { next(e); }
});

// One renter's profile + month-by-month bills with totals (renters page detail view)
app.get('/admin/renters/:id/detail', ...adminOnly, async (req, res, next) => {
  try {
    const renter = await Renter.findOne({ _id: req.params.id, adminId: req.user.sub });
    if (!renter) return res.status(404).json({ error: 'Renter not found' });
    const bills = await Bill.find({ renterId: renter._id, adminId: req.user.sub }).sort({ ym: -1 }).lean();
    const totals = bills.reduce((a, b) => {
      a.billed += num(b.rent) + num(b.elec) + num(b.other);
      a.paid += num(b.paid);
      return a;
    }, { billed: 0, paid: 0 });
    totals.due = totals.billed - totals.paid;
    res.json({ renter: safeRenter(renter), bills, totals });
  } catch (e) { next(e); }
});

app.get('/admin/bills', ...adminOnly, async (req, res, next) => {
  try {
    if (!ymOk(req.query.ym)) return res.status(400).json({ error: 'ym (YYYY-MM) is required' });
    res.json(await Bill.find({ adminId: req.user.sub, ym: req.query.ym }).lean());
  } catch (e) { next(e); }
});

app.put('/admin/bills', ...adminOnly, async (req, res, next) => {
  try {
    const { renterId, ym, rent, elec, other, paid } = req.body || {};
    if (!renterId || !ymOk(ym)) return res.status(400).json({ error: 'renterId and ym (YYYY-MM) are required' });
    const renter = await Renter.findOne({ _id: renterId, adminId: req.user.sub });
    if (!renter) return res.status(404).json({ error: 'Renter not found' });
    const bill = await Bill.findOneAndUpdate(
      { renterId, ym },
      { $set: { renterId, ym, adminId: req.user.sub, rent: num(rent), elec: num(elec), other: num(other), paid: num(paid) } },
      { upsert: true, returnDocument: 'after' },
    );
    res.json(bill.toObject());
  } catch (e) { next(e); }
});

async function billLink(req, res, next, kind) {
  try {
    const bill = await Bill.findOne({ _id: req.params.id, adminId: req.user.sub }).lean();
    if (!bill) return res.status(404).json({ error: 'Bill not found' });
    const renter = await Renter.findById(bill.renterId).lean();
    if (!renter) return res.status(404).json({ error: 'Renter not found' });
    const lang = req.query.lang === 'bn' ? 'bn' : 'en';
    const link = `https://wa.me/${waPhone(renter.phone)}?text=${encodeURIComponent(billMessage(bill, renter, lang, kind))}`;
    res.json({ link });
  } catch (e) { next(e); }
}
app.get('/admin/bills/:id/invoice', ...adminOnly, (req, res, next) => billLink(req, res, next, 'invoice'));
app.get('/admin/bills/:id/reminder', ...adminOnly, (req, res, next) => billLink(req, res, next, 'reminder'));

app.get('/admin/notes', ...adminOnly, async (req, res, next) => {
  try { res.json(await Note.find({ adminId: req.user.sub }).sort({ createdAt: -1 }).lean()); }
  catch (e) { next(e); }
});

app.post('/admin/notes', ...adminOnly, async (req, res, next) => {
  try {
    const { title, text = '' } = req.body || {};
    if (!title?.trim()) return res.status(400).json({ error: 'Title is required' });
    res.status(201).json((await Note.create({ title: title.trim(), text, adminId: req.user.sub })).toObject());
  } catch (e) { next(e); }
});

app.delete('/admin/notes/:id', ...adminOnly, async (req, res, next) => {
  try {
    const deleted = await Note.findOneAndDelete({ _id: req.params.id, adminId: req.user.sub });
    if (!deleted) return res.status(404).json({ error: 'Note not found' });
    res.json({ ok: true });
  } catch (e) { next(e); }
});

// Public logo image for an owner/admin (white-label branding shown in the app header)
app.get('/logo/:id', async (req, res, next) => {
  try {
    const u = await User.findById(req.params.id).select('logoData');
    const m = u?.logoData?.match(/^data:(image\/[\w.+-]+);base64,(.*)$/s);
    if (!m) return res.status(404).json({ error: 'No logo' });
    res.set('Content-Type', m[1]);
    res.set('Cache-Control', 'public, max-age=300');
    res.send(Buffer.from(m[2], 'base64'));
  } catch (e) { next(e); }
});

// Owner white-label settings: store name (brand) + logo
app.get('/admin/settings', ...adminOnly, async (req, res, next) => {
  try {
    const u = await User.findById(req.user.sub);
    if (!u) return res.status(404).json({ error: 'User not found' });
    res.json({ name: u.name, email: u.email, role: u.role, brand: u.brand || '', logoUrl: logoUrlFor(req, u) || '' });
  } catch (e) { next(e); }
});

app.patch('/admin/settings', ...adminOnly, async (req, res, next) => {
  try {
    const updates = {};
    if (typeof req.body?.brand === 'string') updates.brand = req.body.brand.trim().slice(0, 60);
    if (typeof req.body?.logoData === 'string') {
      const ld = req.body.logoData;
      if (ld !== '' && (!/^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=\s]+$/.test(ld) || ld.length > 2500000)) {
        return res.status(400).json({ error: 'Logo must be a PNG/JPG/WebP image under about 1.5 MB' });
      }
      updates.logoData = ld;
    }
    const u = await User.findByIdAndUpdate(req.user.sub, { $set: updates }, { returnDocument: 'after' });
    if (!u) return res.status(404).json({ error: 'User not found' });
    res.json({ brand: u.brand || '', logoUrl: logoUrlFor(req, u) || '' });
  } catch (e) { next(e); }
});

// ---------- Renter ----------
app.get('/me', auth, requireRole('renter'), async (req, res, next) => {
  try {
    const renter = await Renter.findById(req.user.sub);
    if (!renter) return res.status(404).json({ error: 'Renter not found' });
    const bills = await Bill.find({ renterId: renter._id }).sort({ ym: -1 }).lean();
    res.json({ renter: safeRenter(renter), bills });
  } catch (e) { next(e); }
});

// Account deletion (Google Play requirement): owners delete their store and
// everything under it; renters delete their own record. Superadmin is protected.
app.delete('/auth/account', auth, async (req, res, next) => {
  try {
    if (req.user.role === 'superadmin') {
      return res.status(403).json({ error: 'The superadmin account cannot be deleted from the app. Contact support.' });
    }
    if (req.user.role === 'admin') {
      await Bill.deleteMany({ adminId: req.user.sub });
      await Note.deleteMany({ adminId: req.user.sub });
      await Renter.deleteMany({ adminId: req.user.sub });
      await User.deleteOne({ _id: req.user.sub, role: 'admin' });
    } else if (req.user.role === 'renter') {
      await Bill.deleteMany({ renterId: req.user.sub });
      await Renter.deleteOne({ _id: req.user.sub });
    } else {
      return res.status(403).json({ error: 'Access denied' });
    }
    res.json({ ok: true, message: 'Account deleted permanently' });
  } catch (e) { next(e); }
});

// ---------- Superadmin ----------
app.get('/super/stats', ...superOnly, async (req, res, next) => {
  try {
    const [admins, renters, activeRenters] = await Promise.all([
      User.countDocuments({ role: 'admin' }),
      Renter.countDocuments({}),
      Renter.countDocuments({ close: { $ne: true } }),
    ]);
    res.json({ admins, renters, activeRenters });
  } catch (e) { next(e); }
});

app.get('/super/users', ...superOnly, async (req, res, next) => {
  try {
    const users = await User.find({ role: 'admin' }).sort({ createdAt: -1 }).lean();
    const counts = await Renter.aggregate([{ $group: { _id: '$adminId', n: { $sum: 1 } } }]);
    const countByAdmin = Object.fromEntries(counts.map((c) => [String(c._id), c.n]));
    res.json(users.map((u) => ({
      _id: u._id, name: u.name, brand: u.brand, email: u.email,
      active: u.active !== false, renters: countByAdmin[String(u._id)] || 0, createdAt: u.createdAt,
    })));
  } catch (e) { next(e); }
});

app.post('/super/users', ...superOnly, async (req, res, next) => {
  try {
    const { name, email, password, brand = '' } = req.body || {};
    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({ error: 'Name, email and password are required' });
    }
    const user = await User.create({
      name: name.trim(), email: email.trim().toLowerCase(), password: hash(password), brand, role: 'admin', active: true,
    });
    res.status(201).json({ _id: user._id, name: user.name, brand: user.brand, email: user.email, active: true, renters: 0 });
  } catch (e) { next(e); }
});

app.patch('/super/users/:id/active', ...superOnly, async (req, res, next) => {
  try {
    const user = await User.findOneAndUpdate(
      { _id: req.params.id, role: 'admin' },
      { $set: { active: req.body?.active !== false } },
      { returnDocument: 'after' },
    );
    if (!user) return res.status(404).json({ error: 'Admin not found' });
    res.json({ _id: user._id, active: user.active });
  } catch (e) { next(e); }
});

app.get('/super/monthly', ...superOnly, async (req, res, next) => {
  try {
    const monthOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const [admins, renters, bills] = await Promise.all([
      User.find({ role: 'admin' }).select('createdAt').lean(),
      Renter.find({}).select('createdAt').lean(),
      Bill.find({}).select('ym paid').lean(),
    ]);
    const byMonth = {};
    const row = (m) => (byMonth[m] ||= { month: m, newAdmins: 0, newRenters: 0, collected: 0 });
    for (const a of admins) row(monthOf(new Date(a.createdAt))).newAdmins++;
    for (const r of renters) row(monthOf(new Date(r.createdAt))).newRenters++;
    for (const b of bills) row(b.ym).collected += num(b.paid);
    res.json(Object.values(byMonth).sort((a, b) => a.month.localeCompare(b.month)));
  } catch (e) { next(e); }
});

// ---------- Errors ----------
app.use((req, res) => res.status(404).json({ error: 'Not found' }));
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.code === 11000) return res.status(409).json({ error: 'Already exists (duplicate email/phone/bill)' });
  if (err.name === 'CastError') return res.status(400).json({ error: 'Invalid id' });
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || 'Server error' });
});

app.listen(PORT, '0.0.0.0', () => console.log(`Dokan Vara API listening on http://0.0.0.0:${PORT}`));
