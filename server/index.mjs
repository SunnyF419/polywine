import { createServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const dataDir = join(rootDir, 'data');
const publicDir = join(rootDir, 'dist');
const port = Number(process.env.PORT || 8787);
const shouldServeStatic = process.env.NODE_ENV === 'production' || existsSync(publicDir);

mkdirSync(dataDir, { recursive: true });
const db = new DatabaseSync(join(dataDir, 'polywine.sqlite'));
db.exec('PRAGMA foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  role TEXT NOT NULL,
  major TEXT,
  year TEXT,
  favorite_wine TEXT NOT NULL,
  favorite_grapes TEXT,
  bio TEXT NOT NULL,
  avatar_url TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS tasting_notes (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  wine_name TEXT NOT NULL,
  producer TEXT,
  vintage TEXT,
  region TEXT,
  rating INTEGER NOT NULL,
  notes TEXT NOT NULL,
  image_url TEXT,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS connections (
  requester_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  receiver_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (requester_id, receiver_id)
);

CREATE TABLE IF NOT EXISTS buddy_messages (
  id TEXT PRIMARY KEY,
  sender_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  receiver_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS reports (
  id TEXT PRIMARY KEY,
  reporter_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  reason TEXT NOT NULL,
  details TEXT,
  status TEXT NOT NULL DEFAULT 'open',
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS blocks (
  blocker_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  blocked_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (blocker_id, blocked_id)
);
`);

const id = () => randomBytes(16).toString('hex');
const hashPassword = (password) => {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
};
const verifyPassword = (password, stored) => {
  const [salt, hash] = stored.split(':');
  const actual = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, 'hex');
  return actual.length === expected.length && timingSafeEqual(actual, expected);
};

const count = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
if (count === 0) {
  const seedUsers = [
    ['seed-1', 'sarah@polyu.edu.hk', 'Sarah L.', 'Student', 'Hotel Management', 'Year 2', 'Red', 'Sangiovese, Nebbiolo', 'Exploring bold reds from Tuscany.', 'https://picsum.photos/seed/sarah/200/200'],
    ['seed-2', 'wong@polyu.edu.hk', 'Prof. Wong', 'Staff', 'Engineering', 'Faculty', 'White', 'Riesling, Gruner Veltliner', 'Collector of German Rieslings.', 'https://picsum.photos/seed/wong/200/200'],
    ['seed-3', 'david@polyu.edu.hk', 'David C.', 'Alumni', 'Design', 'Graduated', 'Sparkling', 'Chardonnay, Pinot Noir', 'Champagne always tastes better with friends.', 'https://picsum.photos/seed/david/200/200'],
    ['seed-4', 'emily@polyu.edu.hk', 'Emily Z.', 'Student', 'Business', 'Year 3', 'Rose', 'Grenache, Syrah', 'Love summer wines and rooftops.', 'https://picsum.photos/seed/emily/200/200']
  ];
  const insertUser = db.prepare(`INSERT INTO users
    (id, email, password_hash, name, role, major, year, favorite_wine, favorite_grapes, bio, avatar_url, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const insertNote = db.prepare(`INSERT INTO tasting_notes
    (id, user_id, wine_name, producer, vintage, region, rating, notes, image_url, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const now = Date.now();
  for (const user of seedUsers) {
    insertUser.run(...user.slice(0, 2), hashPassword('polywine123'), ...user.slice(2), now);
  }
  insertNote.run('note-1', 'seed-2', 'Bordeaux 2015', 'Chateau Campus', '2015', 'Bordeaux', 4, 'Notes of leather, cherry and cedar with a polished finish.', null, now - 3600000);
  insertNote.run('note-2', 'seed-1', 'Chianti Classico', 'Castello PolyU', '2020', 'Tuscany', 5, 'Bright acidity, red cherry and savory herbs. Great with tomato-based dishes.', null, now - 7200000);
}

const json = (res, status, payload) => {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS'
  });
  res.end(body);
};

const readBody = async (req) => {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  if (!chunks.length) return {};
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
};

const publicUser = (row) => row && ({
  id: row.id,
  email: row.email,
  name: row.name,
  role: row.role,
  major: row.major,
  year: row.year,
  favoriteWine: row.favorite_wine,
  favoriteGrapes: row.favorite_grapes,
  bio: row.bio,
  avatarUrl: row.avatar_url
});

const noteDto = (row) => ({
  id: row.id,
  wineName: row.wine_name,
  producer: row.producer,
  vintage: row.vintage,
  region: row.region,
  rating: row.rating,
  notes: row.notes,
  imageUrl: row.image_url,
  timestamp: row.created_at,
  author: row.author_name ? {
    id: row.user_id,
    name: row.author_name,
    avatarUrl: row.author_avatar
  } : undefined
});

const connectionStatus = (viewerId, otherId) => {
  if (!viewerId) return 'none';
  const row = db.prepare(`
    SELECT * FROM connections
    WHERE (requester_id = ? AND receiver_id = ?)
       OR (requester_id = ? AND receiver_id = ?)
  `).get(viewerId, otherId, otherId, viewerId);
  if (!row) return 'none';
  if (row.status === 'connected') return 'connected';
  return row.requester_id === viewerId ? 'pending_sent' : 'pending_received';
};

const messageDto = (row) => ({
  id: row.id,
  senderId: row.sender_id,
  receiverId: row.receiver_id,
  body: row.body,
  timestamp: row.created_at,
  senderName: row.sender_name
});

const isBlockedBetween = (userId, otherId) => {
  if (!userId || !otherId) return false;
  return Boolean(db.prepare(`
    SELECT 1 FROM blocks
    WHERE (blocker_id = ? AND blocked_id = ?)
       OR (blocker_id = ? AND blocked_id = ?)
  `).get(userId, otherId, otherId, userId));
};

const validateReportTarget = (reporterId, targetType, targetId) => {
  if (targetType === 'user') {
    const user = db.prepare('SELECT id FROM users WHERE id = ?').get(targetId);
    if (!user) return 'User not found';
    if (targetId === reporterId) return 'You cannot report yourself';
    return '';
  }

  if (targetType === 'tasting_note') {
    const note = db.prepare('SELECT id FROM tasting_notes WHERE id = ?').get(targetId);
    return note ? '' : 'Tasting note not found';
  }

  if (targetType === 'message') {
    const message = db.prepare('SELECT * FROM buddy_messages WHERE id = ?').get(targetId);
    if (!message) return 'Message not found';
    if (message.sender_id !== reporterId && message.receiver_id !== reporterId) {
      return 'You can only report messages in your conversations';
    }
    return '';
  }

  return 'Unsupported report target';
};

const currentUser = (req) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return null;
  const row = db.prepare(`
    SELECT users.* FROM sessions
    JOIN users ON users.id = sessions.user_id
    WHERE sessions.token = ?
  `).get(token);
  return row || null;
};

const requireUser = (req, res) => {
  const user = currentUser(req);
  if (!user) json(res, 401, { error: 'Authentication required' });
  return user;
};

const handleApi = async (req, res, path) => {
  if (req.method === 'OPTIONS') return json(res, 204, {});

  if (req.method === 'GET' && path === '/api/health') {
    return json(res, 200, { ok: true, app: 'polywine' });
  }

  if (req.method === 'POST' && path === '/api/auth/register') {
    const body = await readBody(req);
    if (!body.email || !body.password || !body.name) {
      return json(res, 400, { error: 'Email, password and name are required' });
    }
    const user = {
      id: id(),
      email: String(body.email).toLowerCase(),
      passwordHash: hashPassword(String(body.password)),
      name: String(body.name),
      role: body.role || 'Student',
      major: body.major || '',
      year: body.year || 'Year 1',
      favoriteWine: body.favoriteWine || 'Red',
      favoriteGrapes: body.favoriteGrapes || '',
      bio: body.bio || 'New wine enthusiast.',
      avatarUrl: body.avatarUrl || `https://ui-avatars.com/api/?name=${encodeURIComponent(body.name)}&background=dd5265&color=fff`
    };
    try {
      db.prepare(`INSERT INTO users
        (id, email, password_hash, name, role, major, year, favorite_wine, favorite_grapes, bio, avatar_url, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(user.id, user.email, user.passwordHash, user.name, user.role, user.major, user.year, user.favoriteWine, user.favoriteGrapes, user.bio, user.avatarUrl, Date.now());
    } catch {
      return json(res, 409, { error: 'This email is already registered' });
    }
    const token = id();
    db.prepare('INSERT INTO sessions (token, user_id, created_at) VALUES (?, ?, ?)').run(token, user.id, Date.now());
    return json(res, 201, { token, user: publicUser(db.prepare('SELECT * FROM users WHERE id = ?').get(user.id)) });
  }

  if (req.method === 'POST' && path === '/api/auth/login') {
    const body = await readBody(req);
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(String(body.email || '').toLowerCase());
    if (!user || !verifyPassword(String(body.password || ''), user.password_hash)) {
      return json(res, 401, { error: 'Invalid email or password' });
    }
    const token = id();
    db.prepare('INSERT INTO sessions (token, user_id, created_at) VALUES (?, ?, ?)').run(token, user.id, Date.now());
    return json(res, 200, { token, user: publicUser(user) });
  }

  if (req.method === 'GET' && path === '/api/me') {
    const user = requireUser(req, res);
    if (!user) return;
    return json(res, 200, { user: publicUser(user) });
  }

  if (req.method === 'DELETE' && path === '/api/me') {
    const user = requireUser(req, res);
    if (!user) return;
    db.prepare('DELETE FROM users WHERE id = ?').run(user.id);
    return json(res, 200, { ok: true });
  }

  if (req.method === 'GET' && path === '/api/buddies') {
    const viewer = currentUser(req);
    const users = db.prepare('SELECT * FROM users WHERE id != ? ORDER BY created_at DESC').all(viewer?.id || '');
    return json(res, 200, {
      users: users
        .filter((user) => !isBlockedBetween(viewer?.id, user.id))
        .map((user) => ({
          ...publicUser(user),
          connectionStatus: connectionStatus(viewer?.id, user.id)
        }))
    });
  }

  if (req.method === 'POST' && path.startsWith('/api/buddies/') && path.endsWith('/connect')) {
    const user = requireUser(req, res);
    if (!user) return;
    const buddyId = path.split('/')[3];
    if (buddyId === user.id) return json(res, 400, { error: 'You cannot connect with yourself' });
    const buddy = db.prepare('SELECT * FROM users WHERE id = ?').get(buddyId);
    if (!buddy) return json(res, 404, { error: 'Buddy not found' });
    if (isBlockedBetween(user.id, buddyId)) return json(res, 403, { error: 'This user is blocked' });
    const existing = db.prepare(`
      SELECT * FROM connections
      WHERE (requester_id = ? AND receiver_id = ?)
         OR (requester_id = ? AND receiver_id = ?)
    `).get(user.id, buddyId, buddyId, user.id);
    if (!existing) {
      db.prepare('INSERT INTO connections (requester_id, receiver_id, status, created_at) VALUES (?, ?, ?, ?)')
        .run(user.id, buddyId, 'pending', Date.now());
    } else if (existing.receiver_id === user.id && existing.status === 'pending') {
      db.prepare('UPDATE connections SET status = ?, created_at = ? WHERE requester_id = ? AND receiver_id = ?')
        .run('connected', Date.now(), existing.requester_id, existing.receiver_id);
    }
    return json(res, 200, { status: connectionStatus(user.id, buddyId) });
  }

  if (req.method === 'GET' && path.startsWith('/api/buddies/') && path.endsWith('/messages')) {
    const user = requireUser(req, res);
    if (!user) return;
    const buddyId = path.split('/')[3];
    if (isBlockedBetween(user.id, buddyId)) return json(res, 403, { error: 'This conversation is blocked' });
    const messages = db.prepare(`
      SELECT buddy_messages.*, users.name AS sender_name
      FROM buddy_messages
      JOIN users ON users.id = buddy_messages.sender_id
      WHERE (sender_id = ? AND receiver_id = ?)
         OR (sender_id = ? AND receiver_id = ?)
      ORDER BY created_at ASC
      LIMIT 100
    `).all(user.id, buddyId, buddyId, user.id);
    return json(res, 200, { messages: messages.map(messageDto) });
  }

  if (req.method === 'POST' && path.startsWith('/api/buddies/') && path.endsWith('/messages')) {
    const user = requireUser(req, res);
    if (!user) return;
    const buddyId = path.split('/')[3];
    const body = await readBody(req);
    const text = String(body.body || '').trim();
    if (!text) return json(res, 400, { error: 'Message cannot be empty' });
    const buddy = db.prepare('SELECT * FROM users WHERE id = ?').get(buddyId);
    if (!buddy) return json(res, 404, { error: 'Buddy not found' });
    if (isBlockedBetween(user.id, buddyId)) return json(res, 403, { error: 'This user is blocked' });
    const messageId = id();
    db.prepare('INSERT INTO buddy_messages (id, sender_id, receiver_id, body, created_at) VALUES (?, ?, ?, ?, ?)')
      .run(messageId, user.id, buddyId, text, Date.now());
    const message = db.prepare(`
      SELECT buddy_messages.*, users.name AS sender_name
      FROM buddy_messages
      JOIN users ON users.id = buddy_messages.sender_id
      WHERE buddy_messages.id = ?
    `).get(messageId);
    return json(res, 201, { message: messageDto(message) });
  }

  if (req.method === 'GET' && path === '/api/feed') {
    const viewer = currentUser(req);
    const notes = db.prepare(`
      SELECT tasting_notes.*, users.name AS author_name, users.avatar_url AS author_avatar
      FROM tasting_notes
      JOIN users ON users.id = tasting_notes.user_id
      ORDER BY tasting_notes.created_at DESC
      LIMIT 20
    `).all();
    return json(res, 200, {
      items: notes
        .filter((note) => !isBlockedBetween(viewer?.id, note.user_id))
        .map(noteDto)
    });
  }

  if (req.method === 'GET' && path === '/api/tasting-notes') {
    const user = requireUser(req, res);
    if (!user) return;
    const notes = db.prepare('SELECT * FROM tasting_notes WHERE user_id = ? ORDER BY created_at DESC').all(user.id);
    return json(res, 200, { notes: notes.map(noteDto) });
  }

  if (req.method === 'POST' && path === '/api/tasting-notes') {
    const user = requireUser(req, res);
    if (!user) return;
    const body = await readBody(req);
    if (!body.wineName || !body.notes) return json(res, 400, { error: 'Wine name and notes are required' });
    const noteId = id();
    db.prepare(`INSERT INTO tasting_notes
      (id, user_id, wine_name, producer, vintage, region, rating, notes, image_url, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run(noteId, user.id, body.wineName, body.producer || '', body.vintage || '', body.region || '', Number(body.rating || 0), body.notes, body.imageUrl || null, Date.now());
    const note = db.prepare('SELECT * FROM tasting_notes WHERE id = ?').get(noteId);
    return json(res, 201, { note: noteDto(note) });
  }

  if (req.method === 'POST' && path === '/api/reports') {
    const user = requireUser(req, res);
    if (!user) return;
    const body = await readBody(req);
    const targetType = String(body.targetType || '').trim();
    const targetId = String(body.targetId || '').trim();
    const reason = String(body.reason || '').trim();
    const details = String(body.details || '').trim();
    const allowedReasons = new Set(['spam', 'harassment', 'hate_abuse', 'sexual_inappropriate', 'underage_alcohol', 'other']);
    if (!targetType || !targetId || !allowedReasons.has(reason)) {
      return json(res, 400, { error: 'A valid report target and reason are required' });
    }
    const targetError = validateReportTarget(user.id, targetType, targetId);
    if (targetError) return json(res, 400, { error: targetError });
    const recent = db.prepare(`
      SELECT id FROM reports
      WHERE reporter_id = ? AND target_type = ? AND target_id = ? AND created_at > ?
    `).get(user.id, targetType, targetId, Date.now() - 3600000);
    if (recent) return json(res, 429, { error: 'You have already reported this recently' });
    const reportId = id();
    db.prepare(`
      INSERT INTO reports (id, reporter_id, target_type, target_id, reason, details, status, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(reportId, user.id, targetType, targetId, reason, details || null, 'open', Date.now());
    return json(res, 201, { report: { id: reportId, status: 'open' } });
  }

  if (req.method === 'POST' && path === '/api/blocks') {
    const user = requireUser(req, res);
    if (!user) return;
    const body = await readBody(req);
    const blockedUserId = String(body.blockedUserId || '').trim();
    if (!blockedUserId || blockedUserId === user.id) {
      return json(res, 400, { error: 'A valid user is required' });
    }
    const blocked = db.prepare('SELECT id FROM users WHERE id = ?').get(blockedUserId);
    if (!blocked) return json(res, 404, { error: 'User not found' });
    db.prepare('INSERT OR IGNORE INTO blocks (blocker_id, blocked_id, created_at) VALUES (?, ?, ?)')
      .run(user.id, blockedUserId, Date.now());
    return json(res, 201, { block: { blockedUserId } });
  }

  if (req.method === 'DELETE' && path.startsWith('/api/blocks/')) {
    const user = requireUser(req, res);
    if (!user) return;
    const blockedUserId = decodeURIComponent(path.split('/')[3] || '');
    db.prepare('DELETE FROM blocks WHERE blocker_id = ? AND blocked_id = ?').run(user.id, blockedUserId);
    return json(res, 200, { ok: true });
  }

  return json(res, 404, { error: 'Not found' });
};

const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

const serveStatic = (req, res, pathname) => {
  let filePath = join(publicDir, pathname === '/' ? 'index.html' : pathname);
  if (!filePath.startsWith(publicDir)) {
    res.writeHead(403);
    return res.end();
  }
  if (!existsSync(filePath) || statSync(filePath).isDirectory()) {
    filePath = join(publicDir, 'index.html');
  }
  if (!existsSync(filePath)) return json(res, 404, { error: 'Build the frontend first with npm run build' });
  const data = readFileSync(filePath);
  res.writeHead(200, { 'Content-Type': contentTypes[extname(filePath)] || 'application/octet-stream' });
  res.end(data);
};

createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', `http://${req.headers.host}`);
    if (url.pathname.startsWith('/api/')) {
      return await handleApi(req, res, url.pathname);
    }
    if (shouldServeStatic) return serveStatic(req, res, url.pathname);
    return json(res, 200, { ok: true, message: 'PolyWine API is running. Start Vite for the web UI.' });
  } catch (error) {
    console.error(error);
    return json(res, 500, { error: 'Internal server error' });
  }
}).listen(port, () => {
  console.log(`PolyWine API listening on http://localhost:${port}`);
});
