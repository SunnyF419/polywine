# PolyU Wine

A full-stack wine community app for PolyU students, staff, and alumni.

The app currently includes:

- Tasting journal saving
- Wine buddy discovery with connection requests and direct messages
- Community tasting feed
- Basic report, block, and account deletion safety controls
- Privacy, terms, support, community guidelines, and alcohol disclaimer links
- Alcohol age notice shown on first launch
- Profile registration and sign in
- English and Chinese language switching

AI food pairing, wine label scanning, and tasting note polishing are planned / experimental features. They are disabled by default with `VITE_AI_FEATURES_ENABLED=false` until Firebase AI Logic, App Check, and App Store review messaging are ready.

## Stack

- Frontend: React, TypeScript, Vite, React Router
- Backend: Node HTTP server
- Database: SQLite via Node's built-in `node:sqlite`
- Planned / experimental AI: Gemini through Firebase AI Logic, disabled by default

## Run Locally

Prerequisite: Node.js 24+

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy the environment example:
   ```bash
   copy .env.example .env.local
   ```
3. Put your Firebase web app config and public legal/support URLs in `.env.local`:
   ```bash
   VITE_AI_FEATURES_ENABLED=false
   VITE_API_BASE_URL=
   VITE_PRIVACY_POLICY_URL=https://example.com/privacy
   VITE_TERMS_URL=https://example.com/terms
   VITE_SUPPORT_URL=https://example.com/support
   VITE_COMMUNITY_GUIDELINES_URL=https://example.com/community-guidelines
   VITE_ALCOHOL_DISCLAIMER_URL=https://example.com/alcohol-disclaimer

   VITE_FIREBASE_API_KEY=your_firebase_api_key
   VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=your-project-id
   VITE_FIREBASE_APP_ID=your-firebase-web-app-id
   VITE_FIREBASE_AI_BACKEND=vertex
   VITE_FIREBASE_VERTEX_LOCATION=us-central1
   VITE_FIREBASE_AI_MODEL=gemini-2.5-flash
   ```
4. Check the Firebase config:
   ```bash
   npm run check:firebase
   ```
5. Start the full-stack dev app:
   ```bash
   npm run dev
   ```

The frontend runs at `http://localhost:3000` and proxies API requests to `http://localhost:8787`. Keep `VITE_API_BASE_URL` empty for local web development. For Capacitor/TestFlight builds, set `VITE_API_BASE_URL` to your production HTTPS API origin.

Local demo accounts are development-only. They are created only when seeding is allowed (`NODE_ENV` is not `production`, or `ENABLE_SEED=true`), `SEED_DEMO_PASSWORD` is set, and the local database is empty. Production must keep `ENABLE_SEED` unset or `false`; do not publish demo credentials in the app or marketing copy.

For App Store Review, create a dedicated reviewer account in the production environment and provide those credentials only in App Store Connect Review Notes.

## Legal and Safety Setup

For local development, the app falls back to static draft pages in `public/legal`. For App Store submission, replace these drafts with reviewed public URLs and set the `VITE_*_URL` variables above.

The app is for wine journaling and community discussion only. It does not sell alcohol or encourage underage drinking. Users must comply with local laws and university policies. App Store age rating should reflect alcohol-related content.

Static legal/support pages are available at:

- `/legal/privacy.html`
- `/legal/terms.html`
- `/legal/support.html`
- `/legal/community-guidelines.html`
- `/legal/alcohol-disclaimer.html`

If deploying this project to Vercel, use the default Vite build settings:

```bash
npm run build
```

Then configure:

- Build command: `npm run build`
- Output directory: `dist`
- Framework preset: Vite

After deployment, set the app environment variables to the final deployed URLs, for example:

```bash
VITE_PRIVACY_POLICY_URL=https://your-domain.com/legal/privacy.html
VITE_TERMS_URL=https://your-domain.com/legal/terms.html
VITE_SUPPORT_URL=https://your-domain.com/legal/support.html
VITE_COMMUNITY_GUIDELINES_URL=https://your-domain.com/legal/community-guidelines.html
VITE_ALCOHOL_DISCLAIMER_URL=https://your-domain.com/legal/alcohol-disclaimer.html
```

## Firebase Setup

Firebase AI Logic is reserved for planned / experimental AI features. The Firebase Web App config must be real values from your Firebase project before enabling AI. The config is public, but App Check is required before a public launch.

1. Create or open a Firebase project.
2. Add a Web app in Project settings and copy its config values into `.env.local`.
3. Upgrade the project to Blaze if Firebase AI Logic / Vertex AI requires it.
4. In Firebase AI Logic, enable Gemini with the Vertex AI Gemini API backend.
5. In Google Cloud or Vertex AI, confirm the selected location is available. This project defaults to `us-central1`.
6. In Firebase App Check, register the Web app with reCAPTCHA Enterprise and add the site key:
   ```bash
   VITE_FIREBASE_APPCHECK_SITE_KEY=your-recaptcha-enterprise-site-key
   ```
7. For local App Check debugging, add a debug token only to your local `.env.local`:
   ```bash
   VITE_FIREBASE_APPCHECK_DEBUG_TOKEN=your-local-debug-token
   ```
8. Run `npm run check:firebase`, then restart `npm run dev`.
9. Test a real Gemini call:
   ```bash
   npm run check:firebase-ai
   ```

## Production Build

```bash
npm run build
npm start
```

After building, the Node server serves both the API and the static website. Deploy the folder to a Node host such as Render, Railway, Fly.io, or a VPS. Make sure the host provides persistent storage for the `data/polywine.sqlite` database, or replace SQLite with a managed database before heavy production use.

Production environment minimum:

```bash
NODE_ENV=production
ENABLE_SEED=false
SEED_DEMO_PASSWORD=
VITE_AI_FEATURES_ENABLED=false
VITE_API_BASE_URL=https://your-api-domain.example
```

## iOS / TestFlight with Capacitor

This project uses Capacitor as a thin iOS container around the Vite build.

```bash
npm run build
npx cap sync ios
npx cap open ios
```

Xcode, Apple Developer Program membership, a real bundle identifier, signing team, App Store icon set, launch screen polish, screenshots, and App Store Connect metadata must be completed on macOS before TestFlight upload.

For a public launch, enable Firebase App Check for Firebase AI Logic before opening the planned AI features to real users.

## App Store Path

This codebase is already PWA-friendly through `manifest.json`. For App Store submission, wrap the built web app with Capacitor or migrate the React UI into React Native/Expo, then complete Apple requirements: developer account, bundle ID, app icon set, privacy policy, screenshots, TestFlight testing, and App Review submission.
