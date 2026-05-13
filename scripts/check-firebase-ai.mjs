import { existsSync, readFileSync } from 'node:fs';
import { initializeApp } from 'firebase/app';
import { getAI, getGenerativeModel, GoogleAIBackend, VertexAIBackend } from 'firebase/ai';

const envPath = '.env.local';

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

if (!existsSync(envPath)) {
  console.error('Missing .env.local. Run npm run check:firebase first.');
  process.exit(1);
}

const env = parseEnv(readFileSync(envPath, 'utf8'));

try {
  const app = initializeApp({
    apiKey: env.VITE_FIREBASE_API_KEY,
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: env.VITE_FIREBASE_PROJECT_ID,
    appId: env.VITE_FIREBASE_APP_ID,
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID
  });

  const backend =
    env.VITE_FIREBASE_AI_BACKEND === 'googleAI'
      ? new GoogleAIBackend()
      : new VertexAIBackend(env.VITE_FIREBASE_VERTEX_LOCATION || 'us-central1');

  const model = getGenerativeModel(getAI(app, { backend }), {
    model: env.VITE_FIREBASE_AI_MODEL || 'gemini-2.5-flash'
  });

  const result = await model.generateContent('Reply with exactly: PolyWine Firebase OK');
  console.log(result.response.text());
} catch (error) {
  console.error(error?.message || error);
  process.exit(1);
}
