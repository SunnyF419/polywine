# PolyWine App Store Submission Pack

## App Name

PolyWine

## Subtitle

Wine journaling for campus community

## Description

PolyWine is a campus-focused wine journaling and community app for recording tasting notes, building a personal wine profile, and connecting with other wine enthusiasts.

Users can save tasting notes, attach wine label photos, view community tasting activity, discover wine buddies, send private messages, report unsafe content, block users, and delete their account from inside the app.

PolyWine does not sell alcohol, does not facilitate alcohol purchase, delivery, or trading, and does not encourage underage drinking. Alcohol-related content is intended only for users of legal drinking age in their jurisdiction. Users must comply with local laws and university policies.

AI features are experimental and disabled in this release.

## Keywords

wine, tasting, journal, campus, community, notes, sommelier, bottle, friends

## Promotional Text

Record tasting notes, discover campus wine buddies, and keep your wine experiences organized.

## Category Recommendation

Primary: Lifestyle  
Alternative: Food & Drink

## Age Rating Recommendation

Complete App Store Connect age rating honestly with alcohol-related content selected. Do not target children. Suggested reviewer note: alcohol references are educational/journaling/community discussion only; the app does not sell or deliver alcohol.

## URLs

- Privacy Policy: https://polywine.vercel.app/legal/privacy.html
- Support: https://polywine.vercel.app/legal/support.html
- Terms of Use: https://polywine.vercel.app/legal/terms.html
- Community Guidelines: https://polywine.vercel.app/legal/community-guidelines.html
- Alcohol & Age Disclaimer: https://polywine.vercel.app/legal/alcohol-disclaimer.html

## Review Notes

PolyWine is a wine journaling and campus community app. It does not sell alcohol, does not facilitate alcohol purchase, delivery, or trading, and does not encourage underage drinking. Users confirm they are of legal drinking age and agree to follow local laws and university policies during registration.

The app includes user-generated profiles, tasting notes, images, and private messages. User safety features include server-side content filtering, report buttons, block user controls, account deletion inside Profile, and an admin-only moderation workflow for reviewing reports and removing violating content.

AI functionality is experimental and disabled in this release. Please do not expect AI pairing, label scanning, or note polishing as production features.

## Demo Account Instructions

Manual Required: create a dedicated reviewer account in the production Cloud Run environment after final deployment.

Provide in App Store Connect Review Notes only:

- Reviewer email: `REPLACE_WITH_REVIEWER_EMAIL`
- Reviewer password: `REPLACE_WITH_REVIEWER_PASSWORD`
- Test path: sign in, create a tasting note, view feed, open buddy finder, send a message, report/block a user, delete account if needed.

Do not publish demo credentials in the app, README marketing copy, screenshots, or public website.

## App Privacy Nutrition Label Checklist

Disclose as applicable:

- Contact Info: email address for account login.
- User Content: profiles, tasting notes, ratings, reports, blocks, connection requests.
- Messages: private buddy messages.
- Photos or uploaded images: profile photos and wine label images.
- Identifiers: account/session identifiers and Firebase technical identifiers.
- Usage Data: app interactions, diagnostics, safety/reporting actions if logged.
- Diagnostics: crash logs and technical error diagnostics if enabled.
- Third-party SDKs: Firebase client config, App Check if enabled, Firebase AI Logic code present but AI disabled in this release.

Data use purposes:

- App functionality
- Account management
- User safety and moderation
- Diagnostics and security

Account deletion is available in Profile > Delete Account.
