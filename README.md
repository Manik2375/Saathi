<div align="center">
  <img src="./assets/android-icon-foreground.png" alt="Saathi icon" width="120" height="120" />
  <h1>Saathi</h1>
  <p><strong>A calm, everyday voice companion built for Indian families and elders.</strong></p>
  <p><em>Built for the Sarvam Year End Hackathon.</em></p>
</div>

---

## Why Saathi Exists

Modern smartphones are built for fast thumbs, tiny icons, and endless menus. For millions of Indian parents and grandparents, everyday tasks—checking an electricity bill in SMS, understanding a government letter or hospital report, finding an application number, or calling a family member—still feel stressful and confusing.

Most people don't need another complicated app. They need a **patient, trusted companion** that speaks their language, understands their phone, and gets small everyday jobs done with one tap.

<div align="center">
<img width="320" alt="Saathi home screen in Hindi" src="https://github.com/user-attachments/assets/8160a6b8-23a7-497d-b98c-e049966ec090" />
</div>

---

## Who It Is Built For

- **Elders and older adults** who prefer speaking in their mother tongue over typing on tiny keyboards.
- **Indian families** who want a calm, safe way for parents and grandparents to stay independent with bills, documents, calls, and messages.
- **First-time or less-confident smartphone users** who want large text, high contrast, and zero clutter instead of crowded app screens.

---

## What Saathi Can Do

- **11 Indian languages** — Screens, listening, and voice replies in English, Hindi, Bengali, Tamil, Telugu, Kannada, Malayalam, Marathi, Gujarati, Punjabi, and Odia.
- **One tap to talk** — Tap the big mic button and hear a short, warm voice reply.
- **Calls, contacts & SMS** — Call family, check recent calls (and say *"Call him"* right after), save new numbers, send direct SMS, or share document details—always asking to confirm first.
- **Bills & auto-read OTP** — Check bills, due dates, and application numbers from SMS on demand, or turn on optional auto-read for incoming OTP alerts in Settings.
- **Read photos & PDFs** — Snap a photo, pick from Gallery, or share directly from WhatsApp, then ask questions by voice.
- **Alarms, calendar & location** — Set alarms, check or add calendar events for today or tomorrow, and ask *"Where am I?"* by voice.

---

## How Saathi Differs from ChatGPT, Gemini & Other Assistants

General AI assistants are great for open-ended chatting and research—but they live in a separate box from an elder's actual phone and daily life.

| | **Saathi** | **ChatGPT / Gemini / Other Chat Apps** |
|---|---|---|
| **Interface** | One calm screen with one big mic button and oversized controls | Dense chat threads, tiny icons, keyboards, and cluttered menus |
| **Language experience** | Entire app UI, listening, and voice replies adapt to **11 Indian languages** | Often English-first menus with mixed or less natural regional phrasing |
| **Real phone actions** | Places **direct calls**, checks call history, saves contacts, sends **direct SMS**, sets alarms, manages calendar & checks location | Cannot directly perform phone actions from inside the chat |
| **SMS & bill awareness** | Reads your **real SMS inbox on demand** to answer bill, due date, PNR, or application number questions — plus optional auto-read for incoming OTP alerts | No access to your SMS inbox unless you manually copy-paste messages |
| **Share-to-read documents** | Share any bill/letter straight from **WhatsApp or Gallery** into Saathi, ask by voice, and forward the summary to family | Requires opening the app, uploading, typing prompts, and copying results back out |
| **Privacy by design** | SMS messages stay on your phone until you ask an inbox/bill question; mandatory confirmation before calls, SMS, saving contacts, or adding events | You have to manually decide what personal text to paste into a prompt |
| **Tone & pacing** | Short, warm, respectful 1–2 sentence spoken answers designed to be heard aloud | Often long, markdown-heavy paragraphs better suited for reading on a laptop |

---

## Quick Start

### 1. Download the app
Download the latest **`Saathi.apk`** from **[GitHub Releases](https://github.com/Manik2375/Saathi/releases)** and install it on your Android phone.

### 2. Run the backend server
Make sure your computer and phone are on the **same Wi-Fi network**, then:

```bash
cd server
npm install
```

Create `server/.env` with your Sarvam AI API key:
```env
SARVAM_API_KEY=your_sarvam_api_key_here
```

Start the server:
```bash
npm run dev
```
The server runs on port `3000` (`http://<your-computer-ip>:3000`).

### 3. Connect the app to your backend
1. Open **Saathi** on your phone.
2. Tap the **Settings** (gear) icon in the top-right corner.
3. Enter your backend URL (for example, `http://192.168.1.8:3000`).
4. Tap **Test** to confirm the connection—you're ready to speak!

> Looking to build from source, run locally with Metro, or compile your own APK? See **[DEVELOPMENT.md](./DEVELOPMENT.md)**.

---

## Future Scope

- **Recurring medicine schedules** — Automated daily pill reminders and follow-up nudges without setting each alarm manually.
- **Scam & fraud SMS protection** — Automatically warn elders in simple language about suspicious links, fake KYC alerts, and OTP scams.
- **Contact chooser for duplicate names** — Display a clear, large-button picker whenever more than one contact matches a spoken name (e.g., multiple "Rahul" or "Doctor" entries).
- **Hosted cloud backend** — Deploy the voice server so families can install Saathi and start using it right away without running a computer on home Wi-Fi.
- **Richer document understanding** — Better support for multi-page PDFs, handwritten prescriptions, and saving key details (amounts, due dates, reference numbers) for quick recall later.
- **Offline fallback & faster wake-up** — Handle simple commands like calling favorite contacts even on patchy networks.
- **Family caregiver updates** — Optional, consent-based summaries so children living in another city can help keep track of pending bills or important letters.
