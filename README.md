# LEL Marketplace (Mobile)

Expo Router / React Native app for the LEL Store marketplace: storefront,
search, cart and checkout, orders, payments, inspections, financing, disputes,
referrals, and account management.

## Stack

- Expo SDK 57 + Expo Router (file-based routing)
- React Native 0.86 / React 19
- TypeScript
- Zustand
- NativeWind (Tailwind CSS for React Native)
- Axios

## Requirements

- Node.js 18+ (developed against Node 24)
- npm
- Android Studio (Android) and/or Xcode (iOS) for native builds
- An Expo account for EAS builds

## Setup

```bash
npm install
npx expo start
```

`npx expo start` offers a development build, Android emulator, iOS simulator,
or Expo Go. For a native development client:

```bash
npm run android
npm run ios
```

## Environment variables

Create `.env` in the project root. Expo exposes only variables prefixed with
`EXPO_PUBLIC_`:

| Variable | Purpose |
| --- | --- |
| `EXPO_PUBLIC_API_URL` | Backend API origin, e.g. `http://127.0.0.1:8000` |
| `EXPO_PUBLIC_MOBILE_APP_KEY` | Must match the backend's `MOBILE_APP_KEY` |
| `EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name for uploads |
| `EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET` | Cloudinary unsigned upload preset |
| `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` | Google Sign-In web client ID |

`.env` files are gitignored. Do not commit real credentials.

## Project layout

| Path | Purpose |
| --- | --- |
| `src/app/` | Expo Router routes (screens and layouts) |
| `src/api/` | API clients and shared axios instance |
| `src/store/` | Zustand stores |
| `src/components/` | Shared UI components |
| `src/hooks/` | Reusable hooks |
| `src/lib/` | Device/utility helpers |
| `src/constants/`, `src/utils/` | Constants and formatting helpers |
| `store/` | Play Store listing and submission documentation |

## Checks

```bash
npx tsc --noEmit   # TypeScript
npm run lint       # Expo ESLint
```

## Builds

EAS profiles are defined in `eas.json` (`development`, `preview`,
`production`):

```bash
npx eas build --profile production --platform android
```

`app.config.js` reads `GOOGLE_SERVICES_JSON` when set (EAS file secret) and
falls back to `./google-services.json` locally. The file contains API keys and
is gitignored.

Local JS bundle check (no native build):

```bash
npx expo export --platform android --output-dir dist
```

## Tests

No automated test suite is currently configured in this repository.
