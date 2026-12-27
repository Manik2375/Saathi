# Saathi — Development Guide

Technical setup for running **Saathi** locally on an Android device (no EAS cloud builds required).

For product overview and quick APK setup, see **[README.md](./README.md)**.

---

## 1. Prerequisites

- **Node.js 22+** and **npm**
- **JDK 25** (on Fedora: `sudo dnf install -y java-25-openjdk-devel`)
  > Gradle 9.4.1 (pinned by Expo SDK 58) supports JDK 17–26, not JDK 27.
- **Android SDK** (install **Android Studio** and complete the Standard setup so the SDK lives at `~/Android/Sdk`)
- A **Sarvam AI API key** (for STT, LLM, TTS, and Document AI)
- An Android phone with **USB debugging** enabled (**Settings → Developer options**)

Add Java and Android environment variables to `~/.bashrc`, then run `source ~/.bashrc`:

```bash
export JAVA_HOME=/usr/lib/jvm/java-25-openjdk
export ANDROID_HOME=$HOME/Android/Sdk
export PATH=$PATH:$ANDROID_HOME/emulator:$ANDROID_HOME/platform-tools:$ANDROID_HOME/cmdline-tools/latest/bin
```

---

## 2. Install Dependencies

```bash
npm install
cd server && npm install && cd ..
```

---

## 3. Configure and Start the Backend Server

Create `server/.env` (this file is gitignored—never commit it):

```env
SARVAM_API_KEY=your_sarvam_api_key_here
```

Start the backend:

```bash
cd server
npm run dev
```

The server listens on `0.0.0.0:3000`. Make sure your phone and laptop are on the **same Wi-Fi network** and find your laptop's LAN IP (e.g. `hostname -I`), then enter `http://<your-lan-ip>:3000` in **Saathi → Settings → Server URL** and tap **Test**.

### Backend endpoints
- `GET /health` — connectivity check
- `POST /api/voice` — audio transcription (`saaras:v3`), fast intent routing (`sarvam-prism`), chat/call/message/document handling (`sarvam-105b-conversations`), and speech output (`bulbul:v4-flash`)
- `POST /api/voice/answer-with-sms` — answers an SMS-related voice query using selected messages sent on demand
- `POST /api/document` — async Sarvam Document AI OCR + spoken ready prompt
- `POST /api/sms` — summarizes recent bill-related SMS messages
- `GET /api/audio/:id` — streams temporary synthesized audio replies

---

## 4. Build & Install the Android Development Build (First Time)

```bash
npx expo prebuild --platform android
echo "sdk.dir=$HOME/Android/Sdk" > android/local.properties
npx expo run:android --device
```

Select your connected Android phone when prompted.

> `npx expo prebuild` wipes `android/local.properties`, so recreate it after every prebuild. You only need to re-run this step when adding native dependencies, changing `app.json`, or editing local Expo modules (`modules/`).

---

## 5. Daily Development Iteration

With the backend server running in one terminal, start Metro in another:

```bash
npx expo start
```

Open **Saathi** on your phone. JavaScript/TypeScript changes reload automatically with Fast Refresh.

---

## 6. Build a Standalone Release APK (For GitHub Releases)

To compile a standalone APK that bundles the JavaScript inside (no Metro/laptop needed to launch the app, though it still connects to the backend URL):

```bash
npx tsc --noEmit && \
npx expo prebuild --platform android --no-install && \
echo "sdk.dir=$HOME/Android/Sdk" > android/local.properties && \
source ~/.bashrc && \
cd android && \
./gradlew assembleRelease -x lint -x test --configure-on-demand --build-cache -PreactNativeArchitectures=arm64-v8a && \
mkdir -p ../releases && \
cp app/build/outputs/apk/release/app-release.apk ../releases/Saathi.apk
```

The output APK is saved to `releases/Saathi.apk` (gitignored).

> **Faster rebuilds:** If you haven't changed `app.json`, plugins, or native modules, skip `prebuild` and run Gradle directly from `android/`.

---

## 7. Project Structure

- `src/screens/` — Welcome, Language, Permissions, Home, and Dev Inspector screens
- `src/components/` — Voice orb button, transcript/activity cards, confirmation sheet, photo picker sheet, pill button
- `src/i18n/strings.ts` — Localized UI copy for all 11 supported Indian languages
- `src/services/` — API client, theme tokens, and language/storage helpers
- `modules/saathi-sms/` — Native Kotlin module for reading SMS inbox & permissions
- `modules/saathi-share/` — Native Kotlin module for Android Share Sheet targets
- `modules/saathi-actions/` — Native Kotlin module for contacts search, direct calls, direct SMS, and WhatsApp links
- `plugins/` — Expo config plugins (share intent filters, cleartext LAN HTTP)
- `server/` — Express backend integrating Sarvam AI (STT, LLM, TTS, Document AI)
