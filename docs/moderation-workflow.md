# PolyWine Moderation Workflow

PolyWine includes user-generated content: profiles, tasting notes, uploaded images, buddy discovery, connection requests, and private messages.

## User Safety Controls

Users can:

- Report tasting notes from the community feed.
- Report profiles from buddy cards.
- Report private messages inside a conversation.
- Block another user so they cannot message them and no longer appear in buddy/feed surfaces.
- Delete their account from Profile.

## Server-Side Filtering

The API rejects unsafe or abusive text before storage for:

- Profile display name and bio
- Tasting note wine name and notes
- Private messages
- Report details

The API also validates uploaded image data URLs for:

- Profile photos
- Tasting note images

Current MVP checks include:

- Required fields cannot be empty.
- Length limits by content type.
- Too many URLs are rejected.
- Basic spam, harassment, hate/abuse, sexual content, illegal alcohol sale, underage drinking, fake ID, and campus alcohol sale patterns are rejected.
- Images must be PNG, JPEG, or WEBP data URLs and stay under the configured size limit.

## Admin Moderation API

Admin APIs require:

```http
X-Admin-Token: <ADMIN_TOKEN>
```

List reports:

```bash
curl -H "X-Admin-Token: $ADMIN_TOKEN" \
  https://YOUR_CLOUD_RUN_URL/api/admin/reports
```

Update report status:

```bash
curl -X PATCH \
  -H "Content-Type: application/json" \
  -H "X-Admin-Token: $ADMIN_TOKEN" \
  -d '{"status":"resolved","reviewerNote":"Reviewed and action taken."}' \
  https://YOUR_CLOUD_RUN_URL/api/admin/reports/REPORT_ID
```

Delete a violating target while resolving a report:

```bash
curl -X PATCH \
  -H "Content-Type: application/json" \
  -H "X-Admin-Token: $ADMIN_TOKEN" \
  -d '{"status":"resolved","action":"delete_target","reviewerNote":"Removed policy-violating content."}' \
  https://YOUR_CLOUD_RUN_URL/api/admin/reports/REPORT_ID
```

`delete_target` supports reported tasting notes, messages, and user profiles. Deleting a user removes their profile, notes, messages, connections, sessions, reports tied to that account, and block records through foreign key cascades.

## Response Targets

- Critical safety reports: review within 24 hours.
- Spam or low-risk reports: review within 72 hours.
- Repeat abuse: block/delete content and suspend or delete the account.

## App Review Notes UGC Safety Text

PolyWine supports user-generated profiles, tasting notes, uploaded images, and private messages. The app includes server-side content filtering, in-app report buttons, user blocking, account deletion, and an admin-only moderation workflow protected by `X-Admin-Token`. Reports are reviewed by the operator, and violating tasting notes, messages, or accounts can be removed.
