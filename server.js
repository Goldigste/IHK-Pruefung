require('dotenv').config();
const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const cookieParser = require('cookie-parser');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const app = express();
const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET;

// --- Security & Basics ---
app.use(helmet());
app.use(express.json());
app.use(cookieParser());

// Im Prüfungs-/Dev-Setup: CORS für dein Frontend erlauben (Origin anpassen!)
app.use(cors({
  origin: true, // z.B. "http://localhost:3000"
  credentials: true
}));

// Einfaches Rate Limiting für Login/Registrierung
const authLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 min
  max: 20
});

// --- DB init ---
const db = new sqlite3.Database('./users.db');
db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  )`);
});

// --- Helpers ---
function signToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '2h' });
}

function authMiddleware(req, res, next) {
  const token = req.cookies?.token;
  if (!token) return res.status(401).json({ error: 'Nicht eingeloggt' });
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded; // { id, username }
    next();
  } catch (e) {
    return res.status(401).json({ error: 'Session ungültig/abgelaufen' });
  }
}

// --- Routes ---

// Registrierung (für Tests/Prüfung; in Prod ggf. moderieren)
app.post('/api/register', authLimiter, async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) return res.status(400).json({ error: 'username & password benötigt' });
  try {
    const hash = await bcrypt.hash(password, 12);
    db.run(
      'INSERT INTO users (username, password_hash) VALUES (?, ?)',
      [username, hash],
      function (err) {
        if (err) {
          if (String(err).includes('UNIQUE')) {
            return res.status(409).json({ error: 'Nutzer existiert bereits' });
          }
          return res.status(500).json({ error: 'DB-Fehler' });
        }
        return res.status(201).json({ ok: true, id: this.lastID });
      }
    );
  } catch {
    return res.status(500).json({ error: 'Hashing fehlgeschlagen' });
  }
});

// Login → prüft DB, setzt httpOnly Cookie mit JWT
app.post('/api/login', authLimiter, (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) return res.status(400).json({ error: 'username & password benötigt' });

  db.get('SELECT id, username, password_hash FROM users WHERE username = ?', [username], async (err, row) => {
    if (err) return res.status(500).json({ error: 'DB-Fehler' });
    if (!row) return res.status(401).json({ error: 'Ungültige Zugangsdaten' });

    const ok = await bcrypt.compare(password, row.password_hash);
    if (!ok) return res.status(401).json({ error: 'Ungültige Zugangsdaten' });

    const token = signToken({ id: row.id, username: row.username });
    // Sichere Cookie-Einstellungen (Secure nur über HTTPS!)
    res.cookie('token', token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: false, // in Prod/CloudFront/ALB -> true setzen
      maxAge: 1000 * 60 * 60 * 2 // 2h
    });
    return res.json({ ok: true, user: { id: row.id, username: row.username } });
  });
});

// Aktueller Nutzer
app.get('/api/me', authMiddleware, (req, res) => {
  res.json({ user: req.user });
});

// Logout → Cookie leeren
app.post('/api/logout', (req, res) => {
  res.clearCookie('token', { httpOnly: true, sameSite: 'lax', secure: false });
  res.json({ ok: true });
});

app.listen(PORT, () => console.log(`Auth-Server läuft auf http://localhost:${PORT}`));
