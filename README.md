# Saathi

A calm, accessible Android voice companion built with **Expo (React Native + TypeScript)**. Designed with generous whitespace, large high-contrast typography, soft off-white surfaces (`#F7F5F0`), warm terracotta accents (`#C86D51`), and smooth spring animations powered by `react-native-reanimated`.

> **Current status:** Local-only Android dev build. Real device permissions and capture are wired for **Microphone**, **SMS**, **Gallery**, and **Camera**, plus a built-in **Dev Mode Inspector**. Backend services (speech-to-text, bill parsing, OCR read-aloud, calling, and WhatsApp sending) are not connected yet.

## Features

- **4-step onboarding & main flow**
  1. **Welcome Screen** — Branded Saathi icon banner, animated breathing emblem, greeting, and Get Started action.
  2. **Language Selection** — Large cards for 7 Indian languages in native script + English label, persisted in `AsyncStorage`.
  3. **Permissions Setup** — Plain-language rows requesting real Android runtime permissions for Microphone, SMS, Gallery, and Camera (plus a preview toggle for Contacts & Calls).
  4. **Home / Ready Screen** — Large gradient animated mic orb with live audio-level metering halo, real audio recording & playback (`expo-audio`), quick actions for **Check bills** (real SMS inbox count) and **Read photo** (Camera or Gallery picker sheet with preview card), and a Settings sheet with confirmation dialog previews.
- **Full 7-Language UI Localization**
  - English, Hindi (`हिन्दी`), Tamil (`தமிழ்`), Telugu (`తెలుగు`), Marathi (`मराठी`), Bengali (`বাংলা`), and Kannada (`ಕನ್ನಡ`).
  - All screens, sheets, status messages, and Android SMS permission rationale dialogs follow the selected language.
  - **Dev Mode** intentionally remains in English.
- **Built-in Dev Mode Inspector**
  - Toggle **Dev Mode** in the top bar on the Home screen to reveal the **Open Gallery & SMS Inspector** link.
  - Inspect real recent **Gallery** photos (thumbnails, filename, dimensions, timestamp, raw `content://` URI), real **SMS** inbox messages, and live **Permission Status** in a dedicated screen.
- **Local Native SMS Reader Module**
  - Custom autolinked Expo Kotlin module at `modules/saathi-sms/` querying Android's `Telephony.Sms.Inbox.CONTENT_URI` when `READ_SMS` is granted.
- **Custom Branding & Native Splash Screen**
  - Custom terracotta microphone icon across launcher icon, Android adaptive icon (foreground/background/monochrome), splash screen (`expo-splash-screen`), favicon, and Welcome screen banner.

## Project Structure

```text
Saathi/
├── App.tsx                       # Root state, AsyncStorage hydration, splash screen, screen transitions, back button
├── app.json                      # Android package (com.saathi.app), permissions, config plugins
├── assets/                       # Launcher, adaptive, monochrome, splash, and favicon PNG assets
├── modules/
│   └── saathi-sms/               # Local Expo Kotlin module for reading real Android SMS inbox
└── src/
    ├── components/
    │   ├── ConfirmActionSheet.tsx
    │   ├── PhotoPickerSheet.tsx
    │   ├── PillButton.tsx
    │   ├── ScreenTransition.tsx
    │   ├── TranscriptCard.tsx
    │   └── VoiceMicButton.tsx
    ├── i18n/
    │   └── strings.ts            # Typed translations for all 7 languages
    ├── screens/
    │   ├── DevInspectorScreen.tsx
    │   ├── HomeScreen.tsx
    │   ├── LanguageScreen.tsx
    │   ├── PermissionsScreen.tsx
    │   └── WelcomeScreen.tsx
    ├── services/
    │   └── mockAssistant.ts      # Languages metadata, AsyncStorage helpers, UI preview actions
    ├── theme/
    │   └── tokens.ts             # Colors, spacing, typography, radii, shadows
    └── types/
        └── assistant.ts          # Shared TypeScript types
```

## Tech Stack

- **Expo SDK 58** / **React Native 0.88.2** / **React 19.3** / **TypeScript 6**
- `expo-dev-client` (local development builds — no EAS cloud builds)
- `expo-audio` (real microphone recording, dB metering, audio playback)
- `expo-image-picker` (camera & gallery picker)
- `expo-media-library` (real gallery querying via v58 `Query` API)
- `expo-splash-screen`, `expo-haptics`, `expo-linear-gradient`, `expo-status-bar`
- `react-native-reanimated` + `react-native-worklets`
- `@react-native-async-storage/async-storage`
- `react-native-safe-area-context`, `@expo/vector-icons`

## Local Android Setup (Linux)

### Prerequisites
- **Node.js 22+** and **npm**
- **JDK 25** (on Fedora 44: `sudo dnf install -y java-25-openjdk-devel` — note that Gradle `9.4.1` pinned by Expo SDK 58 supports JDK 17–26, not JDK 27)
- **Android SDK** (via Android Studio Standard setup, installing to `~/Android/Sdk`)

Add to `~/.bashrc` and run `source ~/.bashrc`:
```bash
export JAVA_HOME=/usr/lib/jvm/java-25-openjdk
export ANDROID_HOME=$HOME/Android/Sdk
export PATH=$PATH:$ANDROID_HOME/emulator:$ANDROID_HOME/platform-tools:$ANDROID_HOME/cmdline-tools/latest/bin
```

Enable **Developer options → USB debugging** on your Android phone, connect via USB, and verify:
```bash
adb devices
```

### Build & Run Locally (No EAS)

**First-time native setup & install on your connected phone:**
```bash
npm install
npx expo prebuild --platform android
echo "sdk.dir=$HOME/Android/Sdk" > android/local.properties
npx expo run:android --device
```
*(Re-run `npx expo prebuild --platform android`, recreate `android/local.properties`, and re-run `npx expo run:android --device` whenever you add/change native modules or `app.json`.)*

**Daily JS/TS iteration (no rebuild needed):**
```bash
npx expo start
```

### Checks
```bash
npx tsc --noEmit
npx expo export --platform android --output-dir /tmp/saathi-bundle-check && rm -rf /tmp/saathi-bundle-check
```
