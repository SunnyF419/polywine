import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const envPath = resolve('.env.local');
const required = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_APP_ID'
];

const recommended = [
  'VITE_FIREBASE_STORAGE_BUCKET',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_AI_BACKEND',
  'VITE_FIREBASE_VERTEX_LOCATION',
  'VITE_FIREBASE_AI_MODEL',
  'VITE_FIREBASE_APPCHECK_SITE_KEY'
];

const placeholderPattern = /^(replace_|your-|your_|your\.|YOUR_|YOUR-)|project-id|app-id|sender_id|firebase_api_key|site-key/i;

const parseEnv = (content) => {
  const env = {};
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const match = trimmed.match(/^([^=]+)=(.*)$/);
    if (!match) continue;
    env[match[1].trim()] = match[2].trim().replace(/^['"]|['"]$/g, '');
  }
  return env;
};

const status = (key, value) => {
  if (!value) return 'missing';
  if (placeholderPattern.test(value)) return 'placeholder';
  return 'ok';
};

if (!existsSync(envPath)) {
  console.error('Missing .env.local. Copy .env.example to .env.local and fill in your Firebase web app config.');
  process.exit(1);
}

const env = parseEnv(readFileSync(envPath, 'utf8'));
const rows = [...required, ...recommended].map((key) => ({
  key,
  status: status(key, env[key])
}));

console.table(rows);

const brokenRequired = rows.filter((row) => required.includes(row.key) && row.status !== 'ok');
const appCheck = rows.find((row) => row.key === 'VITE_FIREBASE_APPCHECK_SITE_KEY');

if (brokenRequired.length > 0) {
  console.error('Firebase is not ready. Replace the required placeholder values in .env.local with real Firebase Web App config values.');
  process.exit(1);
}

if (appCheck?.status !== 'ok') {
  console.warn('Firebase core config looks ready, but App Check is not configured. Add VITE_FIREBASE_APPCHECK_SITE_KEY before a public launch.');
}

console.log('Firebase client config looks ready for local testing.');
