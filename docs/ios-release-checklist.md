# iOS Release Checklist

## Current Capacitor State

- Capacitor config exists: `capacitor.config.ts`
- iOS project exists: `ios/App/App.xcodeproj`
- App name: `PolyWine`
- Bundle ID placeholder: `com.polyu.polywine`
- Web output directory: `dist`
- Camera usage description exists in `Info.plist`
- Photo Library usage description exists in `Info.plist`

## Known iOS Risks

- App Icon and Splash are generated/basic assets and should be replaced with final brand assets.
- iPad orientations are enabled; verify iPad layout or restrict support before submission.
- Windows cannot perform Xcode signing or Archive.
- Cloud Run API URL must be set in `VITE_API_BASE_URL` before building the TestFlight binary.

## Manual Required on macOS/Xcode

- Apple Developer Program membership.
- Register Bundle ID, preferably final unique ID.
- Open `ios/App/App.xcodeproj`.
- Set Apple Developer Team.
- Configure Signing & Capabilities.
- Confirm Bundle Identifier.
- Set app version and build number.
- Replace App Icon with final 1024x1024 icon set.
- Review LaunchScreen.
- Run on a physical iPhone.
- Archive in Xcode.
- Upload to TestFlight.

## App Store Connect Checklist

- App name
- Subtitle
- Description
- Keywords
- Screenshots
- Privacy Policy URL
- Support URL
- Age rating
- Privacy nutrition labels
- Review notes
- Reviewer account
- Export compliance answer

## Commands Before Opening Xcode

```bash
npm run build
npx cap sync ios
```

## TestFlight Build Checklist

- `VITE_API_BASE_URL` points to Cloud Run HTTPS origin.
- `VITE_AI_FEATURES_ENABLED=false`.
- Legal URLs point to `https://polywine.vercel.app/legal/...`.
- Cloud Run `/api/health` passes.
- Reviewer account exists in the production API database.
