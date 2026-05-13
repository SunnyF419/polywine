# PolyWine Release Candidate Report

Verdict: Almost Ready, Manual Steps Required

## A. Overall Conclusion

PolyWine is now close to a TestFlight release candidate from the codebase side. The app builds, TypeScript passes, the backend syntax passes, and Capacitor iOS sync succeeds.

It is not ready for App Store Review until the manual external release steps are completed: Cloud Run deployment, production API URL wiring, reviewer account creation, Apple Developer signing, Xcode Archive, App Store Connect metadata, privacy labels, screenshots, and final TestFlight QA.

## B. Completed

- Capacitor iOS container exists.
- Vite production build uses local Tailwind assets, not Tailwind CDN/importmap.
- Production API base is configurable with `VITE_API_BASE_URL`.
- Production API fails with a clear error if `VITE_API_BASE_URL` is missing in a production build.
- Cloud Run Dockerfile and deployment docs exist.
- Cloud Run SQLite MVP plan is documented as temporary.
- Server uses `process.env.PORT`.
- Server supports configurable `DATABASE_PATH`.
- Server supports configurable `MAX_BODY_BYTES`.
- Server supports CORS allowlist through `CORS_ORIGIN`.
- Production seed data is disabled by default.
- UGC report, block, account deletion, filtering, and admin moderation APIs exist.
- Registration includes legal drinking age confirmation.
- Legal/support pages exist and are linked in app settings.
- App Store metadata draft exists.
- iOS release checklist exists.
- Release smoke test plan exists.

## C. Automatically Modified Files

- `.dockerignore`
- `.env.example`
- `.gitignore`
- `Dockerfile`
- `RELEASE_CANDIDATE_REPORT.md`
- `deploy/cloud-run-service.yaml`
- `deploy/cloud-run.md`
- `docs/app-store-submission-pack.md`
- `docs/cloud-run-deploy.md`
- `docs/ios-release-checklist.md`
- `docs/moderation-workflow.md`
- `docs/release-smoke-test.md`
- `i18n.tsx`
- `package.json`
- `pages/Profile.tsx`
- `server/index.mjs`
- `services/apiClient.ts`

Previous release hardening also includes Capacitor/Tailwind/iOS/legal changes already present in the worktree.

## D. Validation Results

Passed:

- `npm run build`
- `npx tsc --noEmit`
- `node --check server/index.mjs`
- `npx cap sync ios`
- Local API smoke test for health, register, create tasting note, report, and admin report listing.

Final validation note: `npm run build` passed after the release hardening code changes. A final rerun after writing documentation was blocked by the tool approval/usage system, not by a project build error. Documentation-only changes were made after the last successful build.

Not run:

- Docker build, because Docker CLI is not available in this Windows environment.
- Xcode Archive, because it requires macOS and Xcode.
- Real Cloud Run deployment, because it requires your Google Cloud project credentials and manual service setup.

## E. Manual Required

- Deploy backend to Google Cloud Run.
- Set Cloud Run service to max instances `1`.
- Set Cloud Run concurrency to `1`.
- Set Cloud Run environment variables:
  - `NODE_ENV=production`
  - `ENABLE_SEED=false`
  - `SEED_DEMO_PASSWORD=`
  - `DATABASE_PATH=/tmp/polywine.sqlite`
  - `MAX_BODY_BYTES=10485760`
  - `CORS_ORIGIN=https://polywine.vercel.app,capacitor://localhost,ionic://localhost`
  - `ADMIN_TOKEN=<long-random-server-only-token>`
- Verify `https://YOUR_CLOUD_RUN_URL/api/health`.
- Set `VITE_API_BASE_URL=https://YOUR_CLOUD_RUN_URL`.
- Rebuild frontend/iOS after setting the API URL.
- Create App Store reviewer account in the production API.
- Apple Developer Program enrollment.
- Xcode signing and bundle identifier confirmation.
- Xcode Archive and TestFlight upload.
- App Store Connect app metadata.
- App Privacy Nutrition Labels.
- Age rating.
- Screenshots.
- Final app icon and splash assets.

## F. App Store High-Risk Items

- Cloud Run + SQLite is temporary and can lose data if the instance is replaced.
- App Store reviewer account can disappear if Cloud Run instance is replaced or redeployed.
- App icon and splash are still basic/generated assets and should be replaced.
- iPad orientation support should be verified in Xcode/simulator.
- UGC filtering is MVP-level keyword filtering, not a full moderation vendor or ML moderation pipeline.
- AI code exists but is disabled; App Store metadata must not promote AI features.

## G. TestFlight Recommendation

Recommended after manual steps are complete.

Current status: Almost Ready, Manual Steps Required.

## H. App Store Review Recommendation

Do not submit to App Store Review yet.

Submit only after:

- TestFlight build runs against Cloud Run.
- Reviewer account is confirmed.
- UGC report/block/delete flows are smoke-tested.
- App Privacy labels and age rating are completed.
- Xcode Archive succeeds.
- Final screenshots/icon/splash are prepared.
