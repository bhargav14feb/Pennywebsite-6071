# Penny Mobile — Build Guide

## Stack
- **Expo SDK 54** with Expo Router v6
- **React Native 0.81.5**
- **Android + iOS** support

## Dev Server
```bash
# From repo root
bun run dev:mobile

# From packages/mobile
bun run dev
```
Metro runs on http://localhost:8081

## App Config
- **Android package**: `com.penny_a7x2.runable`
- **iOS bundle ID**: `com.penny_a7x2.runable`
- **API URL**: Set in `app.json` → `extra.apiUrl`

## Screens
| Screen | Route |
|--------|-------|
| Dashboard | `/(tabs)/` |
| Transactions | `/(tabs)/transactions` |
| Goals | `/(tabs)/goals` |
| Subscriptions | `/(tabs)/subscriptions` |
| Profile | `/(tabs)/profile` |

## Build (APK/IPA)

### Using EAS Build
```bash
cd packages/mobile

# Install EAS CLI
npm install -g eas-cli

# Login to Expo account
eas login

# Build APK (Android preview)
eas build --profile preview --platform android

# Build IPA (iOS)
eas build --profile production --platform ios

# Build both
eas build --profile production --platform all
```

### Export to Android Studio
```bash
cd packages/mobile
npx expo run:android --device  # requires Android SDK
# OR generate native project:
npx expo prebuild --platform android
# Opens android/ folder — open in Android Studio
```

### Export to Xcode
```bash
cd packages/mobile
npx expo prebuild --platform ios
# Opens ios/ folder — open Penny.xcworkspace in Xcode
```

## Assets
- `assets/icon.png` — App icon (1024×1024)
- `assets/adaptive-icon.png` — Android adaptive icon
- `assets/splash-icon.png` — Splash screen

## Environment
- Dev: `http://localhost:4200/`
- Production: Set in `eas.json` per profile
