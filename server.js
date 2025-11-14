// server.js
const express = require('express');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();
app.use(express.json());
app.use(cors());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// CONFIG
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/roadhero';
const JWT_SECRET = process.env.JWT_SECRET || 'replace_this_with_a_strong_secret';
const PORT = process.env.PORT || 4000;

// DB
mongoose.connect(MONGODB_URI)
  .then(()=>console.log('MongoDB connected'))
  .catch(err=>console.error('MongoDB error', err));

// Schemas
const userSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true },
  passwordHash: String,
  role: { type: String, enum: ['person','member'], default: 'person' },
  points: { type: Number, default: 0 }
});
const reportSchema = new mongoose.Schema({
  photoUrl: String,
  lat: Number,
  lng: Number,
  description: String,
  severity: { type: String, enum: ['low','medium','high'], default: 'medium' },
  status: { type: String, enum: ['reported','verified','scheduled','repaired','duplicate'], default: 'reported' },
  reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  pointsAwarded: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});

const User = mongoose.model('User', userSchema);
const Report = mongoose.model('Report', reportSchema);

// Helpers
function severityPoints(sev){
  if(sev === 'high') return 20;
  if(sev === 'medium') return 10;
  return 5;
}

// Auth middleware
const auth = (roles = []) => async (req, res, next) => {
  try {
    const header = req.headers.authorization;
    if(!header) return res.status(401).json({ error: 'No token' });
    const token = header.split(' ')[1];
    const payload = jwt.verify(token, JWT_SECRET);
    const user = await User.findById(payload.id);
    if(!user) return res.status(401).json({ error: 'User not found' });
    if(roles.length && !roles.includes(user.role)) return res.status(403).json({ error: 'Forbidden' });
    req.user = user;
    next();
  } catch(e) {
    return res.status(401).json({ error: 'Invalid token' });
  }
};

// Multer (file upload)
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => cb(null, Date.now() + '-' + file.originalname.replace(/\s+/g,'_'))
});
const upload = multer({ storage });

// ROUTES

// register
app.post('/api/auth/register', async (req,res) => {
  try {
    const { name, email, password, role } = req.body;
    if(!email||!password) return res.status(400).json({ error: 'email & password required' });
    const existing = await User.findOne({ email });
    if(existing) return res.status(400).json({ error: 'email already used' });
    const hash = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, passwordHash: hash, role: role || 'person' });
    res.json({ id: user._id });
  } catch(e) { res.status(400).json({ error: e.message }); }
});

// login
app.post('/api/auth/login', async (req,res) => {
  try {
    const { email, password } = req.body;
    if(!email||!password) return res.status(400).json({ error: 'email & password required' });
    const user = await User.findOne({ email });
    if(!user) return res.status(400).json({ error: 'No user' });
    const ok = await bcrypt.compare(password, user.passwordHash);
    if(!ok) return res.status(400).json({ error: 'Wrong creds' });
    const token = jwt.sign({ id: user._id }, JWT_SECRET, { expiresIn: '7d' });
    res.json({ token, role: user.role, name: user.name, points: user.points });
  } catch(e){ res.status(400).json({ error: e.message }); }
});

// create report (person or member)
app.post('/api/reports', auth(['person','member']), upload.single('photo'), async (req,res) => {
  try {
    const { lat, lng, description, severity } = req.body;
    if(!lat||!lng) return res.status(400).json({ error: 'lat & lng required' });

    // absolute URL for frontend
    const photoUrl = req.file ? `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}` : null;

    // duplicate check within 30m (approx)
    const recent = await Report.find();
    let isDuplicate = false;
    for(const r of recent){
      if(r.lat && r.lng){
        const dlat = (parseFloat(lat)-r.lat) * (111000);
        const dlng = (parseFloat(lng)-r.lng) * (111000);
        const dist = Math.sqrt(dlat*dlat + dlng*dlng);
        if(dist <= 30){ isDuplicate = true; break; }
      }
    }

    const pts = isDuplicate ? 0 : severityPoints(severity);
    const report = await Report.create({
      photoUrl, lat: parseFloat(lat), lng: parseFloat(lng),
      description, severity: severity || 'medium',
      status: isDuplicate ? 'duplicate' : 'reported',
      reportedBy: req.user._id,
      pointsAwarded: isDuplicate ? 0 : pts
    });

    res.json({ report, duplicate: isDuplicate });
  } catch(e){ res.status(400).json({ error: e.message }); }
});

// get all reports (member)
app.get('/api/reports', auth(['member']), async (req,res) => {
  try {
    const reports = await Report.find().populate('reportedBy','name email points').sort({ createdAt: -1 });
    res.json(reports);
  } catch(e){ res.status(400).json({ error: e.message }); }
});

// get my reports
app.get('/api/my-reports', auth(['person','member']), async (req,res) => {
  try {
    const reports = await Report.find({ reportedBy: req.user._id }).sort({ createdAt: -1 });
    res.json(reports);
  } catch(e){ res.status(400).json({ error: e.message }); }
});

// update status (member only)
app.put('/api/reports/:id/status', auth(['member']), async (req,res) => {
  try {
    const { status } = req.body;
    const r = await Report.findById(req.params.id);
    if(!r) return res.status(404).json({ error: 'Report not found' });

    const prev = r.status;
    r.status = status;
    await r.save();

    if(prev !== 'verified' && status === 'verified' && r.reportedBy){
      const user = await User.findById(r.reportedBy);
      if(user){
        const add = r.pointsAwarded || severityPoints(r.severity);
        user.points = (user.points || 0) + add;
        await user.save();
      }
    }
    if(prev === 'verified' && status !== 'verified' && r.reportedBy){
      const user = await User.findById(r.reportedBy);
      if(user){
        const sub = r.pointsAwarded || severityPoints(r.severity);
        user.points = Math.max(0, (user.points || 0) - sub);
        await user.save();
      }
    }

    res.json(r);
  } catch(e){ res.status(400).json({ error: e.message }); }
});

// give reward
app.post('/api/rewards/give', auth(['member']), async (req,res) => {
  try {
    const { userId, points } = req.body;
    if(!userId || !points) return res.status(400).json({ error: 'userId & points required' });
    const user = await User.findById(userId);
    if(!user) return res.status(404).json({ error: 'User not found' });
    user.points = (user.points || 0) + Math.max(0, parseInt(points,10));
    await user.save();
    res.json({ ok: true, points: user.points });
  } catch(e){ res.status(400).json({ error: e.message }); }
});

// redeem points (person)
app.post('/api/users/me/redeem', auth(['person']), async (req,res) => {
  try {
    const { amount } = req.body;
    const qty = Math.max(0, parseInt(amount,10) || 0);
    if(qty <= 0) return res.status(400).json({ error: 'invalid amount' });
    const user = await User.findById(req.user._id);
    if(user.points < qty) return res.status(400).json({ error: 'not enough points' });
    user.points = user.points - qty;
    await user.save();
    res.json({ ok: true, points: user.points });
  } catch(e){ res.status(400).json({ error: e.message }); }
});

// get user info
app.get('/api/users/me', auth(['person','member']), async (req,res) => {
  const u = await User.findById(req.user._id);
  res.json({ name: u.name, email: u.email, role: u.role, points: u.points, id: u._id });
});

// seed quick test users if none exist
async function seed() {
  try {
    const n = await User.countDocuments();
    if(n === 0){
      const hp = await bcrypt.hash('memberpass',10);
      const pp = await bcrypt.hash('pass123',10);
      await User.create({ name: "Test Person", email: "person@example.com", passwordHash: pp, role: "person", points: 0 });
      await User.create({ name: "Inspector", email: "member@example.com", passwordHash: hp, role: "member", points: 0 });
      console.log("Created sample users: person@example.com / member@example.com (pass123/memberpass)");
    }
  } catch(e){ console.error(e); }
}
seed();

// start
app.listen(PORT, ()=>console.log('Server running on port', PORT));
