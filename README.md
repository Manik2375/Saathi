<div align="center">
  <img src="./assets/android-icon-foreground.png" alt="Saathi icon" width="120" height="120" />
  <h1>Saathi</h1>
  <p><strong>A calm, everyday voice companion built for Indian families and elders.</strong></p>
  <p><em>Built for the Sarvam Year End Hackathon.</em></p>
</div>

---

## About Saathi

Smartphones can feel crowded, tiny, and overwhelming—especially for parents and grandparents who just want simple help in their own language.

**Saathi** turns everyday phone tasks into a friendly conversation. Open the app, tap one big button, and speak naturally. Saathi listens carefully, replies in a warm and respectful voice, and keeps every screen calm, large, and effortless to read.

<div align="center">
  <img src="./docs/app-home.jpg" alt="Saathi home screen in Hindi" width="320" />
</div>

### What makes Saathi thoughtful
- **Speak in your own language** — Works in **Hindi, English, Tamil, Telugu, Marathi, Bengali, and Kannada**. Every button, message, and spoken reply follows your chosen language.
- **Built for clarity and comfort** — Soft off-white background, generous spacing, large high-contrast text, and big touch-friendly buttons designed for older hands and eyes.
- **One button, zero confusion** — Tap the warm microphone button to start speaking, see a clear **Mic On** indicator while listening, and hear Saathi speak back aloud while showing the reply on screen.
- **Ready for bills, letters, and sharing** — Quickly check bills, take or pick a photo of any document, or share photos and PDFs directly to Saathi from WhatsApp, Gallery, or Files.
- **Always safe before acting** — Clear confirmation screens before sensitive actions like calling family or sending a message.

---

## Development Steps

Follow these steps to run **Saathi** locally on your Android phone (no cloud build required).

### 1. Prerequisites
- **Node.js 22+** and **npm**
- **JDK 25** (on Fedora: `sudo dnf install -y java-25-openjdk-devel`)
- **Android SDK** (install **Android Studio** and complete the Standard setup so the SDK lives at `~/Android/Sdk`)
- A **Sarvam AI API key** for voice transcription, chat replies, and speech output
- An Android phone with **USB debugging** enabled (under **Settings → Developer options**)

Add your Java and Android paths to `~/.bashrc`, then run `source ~/.bashrc`:
```bash
export JAVA_HOME=/usr/lib/jvm/java-25-openjdk
export ANDROID_HOME=$HOME/Android/Sdk
export PATH=$PATH:$ANDROID_HOME/emulator:$ANDROID_HOME/platform-tools:$ANDROID_HOME/cmdline-tools/latest/bin
```

### 2. Install dependencies
```bash
npm install
cd server && npm install && cd ..
```

### 3. Configure and start the voice server
Create `server/.env`:
```env
SARVAM_API_KEY=your_sarvam_api_key_here
```

Start the server:
```bash
cd server
npm run dev
```
It runs on port `3000` (`http://<your-computer-ip>:3000`). Make sure your phone and computer are on the same Wi-Fi network.

### 4. Build and install the Android app (first time)
```bash
npx expo prebuild --platform android
echo "sdk.dir=$HOME/Android/Sdk" > android/local.properties
npx expo run:android --device
```
Select your connected Android phone when prompted. You only need to repeat this step when adding native packages or updating `app.json`.

### 5. Daily development
With the server running in one terminal, start the app in another:
```bash
npx expo start
```
Open **Saathi** on your phone—changes to the UI and app logic reload automatically as you save.

If your computer's Wi-Fi IP changes, open **Settings** inside Saathi to update the **Server URL** and tap **Test**.
