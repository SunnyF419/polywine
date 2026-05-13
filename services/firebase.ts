import { getApps, initializeApp } from 'firebase/app';
import { getAI, GoogleAIBackend, VertexAIBackend } from 'firebase/ai';
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check';

declare global {
  interface Window {
    FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean | string;
  }
}

const requiredConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

const firebaseConfig = {
  ...requiredConfig,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID
};

export const firebaseAIModelName = import.meta.env.VITE_FIREBASE_AI_MODEL || 'gemini-2.5-flash';

let appCheckInitialized = false;

const looksPlaceholder = (value: string | undefined) =>
  !value ||
  /^(replace_|your-|your_|your\.|YOUR_|YOUR-)|project-id|app-id|sender_id|firebase_api_key/i.test(value);

const validateFirebaseConfig = () => {
  const invalidKeys = Object.entries(requiredConfig)
    .filter(([, value]) => looksPlaceholder(value))
    .map(([key]) => key);

  if (invalidKeys.length > 0) {
    throw new Error(`Invalid Firebase config: ${invalidKeys.join(', ')}`);
  }
};

const initializeAppCheckIfConfigured = (firebaseApp: ReturnType<typeof initializeApp>) => {
  const siteKey = import.meta.env.VITE_FIREBASE_APPCHECK_SITE_KEY;
  if (!siteKey || looksPlaceholder(siteKey) || appCheckInitialized || typeof window === 'undefined') return;

  if (import.meta.env.VITE_FIREBASE_APPCHECK_DEBUG_TOKEN) {
    window.FIREBASE_APPCHECK_DEBUG_TOKEN = import.meta.env.VITE_FIREBASE_APPCHECK_DEBUG_TOKEN;
  }

  initializeAppCheck(firebaseApp, {
    provider: new ReCaptchaEnterpriseProvider(siteKey),
    isTokenAutoRefreshEnabled: true
  });
  appCheckInitialized = true;
};

export const getFirebaseAI = () => {
  validateFirebaseConfig();

  const firebaseApp = getApps()[0] || initializeApp(firebaseConfig);
  initializeAppCheckIfConfigured(firebaseApp);

  const backend =
    import.meta.env.VITE_FIREBASE_AI_BACKEND === 'googleAI'
      ? new GoogleAIBackend()
      : new VertexAIBackend(import.meta.env.VITE_FIREBASE_VERTEX_LOCATION || 'us-central1');

  return getAI(firebaseApp, { backend });
};
