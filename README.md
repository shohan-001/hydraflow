# HydraFlow — Native Water Reminder App (Expo / React Native)

A calm, refreshing hydration tracker and smart reminder app for **iOS** and **Android**.

## Features
- **Animated Water-Wave Gauge**: Smooth dual-wave circular progress indicator with real-time percentage, consumed/goal readout, and remaining volume.
- **Light & Deep-Ocean Dark Theme**: Switch between **Auto (System)**, **Light**, and **Dark** modes in Settings or with a one-tap header toggle.
- **One-Tap Quick Add & Custom Entry**: Customizable cup presets (`150 ml`, `250 ml`, `500 ml`, `750 ml` or `oz`), quick Undo, and a custom drink modal.
- **Custom Notifications & Quiet Hours**: Create, edit, and rotate your own custom reminder titles/messages (with optional `{sip}`, `{goal}`, `{remaining}`, `{consumed}`, and `{deficit}` placeholders), pick from tone presets (**Calm**, **Coach**, **Minimal**), customize your Smart Catch-Up Nudge text, and configure the notification quick-log button amount (`+150`–`+500 ml`).
- **Smart Catch-Up Nudges**: Evaluates your real-time intake against your expected waking-hour pace and surfaces a gentle catch-up suggestion (both in-app and as an adaptive local nudge).
- **Hydration History, Streaks & 7-Day Stats**: Current & best streak tracking, 7-day daily average, interactive bar chart with daily goal line, and per-day drink log breakdown.
- **Personalized Goal Calculator**: Recommends your daily hydration goal from body weight, activity level, and climate — or lets you set a manual goal in `ml` or `oz`.

## Running the App

```bash
cd hydraflow
npm install
npm start
```

- **Try on your phone right away**: Install **Expo Go** (iOS / Android) and scan the QR code shown by `npm start`.
- **Android Emulator / Device**: `npm run android`
- **iOS Simulator (macOS)**: `npm run ios`
- **Verify TypeScript & Tests**:
  ```bash
  npm run typecheck
  npm test
  ```

> **Note on notifications in Expo Go**: Local scheduled notifications work on physical Android and iOS devices; for full background notification customization or App Store / Play Store distribution, build a native binary with `npx eas build`.
