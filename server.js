require('dotenv').config();
const express = require('express');
const session = require('express-session');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const bcrypt = require('bcryptjs');
const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const MEDIA = path.join(ROOT, 'private-media');
fs.mkdirSync(path.join(ROOT, 'data'), { recursive: true });
const db = new Database(path.join(ROOT, 'data', 'site.sqlite'));
db.pragma('journal_mode = WAL');
db.exec(`CREATE TABLE IF NOT EXISTS users (
 id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT UNIQUE NOT NULL,
 email TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL,
 status TEXT NOT NULL DEFAULT 'pending', created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
)`);

const adminUser = process.env.ADMIN_USERNAME || 'admin';
const adminPass = process.env.ADMIN_PASSWORD || 'ChangeThisAdminPassword123!';
if (!process.env.ADMIN_PASSWORD) console.warn('PERINGATAN: atur ADMIN_PASSWORD melalui environment sebelum dipublikasikan.');
const adminHash = bcrypt.hashSync(adminPass, 12);

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: '20kb' }));
app.use(express.urlencoded({ extended: false }));
app.use(session({
  name: 'anggi.sid', secret: process.env.SESSION_SECRET || 'dev-only-change-this-session-secret',
  resave: false, saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 1000 * 60 * 60 * 8 }
}));
app.use(express.static(path.join(ROOT, 'public')));
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false });
const clean = s => String(s || '').trim();
const requireMember = (req, res, next) => {
  if (req.session.user && req.session.user.role === 'member' && req.session.user.status === 'approved') return next();
  return res.status(401).json({ error: 'Silakan login menggunakan akun yang sudah disetujui.' });
};
const requireAdmin = (req, res, next) => req.session.user?.role === 'admin' ? next() : res.status(403).json({ error: 'Khusus admin.' });

app.post('/api/register', authLimiter, async (req, res) => {
  const username = clean(req.body.username), email = clean(req.body.email).toLowerCase(), password = String(req.body.password || '');
  if (!/^[a-zA-Z0-9_]{3,24}$/.test(username)) return res.status(400).json({ error: 'Username 3–24 karakter, hanya huruf, angka, dan garis bawah.' });
  if (!/^[^\s@]+@gmail\.com$/i.test(email)) return res.status(400).json({ error: 'Masukkan alamat Gmail yang valid.' });
  if (password.length < 10) return res.status(400).json({ error: 'Password minimal 10 karakter.' });
  const hash = await bcrypt.hash(password, 12);
  try {
    db.prepare('INSERT INTO users (username,email,password_hash) VALUES (?,?,?)').run(username, email, hash);
    res.json({ message: 'Pendaftaran berhasil. Tunggu admin menyetujui akunmu sebelum login.' });
  } catch { res.status(409).json({ error: 'Username atau Gmail sudah terdaftar.' }); }
});

app.post('/api/login', authLimiter, async (req, res) => {
  const username = clean(req.body.username), password = String(req.body.password || '');
  if (username === adminUser && await bcrypt.compare(password, adminHash)) {
    req.session.user = { role: 'admin', username: adminUser };
    return res.json({ role: 'admin', redirect: '/admin.html' });
  }
  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
  if (!user || !(await bcrypt.compare(password, user.password_hash))) return res.status(401).json({ error: 'Username atau password salah.' });
  if (user.status !== 'approved') return res.status(403).json({ error: user.status === 'rejected' ? 'Pendaftaran akun ditolak admin.' : 'Akun masih menunggu persetujuan admin.' });
  req.session.user = { role: 'member', id: user.id, username: user.username, status: user.status };
  res.json({ role: 'member', redirect: '/member.html' });
});
app.get('/api/me', (req,res) => res.json({ user: req.session.user || null }));
app.post('/api/logout', (req,res) => req.session.destroy(() => res.json({ message: 'Berhasil logout.' })));

app.get('/api/admin/users', requireAdmin, (req,res) => {
  res.json(db.prepare('SELECT id,username,email,status,created_at FROM users ORDER BY created_at DESC').all());
});
app.post('/api/admin/users/:id/status', requireAdmin, (req,res) => {
  const status = req.body.status;
  if (!['approved','rejected','pending'].includes(status)) return res.status(400).json({error:'Status tidak valid.'});
  const result = db.prepare('UPDATE users SET status=? WHERE id=?').run(status, Number(req.params.id));
  if (!result.changes) return res.status(404).json({error:'Akun tidak ditemukan.'});
  res.json({message:'Status akun diperbarui.'});
});

const mediaItems = [
  {name:'Foto eksklusif 01',type:'image',file:'photo-1.webp'},
  {name:'Foto eksklusif 02',type:'image',file:'photo-2.webp'},
  {name:'Foto eksklusif 03',type:'image',file:'photo-3.webp'},
  {name:'Foto eksklusif 04',type:'image',file:'photo-4.webp'},
  {name:'Video privat 01',type:'video',file:'video-1.mp4'},
  {name:'Video privat 02',type:'video',file:'video-2.mp4'}
];
app.get('/api/media', requireMember, (req,res) => res.json(mediaItems.map((m,i)=>({...m,id:i,url:'/api/media/'+i}))));
app.get('/api/media/:id', requireMember, (req,res) => {
  const item = mediaItems[Number(req.params.id)];
  if (!item) return res.sendStatus(404);
  const file = path.join(MEDIA, item.file);
  if (!file.startsWith(MEDIA + path.sep) || !fs.existsSync(file)) return res.sendStatus(404);
  res.sendFile(file);
});

app.listen(PORT, () => console.log(`ANGGI EXCLUSIVE berjalan di http://localhost:${PORT}`));
