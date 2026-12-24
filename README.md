# ShopSense — Accessible In-Store Navigation Assistant

ShopSense is a React Native / Expo (SDK 58) Android application designed for blind and low-vision shoppers. It combines a spoken shopping list, saved multi-store aisle/shelf maps, turn-by-turn spoken guidance, distance-based audio beeps, and explicit pickup confirmation.

> **Safety and scope**
> - ShopSense **never reads product labels** and does **not** use OCR or camera recognition.
> - ShopSense **never invents distances or random positions**. Every distance is calculated from surveyed map coordinates, and all directions are blocked whenever a reliable position is unavailable.
> - ShopSense **does not detect obstacles** (people, spills, temporary displays, stairs or blocked aisles). Use a white cane or guide dog and verify the aisle yourself.
> - An item is **never** marked collected unless the shopper gives an explicit spoken confirmation or presses the large manual confirmation button.

---

## 1. Getting started (VS Code + Expo)

Prerequisites: Node.js 20+, npm, VS Code, and an Android phone or emulator (Android Studio / Android SDK required for a local build).

```bash
cd ShopSense
npm install
```

- **Development build (recommended / required for voice input and BLE)**: `expo-speech-recognition` is a native module and is **not included in Expo Go**. `expo-dev-client` is installed and configured in `app.json` so `npx expo run:android` generates and installs a development build:

```bash
# Connected phone (USB debugging enabled) or running Android emulator:
npx expo run:android
# For a specific connected device:
npx expo run:android --device
# Or a cloud development build (no local Android SDK needed):
npx eas-cli@latest build --profile development --platform android
```

- **Installable Android APK via EAS Build** (no local Android SDK required): `eas.json` defines a `preview` profile with `distribution: "internal"` and `android.buildType: "apk"`, producing a directly installable `.apk` with all native modules (including `expo-speech-recognition` and the configured app icon and splash screen):

```bash
npx eas-cli@latest login
cd ShopSense
npx eas-cli@latest build --profile preview --platform android
```

  Sign in to an Expo account first; EAS manages the internal-distribution signing keystore. Open the build page link and choose the `.apk` download to install on an Android phone (allow installation from unknown sources if prompted). Rebuild the APK whenever `app.json`, native dependencies, or the SDK version change.
- After the development build is installed, `npx expo start` loads the app into it. Rebuild the native app whenever `app.json`, native dependencies, or the SDK version change (`npx expo prebuild --clean && npx expo run:android`).
- **Expo Go fallback**: the app still starts in Expo Go for manual controls, shopping lists, saved layouts and clearly labelled Demo Mode practice. If the speech-recognition native module is missing, ShopSense does not crash; it announces that voice input requires a development build and keeps every on-screen button usable.
- To run in VS Code: open the `ShopSense` folder, install the ESLint / Expo extensions if desired, and run the commands above in the integrated terminal.
- **Web preview**: `npx expo start --web` uses `ShopSense/metro.config.js` (wasm asset support plus COOP/COEP headers required by `expo-sqlite` on web) and the `expo-router` header config in `app.json` for hosted web builds. Keep both when deploying to web hosting. Voice recognition is Android-only; web uses the manual controls.

### Verification commands

```bash
npm test                 # 75 unit tests: navigation, beep cadence, layout freshness, parsing, pickup, matching, positioning math, recognition options
npx expo lint --no-cache  # ESLint
npx tsc --noEmit          # JavaScript syntax / type configuration check
npx expo-doctor           # Expo dependency and config diagnostics (20/20)
npx expo export --platform android
```

---

## 2. Screens and features

| Screen | What it does |
| --- | --- |
| Welcome / Onboarding | Spoken introduction, **Repeat Welcome Message**, **Skip**, **Continue**, **Start Shopping**; explains voice lists, indoor navigation, pickup confirmation and store layout memory. |
| Home dashboard | All eight large high-contrast tiles (Start Shopping, My Shopping List, Find a Store, Saved Store Layouts, Voice Assistant, Shopping History, Accessibility Settings, Help and Support), preferred store, remaining/collected counts, quick voice access. |
| Voice Assistant | Large microphone button, live transcript, manual button for every command, tappable command examples covering the full command set. |
| Shopping List | Spoken list, add/edit/delete items, priority controls, automatic layout sorting, category/aisle grouping, progress bar, next/previous/repeat item focus, closest item announcement, completion summary, multiple lists, manual or voice pickup flow, navigation to mapped items. |
| Pickup Confirmation | Two-step manual confirmation (**I Have …** → **Confirm Picked Up**) or explicit spoken phrase; announces remaining count. Undo available. |
| Find a Store | Three pre-mapped supermarkets plus **Add New Store**, preferred/frequently visited indicators, device selection, location permission diagnostic. |
| Saved Store Layouts | Browse five aisles (including Aisle 5 – Personal Care), shelves, coordinates, products, entrances, exit, checkouts, landmarks and accessible pathways; last-updated date with an outdated-layout warning after 30 days; edit store details; add or **Move** products; voice layout readout; **Go** directly to any shelf. |
| Product Location Search | Typed or spoken lookup against saved store inventory only, category filters, ambiguity clarification for similar names; announces exact aisle and shelf or states that no location is mapped. |
| Indoor Navigation | Spoken turn-by-turn directions, exact coordinate distance, distance-based beep cadence, **Repeat Direction**, **Find the Nearest Aisle**, **Where Am I?**, **Start/Pause/Resume/Stop Navigation**, demo waypoint stepping, positioning mode switch. |
| Accessibility Settings | Voice assistance, dark mode, high contrast, large text, speech speed, speech/beep volume, silent beeps, beep frequency, vibration, repeat audio, screen-reader support, positioning mode, shopping history, clear history, **Clear All Personal Data** (two-step confirmation) and test voice/beep buttons. |
| Shopping History | Completion summary, activity filters (pickups, store visits), voice command access and clear history. |
| Help & Support | Complete tappable voice command list, hardware integration requirements, troubleshooting guidance. |

Persistent UI: a **ModeBanner** warns on every main screen when Demo Mode is active or positioning is unavailable, and a **VoiceCommandBar** gives constant access to speech commands. Every screen uses large (60–72 dp+) buttons, strong borders, TalkBack labels and live regions.

---

## 3. Voice commands

Tap the microphone button (on the home screen, bottom voice bar, or Voice Assistant screen) and speak:

| Command | Action |
| --- | --- |
| `Start shopping` | Opens the shopping list and speaks remaining items |
| `Add milk to my list` | Adds the named item and maps its shelf if in saved inventory |
| `Remove rice from my list` | Removes a matching remaining item (asks for clarification if ambiguous) |
| `Where is rice?` | Finds the item in the saved store layout and announces aisle/shelf; asks for clarification when similar names match |
| `Find the nearest aisle` | Announces the closest aisle only when reliable indoor position is available |
| `What is the closest item?` | Uses the mapped route and reliable position to name the closest remaining item |
| `Repeat instructions` | Repeats the active navigation direction, or reads the list if not navigating |
| `Repeat direction` | Repeats the current spoken navigation direction |
| `Repeat item name` | Repeats the selected item's name, quantity, priority and location |
| `Next item` / `Previous item` | Moves spoken focus through remaining items |
| `Start navigation` / `Resume navigation` | Begins or resumes guidance to the current destination or first mapped list item |
| `Pause navigation` | Pauses directions and beeps while keeping the current destination for later resumption |
| `Stop navigation` | Stops spoken directions and beeps |
| `Where am I?` | Speaks the current mapped waypoint and its positioning mode |
| `Go back` | Returns to the previous screen |
| `Read my list` | Reads remaining items aloud |
| `Read shopping summary` | Announces collected/remaining counts and remaining item names |
| `Sort my list by aisle` | Arranges the list automatically by priority, aisle and shelf |
| `Prioritize milk` | Marks a remaining item as high priority |
| `Mark item as picked up` / `Confirm milk picked up` | Requests and verifies explicit pickup confirmation for the matching item only |
| `Select store FreshMart Central` | Switches to the named saved store |
| `Open store layout` | Reads entrances, aisles, exits, checkouts, landmarks and accessible pathways aloud |
| `Open voice assistant` | Opens the Voice Assistant screen |
| `Open shopping history` | Opens the Shopping History screen |
| `Open accessibility settings` | Opens Accessibility Settings |
| `Navigate to aisle 4, shelf 1` | Navigates to an exact mapped shelf |
| `Start demo mode` / `Stop demo mode` | Switches between simulated practice and real beacon mode |

Every command has an equivalent on-screen button. Speech recognition errors (development build missing, microphone denied, no speech, offline without an installed speech model, network failure, service unavailable) produce a spoken explanation and never silently fail.

---

## 4. Demo Mode vs. Real Indoor Positioning

### Demo Mode (default — practice only)
Real indoor positioning needs store-deployed hardware. To make the app fully demonstrable without pretending to have real positioning, **Demo Mode** is enabled by default and is labelled everywhere as:

`DEMO MODE — SIMULATED POSITION (NOT REAL NAVIGATION)`

In Demo Mode, the shopper explicitly selects the mapped waypoint where they are standing (for example `Store Entrance`, `Aisle 2 Entrance`). The app then:
- computes the exact geometric distance from that waypoint's saved `(x, y)` coordinates to the destination,
- plans the shortest walkable route over the saved graph with Dijkstra,
- speaks turn instructions derived from the map geometry,
- schedules beeps that accelerate as the computed distance decreases (`<=1 m: 180 ms`, `<=2 m: 300 ms`, `<=4 m: 550 ms`, `<=8 m: 1000 ms`, else `1800 ms`),
- lets the shopper press **Step to Next Waypoint on Route** to simulate walking along the real mapped path.

No distances are random; only the starting waypoint is simulated, and the banner remains visible on every screen. Demo Mode is practice only — it is **not** real indoor navigation and gives no obstacle detection.

Beep cadence can be adjusted in **Accessibility Settings** with **Beep Frequency** (0.5x–1.5x), **Speech & Beep Volume** and **Silent Beeps** (mutes tones while keeping vibration cadence when Vibration Feedback is on). Turning **Voice Assistance** off also blocks speech recognition; **Repeat Audio Instructions** gates repeat commands and buttons; **Screen-Reader Support** controls dynamic live regions while critical safety banners remain labelled for TalkBack.

### Accessibility and TalkBack
- Every interactive control has a TalkBack `accessibilityLabel` and role; buttons are at least 60 dp tall and inputs/switches are labelled.
- When TalkBack is running and app voice assistance is enabled, ShopSense suppresses duplicate dynamic live-region announcements so TalkBack and app TTS do not repeat the same status; button labels, the persistent Demo Mode / positioning-unavailable banner and critical error/warning banners remain TalkBack-accessible. Stopping app speech when TalkBack is switched on avoids immediate overlap.
- Android has no public API for an app to detect when TalkBack is currently speaking, so brief overlap can still occur if both speak simultaneously. Use **Voice Assistance** and **Screen-Reader Support** in Accessibility Settings to choose your preferred speech channel.

### Real BLE Beacon Integration (required for real navigation)
Real in-store navigation requires **at least 3 surveyed BLE beacons per store plus native BLE scanner code** in a development build. ShopSense **does not detect obstacles** (people, spills, temporary displays, stairs or blocked aisles) and never fakes a position:

1. Deploy at least **3 BLE beacons per store** at surveyed `(x, y)` coordinates matching the map (metres, entrance = `(0, 0)`, `+x` east, `+y` north down the main corridor). Record each beacon's `id`, `uuid`/`major`/`minor`, surveyed `x`, `y`, and calibrated `txPower` (RSSI at 1 m, typically `-59` dBm).
2. Install a native BLE scanning library (for example `react-native-ble-plx`) and write the scanner code in an **Expo development build** (`npx expo run:android` or `npx eas-cli@latest build --profile development`). Expo Go does not provide BLE scanning.
3. Register the scanner and beacon map at app startup before navigation:

```js
import { registerBleScanner } from './src/services/positioningService';

registerBleScanner(
  {
    async scan({ timeoutMs }) {
      // Return [{ id: '<beacon-id>', rssi: -62 }, ...] from your BLE library.
      // Must return at least 3 beacons within range for trilateration.
    },
  },
  [
    { storeId: 'freshmart-central', id: 'beacon-1', x: 0, y: 0, txPower: -59 },
    { storeId: 'freshmart-central', id: 'beacon-2', x: 8, y: 0, txPower: -59 },
    { storeId: 'freshmart-central', id: 'beacon-3', x: 0, y: 8, txPower: -59 },
  ]
);
```

4. In **Accessibility Settings** or **Indoor Navigation**, switch to **Real BLE Beacon Positioning**.

`positioningService.getRealBeaconPosition()` converts RSSI to distance with a log-distance path-loss model, solves least-squares trilateration over 3+ beacons, snaps to the nearest saved waypoint, and reports `available: true, mode: 'beacon'`. If the scanner is missing, fewer than 3 beacons are heard, or scanning fails, it returns `available: false` with a clear spoken message and **all directions are blocked**.

---

## 5. Permissions and failure handling

Android permissions declared in `app.json`: `RECORD_AUDIO`, `ACCESS_FINE_LOCATION`, `ACCESS_COARSE_LOCATION`, `VIBRATE`, `BLUETOOTH_SCAN`, `BLUETOOTH_CONNECT`, `INTERNET`.

- **Microphone denied / speech service unavailable / network error**: spoken explanation plus manual buttons for every action.
- **Location denied or services off**: diagnostic message in Find a Store and Navigation; GPS is not used for indoor steps.
- **Positioning unavailable**: persistent red `POSITIONING UNAVAILABLE` banner, spoken error, error tone, and navigation stops instead of guessing.
- **Unmapped product / unavailable layout**: explicit spoken message; no directions are given.
- **Voice input unavailable (Expo Go)**: `recognitionService` looks up `ExpoSpeechRecognition` lazily. If the native module is missing, ShopSense announces that spoken commands require a development build, never crashes and keeps all manual buttons working.
- **Offline**: `expo-network` monitors connectivity and announces offline transitions plus a persistent `OFFLINE` banner. Shopping lists, saved layouts, turn-by-turn directions and beeps work offline. Speech recognition normally needs a network connection; it works offline only if an English on-device speech model is installed (`androidTriggerOfflineModelDownload()` in `expo-speech-recognition`). Otherwise ShopSense announces clearly that voice recognition is unavailable offline and all on-screen controls remain usable.
- **Outdated layouts**: each saved store shows its `Last updated` date and warns when the map is more than 30 days old; the warning is also spoken when selecting the store or opening its layout.

---

## 6. Data storage

`expo-sqlite` stores everything permanently in `shopsense.db` on the device:

- `stores`, `aisles`, `shelves`, `products`, `map_nodes`, `map_edges` — seeded with three distinct store layouts; layout edits and product moves persist.
- `shopping_lists`, `shopping_items` — multiple lists, quantities, completion status and explicit confirmation method (`voice` or `manual`).
- `preferences` — all accessibility settings, active store, active list, positioning mode and demo waypoint.
- `history` — timestamped event log viewable and clearable in Accessibility Settings.

User-scoped tables (`shopping_lists`, `history`, `preferences`) include a `user_id` column (default `local`) so multi-user authentication can be added later without a schema migration. No cloud account is required. **Accessibility Settings → Clear All Personal Data** requires a second confirmation and wipes all shopper data, restoring the built-in store maps, an empty default shopping list and default preferences.

---

## 7. Project structure

```
ShopSense/
├── App.js, index.js, app.json, package.json, eslint.config.js, tsconfig.json
├── src/
│   ├── app/                 # Expo Router screens (13 routes) + _layout.js
│   ├── navigation/          # AppNavigator shell, route map
│   ├── screens/             # 13 functional screens
│   ├── components/          # AccessibleButton, AccessibleTextInput, ModeBanner, StatusBanner, VoiceCommandBar
│   ├── context/AppContext.js# Central state, DB sync, navigation loop, beep scheduler, voice router
│   ├── database/            # SQLite schema/seeding (db.js) and repository.js
│   ├── services/            # speech, recognition, beeps, positioning, navigationEngine, parser, pickup
│   ├── utils/               # formatting, beepCadence, positioningMath, pickupVerification
│   └── constants/           # theme.js, stores.js (surveyed coordinate maps)
└── tests/                   # node:test unit tests
```

The original partial Kotlin/Jetpack Compose prototype is preserved in `../ShopSense-kotlin-native/`.
