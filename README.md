# ShopSense

ShopSense is a voice-based in-store shopping assistant for blind and low-vision shoppers. It is built with React Native and Expo SDK 58 (JavaScript).

## Overview

ShopSense helps a shopper make a shopping list, find products in a saved store map, hear spoken directions, and confirm each pickup by voice or by button. All data is stored locally on the device in SQLite. The app works offline for saved lists, saved layouts, and manual controls.

## Problem

Finding products inside a supermarket is hard for blind and low-vision people. They often need help from others, and store layouts can be confusing.

## Features

- **Local PIN login** (in the code): first launch creates a local account with a name and 4-digit PIN; later launches ask for the PIN. The PIN is stored only as a salted hash (`expo-crypto`), never as plain text. Logout is in Settings. "Forgot PIN" erases local app data only after a clear warning and confirmation.
- **Voice and manual shopping list**: add, edit, remove, prioritize, and read items. Voice commands have matching on-screen buttons.
- **Store selection and saved store layouts**: choose a saved store, view aisles/shelves/products/landmarks, and keep layout edits on the device.
- **Product search**: find a product by name in the saved store inventory and hear its aisle/shelf when mapped.
- **Spoken directions and distance beeps (Demo Mode)**: turn-by-turn guidance uses saved map coordinates. Beep timing changes with distance. Demo Mode is clearly labeled as simulated practice.
- **Pickup confirmation**: an item is marked collected only after an explicit spoken confirmation or a manual confirmation button.
- **Shopping history**: view and clear local activity history.
- **Accessibility settings**: large text, high contrast, dark mode, speech rate/volume, beep controls, vibration, repeat instructions, and TalkBack-friendly labels/large buttons. The Demo Mode banner stays visible.

## Technologies

- React Native 0.88 / React 19
- Expo SDK 58 (`expo`, `expo-router`)
- JavaScript (Node test runner for unit tests)
- Expo SQLite (`expo-sqlite`) for local storage
- Expo Speech / Expo Speech Recognition (`expo-speech`, `expo-speech-recognition`)
- Expo Audio / Haptics / Location / Network (`expo-audio`, `expo-haptics`, `expo-location`, `expo-network`)
- Expo Crypto (`expo-crypto`) for local PIN hashing
- EAS Build (`eas.json`) for Android builds

## Project Structure

```text
ShopSense/
├── app.json
├── eas.json
├── package.json
├── metro.config.js            # Web: expo-sqlite wasm + COOP/COEP headers
├── src/
│   ├── app/                   # Expo Router routes (including login)
│   ├── components/            # Accessible UI components (buttons, banners, hero)
│   ├── constants/             # Theme and seeded store/layout data
│   ├── context/               # AppContext (state, boot, auth, voice, navigation)
│   ├── database/              # SQLite schema (db.js), repository, auth repository
│   ├── navigation/            # App shell and route names
│   ├── screens/               # Screen UI (Home, List, Navigation, Settings, Auth, etc.)
│   ├── services/              # Speech, recognition, beeps, positioning, navigation engine
│   └── utils/                 # Formatting, PIN hash helpers, matching, verification
└── tests/                     # Unit tests (node --test)
```

## Installation

Prerequisites: Node.js 20+ and npm.

```bash
cd ShopSense
npm install
```

## Run on Web

```bash
cd ShopSense
npx expo start --web
```

Web setup notes (keep these):

- `ShopSense/metro.config.js` adds wasm asset support and sets COOP/COEP headers required by `expo-sqlite` on web.
- `app.json` also includes Expo Router web headers (`Cross-Origin-Embedder-Policy: credentialless`, `Cross-Origin-Opener-Policy: same-origin`) for hosted web builds.
- Voice recognition is Android-focused; on web use the manual controls.

## Download Android APK (preview build)

[Download ShopSense.apk](https://expo.dev/artifacts/eas/FmrJFPtP3bbMvHbd7P2g2lCbtfZW7Wy3wXoQ1cwJjbU.apk)

Built with the `preview` profile (EAS build `f159a3a4-3d59-442d-bda2-924310bbb57a`, commit `5b5ab92`). Install it on an Android phone and allow "Install unknown apps" if asked. This APK has not been tested on a phone in this workspace.

## Build Android APK (EAS)

`eas.json` includes a `preview` profile with `distribution: "internal"` and `android.buildType: "apk"` for an installable Android APK.

```bash
npx eas-cli@latest login
cd ShopSense
npx eas-cli@latest build --profile preview --platform android
```

Open the EAS build page and download the `.apk` when the build finishes. Install it on an Android phone (allow unknown-source install if asked). Rebuild when `app.json`, native dependencies, or SDK version changes.

For a local development build (needed for native speech recognition / BLE integration work):

```bash
cd ShopSense
npx expo run:android
```

`expo-speech-recognition` is a native module and is not available in Expo Go. The app still opens in Expo Go for manual controls and Demo Mode, but voice input needs a development build.

## Testing

Run from `ShopSense/`:

```bash
npm test
npx expo lint
```

Real result from this workspace (not tested on a phone):

```text
npm test
# tests 82
# pass 82
# fail 0
```

## Demo Mode

Demo Mode is **simulated practice only**. It is not real indoor navigation.

- The app shows a Demo Mode banner when simulation is active.
- Distances and turn instructions are calculated from saved map coordinates, not random values.
- The shopper selects a mapped waypoint to simulate position.
- No directions are given when a reliable position is unavailable.
- ShopSense does **not** detect obstacles (people, spills, carts, stairs, or blocked paths). Use a white cane or your usual mobility aid.

## Real BLE Integration

Real indoor positioning needs store-deployed BLE hardware and native scanner code. ShopSense does not fake a real position.

1. Deploy at least **3 surveyed BLE beacons per store** with known `(x, y)` coordinates that match the saved map.
2. Install a native BLE scanning library (for example `react-native-ble-plx`) in an Expo development build (not Expo Go).
3. Register the scanner and beacon map at app startup before navigation:

```js
import { registerBleScanner } from './src/services/positioningService';

registerBleScanner(
  {
    async scan({ timeoutMs }) {
      // Return [{ id: '<beacon-id>', rssi: -62 }, ...] from your BLE library.
      // At least 3 beacons are needed for trilateration.
    },
  },
  [
    { storeId: 'freshmart-central', id: 'beacon-1', x: 0, y: 0, txPower: -59 },
    { storeId: 'freshmart-central', id: 'beacon-2', x: 8, y: 0, txPower: -59 },
    { storeId: 'freshmart-central', id: 'beacon-3', x: 0, y: 8, txPower: -59 },
  ]
);
```

4. Switch to Real BLE Beacon mode in Settings/Navigation.

If the scanner is missing, fewer than 3 beacons are found, or scanning fails, ShopSense reports that positioning is unavailable and does not give directions.

## Limitations

- Indoor position is simulated by default (Demo Mode). Real navigation needs BLE beacons and native scanner code.
- No obstacle detection. It does not detect people, spills, carts, stairs, or blocked aisles.
- No live stock/inventory check.
- No product label reading, barcode scanning, or OCR.
- Voice recognition needs a development build for native support; behavior depends on device speech services/network.
- Voice input, offline speech, TalkBack, BLE navigation, and full device startup were not tested on a real phone in this workspace.

## Future Work

- BLE beacon positioning integration and field testing
- Live stock/inventory connection
- Safer route updates and store map management tools
- Cloud backup/sync (optional)

## Author

Gayathri, Computer Science, KPRCAS
