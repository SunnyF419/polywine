# Release Smoke Test Plan

Run this checklist after Cloud Run deployment and before TestFlight submission.

## Web Production

Target: https://polywine.vercel.app

- [ ] Open homepage.
  - Expected: app loads without blank screen.
- [ ] Register with a new account.
  - Expected: legal drinking age checkbox is required and account is created.
- [ ] Log out and log in.
  - Expected: user session restores profile.
- [ ] Create profile fields and upload avatar.
  - Expected: accepted image is shown; oversized/invalid image is rejected.
- [ ] Create tasting note with optional image.
  - Expected: note saves and appears in journal/feed.
- [ ] Open community feed.
  - Expected: recent tasting notes are visible.
- [ ] Open buddy finder.
  - Expected: users load or an understandable empty state appears.
- [ ] Send buddy request.
  - Expected: status changes to pending/connected.
- [ ] Send private message.
  - Expected: message appears in thread.
- [ ] Report content.
  - Expected: report submitted confirmation appears.
- [ ] Block user.
  - Expected: user disappears from feed/buddy list and cannot message.
- [ ] Delete account.
  - Expected: local session clears and login screen is shown.
- [ ] Open legal links.
  - Expected: Privacy, Terms, Support, Guidelines, and Alcohol Disclaimer open.

## API Production

Target: `https://YOUR_CLOUD_RUN_URL`

- [ ] Health:
  ```bash
  curl https://YOUR_CLOUD_RUN_URL/api/health
  ```
  Expected: `{"ok":true,"app":"polywine"}`

- [ ] Register:
  ```bash
  curl -X POST https://YOUR_CLOUD_RUN_URL/api/auth/register \
    -H "Content-Type: application/json" \
    -d '{"email":"qa@example.com","password":"TestPass123!","name":"QA Reviewer","legalDrinkingAgeAccepted":true}'
  ```
  Expected: token and user returned.

- [ ] Login:
  ```bash
  curl -X POST https://YOUR_CLOUD_RUN_URL/api/auth/login \
    -H "Content-Type: application/json" \
    -d '{"email":"qa@example.com","password":"TestPass123!"}'
  ```
  Expected: token and user returned.

- [ ] Authenticated request:
  ```bash
  curl https://YOUR_CLOUD_RUN_URL/api/me -H "Authorization: Bearer TOKEN"
  ```
  Expected: current user returned.

- [ ] Create tasting note:
  ```bash
  curl -X POST https://YOUR_CLOUD_RUN_URL/api/tasting-notes \
    -H "Authorization: Bearer TOKEN" \
    -H "Content-Type: application/json" \
    -d '{"wineName":"QA Wine","rating":4,"notes":"Clean cherry notes and balanced acidity."}'
  ```
  Expected: note returned.

- [ ] Report:
  ```bash
  curl -X POST https://YOUR_CLOUD_RUN_URL/api/reports \
    -H "Authorization: Bearer TOKEN" \
    -H "Content-Type: application/json" \
    -d '{"targetType":"tasting_note","targetId":"NOTE_ID","reason":"spam","details":"QA report"}'
  ```
  Expected: report id returned.

- [ ] Admin reports:
  ```bash
  curl https://YOUR_CLOUD_RUN_URL/api/admin/reports -H "X-Admin-Token: ADMIN_TOKEN"
  ```
  Expected: reports list returned.

- [ ] Delete account:
  ```bash
  curl -X DELETE https://YOUR_CLOUD_RUN_URL/api/me -H "Authorization: Bearer TOKEN"
  ```
  Expected: `{ "ok": true }`.

## iOS TestFlight

- [ ] Install TestFlight build.
  - Expected: app opens and splash completes.
- [ ] API connection works.
  - Expected: registration/login reaches Cloud Run.
- [ ] Legal links open.
  - Expected: links open in browser/webview.
- [ ] Image upload permission.
  - Expected: iOS shows appropriate Photo Library/Camera permission text.
- [ ] Create tasting note.
  - Expected: note persists while Cloud Run instance remains alive.
- [ ] Report/block.
  - Expected: report submitted and blocked user disappears.
- [ ] Delete account.
  - Expected: user is removed and cannot log in.
- [ ] Offline/server error.
  - Expected: clear error message; no crash or blank screen.

## Failure Handling

- If API health fails: stop TestFlight submission and fix Cloud Run deployment.
- If registration fails: check `VITE_API_BASE_URL`, CORS, and Cloud Run logs.
- If reports fail: check auth token and reports table migration.
- If iOS image permission fails: check `Info.plist` usage strings.
- If reviewer account disappears: recreate it after final deployment and avoid redeploying before review.
