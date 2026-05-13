import { createServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const dataDir = process.env.DATA_DIR ? resolve(process.env.DATA_DIR) : join(rootDir, 'data');
const databasePath = process.env.DATABASE_PATH ? resolve(process.env.DATABASE_PATH) : join(dataDir, 'polywine.sqlite');
const publicDir = join(rootDir, 'dist');
const port = Number(process.env.PORT || 8787);
const maxBodyBytes = Number(process.env.MAX_BODY_BYTES || 10 * 1024 * 1024);
const shouldServeStatic = process.env.NODE_ENV === 'production' || existsSync(publicDir);
const corsOrigins = (process.env.CORS_ORIGIN || [
  'https://polywine.vercel.app',
  'capacitor://localhost',
  'ionic://localhost',
  'http://localhost:3000',
  'http://localhost:5173',
  'http://localhost:4173',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:4173'
].join(','))
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
const adminToken = process.env.ADMIN_TOKEN || '';
const maxImageDataUrlBytes = Number(process.env.MAX_IMAGE_DATA_URL_BYTES || 6 * 1024 * 1024);

mkdirSync(dirname(databasePath), { recursive: true });
const db = new DatabaseSync(databasePath);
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
  legal_age_confirmed_at INTEGER,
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
  reviewed_at INTEGER,
  reviewer_note TEXT,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS blocks (
  blocker_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  blocked_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (blocker_id, blocked_id)
);
`);

const reportColumns = new Set(db.prepare('PRAGMA table_info(reports)').all().map((column) => column.name));
if (!reportColumns.has('reviewed_at')) db.exec('ALTER TABLE reports ADD COLUMN reviewed_at INTEGER');
if (!reportColumns.has('reviewer_note')) db.exec('ALTER TABLE reports ADD COLUMN reviewer_note TEXT');

const userColumns = new Set(db.prepare('PRAGMA table_info(users)').all().map((column) => column.name));
if (!userColumns.has('legal_age_confirmed_at')) db.exec('ALTER TABLE users ADD COLUMN legal_age_confirmed_at INTEGER');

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

const allowSeedData = process.env.ENABLE_SEED === 'true'
  || (process.env.NODE_ENV !== 'production' && process.env.ENABLE_SEED !== 'false');
const seedDemoPassword = process.env.SEED_DEMO_PASSWORD;
const count = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
if (allowSeedData && count === 0 && seedDemoPassword) {
  const seedUsers = [
    ['seed-1', 'sarah@polyu.edu.hk', 'Sarah L.', 'Student', 'Hotel Management', 'Year 2', 'Red', 'Sangiovese, Nebbiolo', 'Exploring bold reds from Tuscany.', '/icons/icon.svg'],
    ['seed-2', 'wong@polyu.edu.hk', 'Prof. Wong', 'Staff', 'Engineering', 'Faculty', 'White', 'Riesling, Gruner Veltliner', 'Collector of German Rieslings.', '/icons/icon.svg'],
    ['seed-3', 'david@polyu.edu.hk', 'David C.', 'Alumni', 'Design', 'Graduated', 'Sparkling', 'Chardonnay, Pinot Noir', 'Champagne always tastes better with friends.', '/icons/icon.svg'],
    ['seed-4', 'emily@polyu.edu.hk', 'Emily Z.', 'Student', 'Business', 'Year 3', 'Rose', 'Grenache, Syrah', 'Love summer wines and rooftops.', '/icons/icon.svg']
  ];
  const insertUser = db.prepare(`INSERT INTO users
    (id, email, password_hash, name, role, major, year, favorite_wine, favorite_grapes, bio, avatar_url, legal_age_confirmed_at, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const insertNote = db.prepare(`INSERT INTO tasting_notes
    (id, user_id, wine_name, producer, vintage, region, rating, notes, image_url, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  const now = Date.now();
  for (const user of seedUsers) {
    insertUser.run(...user.slice(0, 2), hashPassword(seedDemoPassword), ...user.slice(2), now, now);
  }
  insertNote.run('note-1', 'seed-2', 'Bordeaux 2015', 'Chateau Campus', '2015', 'Bordeaux', 4, 'Notes of leather, cherry and cedar with a polished finish.', null, now - 3600000);
  insertNote.run('note-2', 'seed-1', 'Chianti Classico', 'Castello PolyU', '2020', 'Tuscany', 5, 'Bright acidity, red cherry and savory herbs. Great with tomato-based dishes.', null, now - 7200000);
} else if (allowSeedData && count === 0) {
  console.warn('Seed data skipped. Set SEED_DEMO_PASSWORD for local development seed accounts.');
}

const json = (res, status, payload) => {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
};

const applyCors = (req, res) => {
  const origin = req.headers.origin;
  res.setHeader('Vary', 'Origin');
  if (!origin || (!corsOrigins.includes(origin) && !corsOrigins.includes('*'))) {
    return false;
  }
  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PATCH,PUT,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization,X-Admin-Token');
  return true;
};

const handleOptions = (req, res) => {
  applyCors(req, res);
  res.setHeader('Access-Control-Max-Age', '86400');
  res.writeHead(204);
  res.end();
};

const validationError = (message) => {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
};

const blockedTextPatterns = [
  /https?:\/\/\S+.*https?:\/\/\S+.*https?:\/\/\S+/i,
  /\b(?:buy|sell|sale|deliver|delivery|ship|shipping)\s+(?:alcohol|wine|liquor|beer|spirits)\b/i,
  /\b(?:alcohol|wine|liquor|beer|spirits)\s+(?:for\s+sale|delivery|shipping|pickup)\b/i,
  /\b(?:underage|minor|kids?)\s+(?:drinking|alcohol|wine|liquor|beer)\b/i,
  /\b(?:fake\s*id|no\s*id|without\s*id)\b/i,
  /\b(?:hate\s+speech|kill\s+yourself|sexual\s+content|explicit\s+content)\b/i,
  /\b(?:harass|stalk|threaten)\b/i,
  /\b(?:spam|promo\s+code|free\s+money|casino|crypto\s+giveaway)\b/i
];

const normalizeText = (value) => String(value || '').replace(/\s+/g, ' ').trim();

const validateText = (value, { label, max = 500, required = false } = {}) => {
  const text = normalizeText(value);
  if (required && !text) throw validationError(`${label} is required`);
  if (text.length > max) throw validationError(`${label} must be ${max} characters or less`);
  const urlCount = (text.match(/https?:\/\/|www\./gi) || []).length;
  if (urlCount > 2) throw validationError(`${label} contains too many links`);
  if (blockedTextPatterns.some((pattern) => pattern.test(text))) {
    throw validationError(`${label} appears to violate the community guidelines`);
  }
  return text;
};

const validateImageDataUrl = (value, label) => {
  if (!value) return '';
  const image = String(value);
  if (!image.startsWith('data:image/')) throw validationError(`${label} must be an uploaded image`);
  if (!/^data:image\/(png|jpeg|jpg|webp);base64,/i.test(image)) {
    throw validationError(`${label} must be a PNG, JPEG, or WEBP image`);
  }
  if (Buffer.byteLength(image, 'utf8') > maxImageDataUrlBytes) {
    throw validationError(`${label} is too large`);
  }
  return image;
};

const profileRoleOptions = new Set(['Student', 'Staff', 'Alumni']);
const profileYearOptions = new Set(['Year 1', 'Year 2', 'Year 3', 'Year 4', 'Graduated']);
const profileWineOptions = new Set(['Red', 'White', 'Rosé', 'Sparkling', 'Dessert', 'Fortified']);

const validateProfileImage = (value) => {
  const avatarUrl = String(value || '').trim();
  if (!avatarUrl) return '/icons/icon.svg';
  if (avatarUrl === '/icons/icon.svg') return avatarUrl;
  return validateImageDataUrl(avatarUrl, 'Profile photo');
};

const requireAdmin = (req, res) => {
  if (!adminToken) {
    json(res, 503, { error: 'Admin moderation is not configured' });
    return false;
  }
  if (req.headers['x-admin-token'] !== adminToken) {
    json(res, 401, { error: 'Admin authentication required' });
    return false;
  }
  return true;
};

const readBody = async (req) => {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > maxBodyBytes) {
      const error = new Error('Request body too large');
      error.statusCode = 413;
      throw error;
    }
    chunks.push(chunk);
  }
  if (!chunks.length) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    const error = new Error('Invalid JSON body');
    error.statusCode = 400;
    throw error;
  }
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
  if (req.method === 'GET' && path === '/api/health') {
    return json(res, 200, { ok: true, app: 'polywine' });
  }

  if (req.method === 'GET' && path === '/api/admin/reports') {
    if (!requireAdmin(req, res)) return;
    const reports = db.prepare(`
      SELECT reports.*, users.email AS reporter_email, users.name AS reporter_name
      FROM reports
      LEFT JOIN users ON users.id = reports.reporter_id
      ORDER BY reports.created_at DESC
      LIMIT 100
    `).all();
    return json(res, 200, {
      reports: reports.map((report) => ({
        id: report.id,
        reporterUserId: report.reporter_id,
        reporterEmail: report.reporter_email,
        reporterName: report.reporter_name,
        targetType: report.target_type,
        targetId: report.target_id,
        reason: report.reason,
        details: report.details,
        status: report.status,
        createdAt: report.created_at,
        reviewedAt: report.reviewed_at,
        reviewerNote: report.reviewer_note
      }))
    });
  }

  if (req.method === 'PATCH' && path.startsWith('/api/admin/reports/')) {
    if (!requireAdmin(req, res)) return;
    const reportId = decodeURIComponent(path.split('/')[4] || '');
    const body = await readBody(req);
    const allowedStatuses = new Set(['open', 'reviewing', 'resolved', 'dismissed']);
    const status = normalizeText(body.status || 'reviewing');
    if (!allowedStatuses.has(status)) return json(res, 400, { error: 'Invalid report status' });
    const reviewerNote = validateText(body.reviewerNote || '', {
      label: 'Reviewer note',
      max: 1000,
      required: false
    });
    const report = db.prepare('SELECT * FROM reports WHERE id = ?').get(reportId);
    if (!report) return json(res, 404, { error: 'Report not found' });
    if (body.action === 'delete_target') {
      if (report.target_type === 'tasting_note') {
        db.prepare('DELETE FROM tasting_notes WHERE id = ?').run(report.target_id);
      } else if (report.target_type === 'message') {
        db.prepare('DELETE FROM buddy_messages WHERE id = ?').run(report.target_id);
      } else if (report.target_type === 'user') {
        db.prepare('DELETE FROM users WHERE id = ?').run(report.target_id);
      } else {
        return json(res, 400, { error: 'This report target cannot be deleted' });
      }
    }
    const result = db.prepare(`
      UPDATE reports
      SET status = ?, reviewed_at = ?, reviewer_note = ?
      WHERE id = ?
    `).run(status, Date.now(), reviewerNote || null, reportId);
    if (!result.changes) return json(res, 404, { error: 'Report not found' });
    return json(res, 200, { ok: true });
  }

  if (req.method === 'POST' && path === '/api/auth/register') {
    const body = await readBody(req);
    if (!body.email || !body.password || !body.name) {
      return json(res, 400, { error: 'Email, password and name are required' });
    }
    if (!body.legalDrinkingAgeAccepted) {
      return json(res, 400, { error: 'Please confirm you are of legal drinking age and agree to follow local laws' });
    }
    const user = {
      id: id(),
      email: validateText(body.email, { label: 'Email', max: 160, required: true }).toLowerCase(),
      passwordHash: hashPassword(String(body.password)),
      name: validateText(body.name, { label: 'Display name', max: 80, required: true }),
      role: validateText(body.role || 'Student', { label: 'Role', max: 40, required: true }),
      major: validateText(body.major || '', { label: 'Major', max: 100, required: false }),
      year: validateText(body.year || 'Year 1', { label: 'Year', max: 40, required: true }),
      favoriteWine: validateText(body.favoriteWine || 'Red', { label: 'Favorite wine', max: 40, required: true }),
      favoriteGrapes: validateText(body.favoriteGrapes || '', { label: 'Favorite grapes', max: 120, required: false }),
      bio: validateText(body.bio || 'New wine enthusiast.', { label: 'Bio', max: 300, required: false }) || 'New wine enthusiast.',
      avatarUrl: validateImageDataUrl(body.avatarUrl, 'Profile photo') || '/icons/icon.svg'
    };
    try {
      db.prepare(`INSERT INTO users
        (id, email, password_hash, name, role, major, year, favorite_wine, favorite_grapes, bio, avatar_url, legal_age_confirmed_at, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
        .run(user.id, user.email, user.passwordHash, user.name, user.role, user.major, user.year, user.favoriteWine, user.favoriteGrapes, user.bio, user.avatarUrl, Date.now(), Date.now());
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

  if (req.method === 'PATCH' && path === '/api/me/profile') {
    const user = requireUser(req, res);
    if (!user) return;
    const body = await readBody(req);
    const profile = {
      name: validateText(body.name, { label: 'Display name', max: 80, required: true }),
      role: validateText(body.role || user.role || 'Student', { label: 'Role', max: 40, required: true }),
      major: validateText(body.major || '', { label: 'Major', max: 100, required: false }),
      year: validateText(body.year || user.year || 'Year 1', { label: 'Year', max: 40, required: true }),
      favoriteWine: validateText(body.favoriteWine || user.favorite_wine || 'Red', { label: 'Favorite wine', max: 40, required: true }),
      favoriteGrapes: validateText(body.favoriteGrapes || '', { label: 'Favorite grapes', max: 120, required: false }),
      bio: validateText(body.bio || '', { label: 'Bio', max: 300, required: false }) || 'New wine enthusiast.',
      avatarUrl: validateProfileImage(body.avatarUrl || user.avatar_url)
    };
    if (!profileRoleOptions.has(profile.role)) return json(res, 400, { error: 'Role is not supported' });
    if (!profileYearOptions.has(profile.year)) return json(res, 400, { error: 'Year is not supported' });
    if (!profileWineOptions.has(profile.favoriteWine)) return json(res, 400, { error: 'Favorite wine is not supported' });
    db.prepare(`
      UPDATE users
      SET name = ?, role = ?, major = ?, year = ?, favorite_wine = ?, favorite_grapes = ?, bio = ?, avatar_url = ?
      WHERE id = ?
    `).run(
      profile.name,
      profile.role,
      profile.major,
      profile.year,
      profile.favoriteWine,
      profile.favoriteGrapes,
      profile.bio,
      profile.avatarUrl,
      user.id
    );
    const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(user.id);
    return json(res, 200, { user: publicUser(updated) });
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
    const text = validateText(body.body, { label: 'Message', max: 1000, required: true });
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
    const wineName = validateText(body.wineName, { label: 'Wine name', max: 120, required: true });
    const producer = validateText(body.producer || '', { label: 'Producer', max: 120, required: false });
    const vintage = validateText(body.vintage || '', { label: 'Vintage', max: 20, required: false });
    const region = validateText(body.region || '', { label: 'Region', max: 120, required: false });
    const notes = validateText(body.notes, { label: 'Tasting notes', max: 2000, required: true });
    const imageUrl = validateImageDataUrl(body.imageUrl, 'Tasting note image') || null;
    const noteId = id();
    db.prepare(`INSERT INTO tasting_notes
      (id, user_id, wine_name, producer, vintage, region, rating, notes, image_url, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
      .run(noteId, user.id, wineName, producer, vintage, region, Number(body.rating || 0), notes, imageUrl, Date.now());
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
    const details = validateText(body.details || '', { label: 'Report details', max: 1000, required: false });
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
    applyCors(req, res);
    const url = new URL(req.url || '/', `http://${req.headers.host}`);
    if (url.pathname.startsWith('/api/') && req.method === 'OPTIONS') {
      return handleOptions(req, res);
    }
    if (url.pathname.startsWith('/api/')) {
      return await handleApi(req, res, url.pathname);
    }
    if (shouldServeStatic) return serveStatic(req, res, url.pathname);
    return json(res, 200, { ok: true, message: 'PolyWine API is running. Start Vite for the web UI.' });
  } catch (error) {
    const status = error?.statusCode || 500;
    if (status >= 500) console.error(error);
    return json(res, status, { error: status >= 500 ? 'Internal server error' : error.message });
  }
}).listen(port, () => {
  console.log(`PolyWine API listening on http://localhost:${port}`);
});
