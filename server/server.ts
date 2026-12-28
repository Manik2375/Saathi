import express from "express"
import multer from "multer"
import dotenv from "dotenv"
import fs from "fs"
import crypto from "crypto"
import { transcribeAudio } from "./services/saras.js"
import {
    askSarvam,
    detectAssistantIntent,
    draftShareMessage,
    selectRelevantSms,
    extractReminderDetails,
    extractCalendarEventDetails,
    extractSaveContactDetails,
    type ChatHistoryItem,
    type SmsInput,
} from "./services/sarvam105b.js"

function parseHistory(raw: unknown): ChatHistoryItem[] {
    let list: unknown = raw
    if (typeof raw === "string") {
        try {
            list = JSON.parse(raw)
        } catch {
            return []
        }
    }
    if (!Array.isArray(list)) return []
    return list
        .filter(
            (item): item is ChatHistoryItem =>
                Boolean(item) &&
                typeof item === "object" &&
                ((item as ChatHistoryItem).role === "user" ||
                    (item as ChatHistoryItem).role === "assistant") &&
                typeof (item as ChatHistoryItem).content === "string" &&
                (item as ChatHistoryItem).content.trim().length > 0
        )
        .map((item) => ({
            role: item.role,
            content: item.content.trim().slice(0, 500),
        }))
        .slice(-2)
}
import { synthesizeSpeech, resolveTtsLanguage } from "./services/tts.js"
import { extractTextFromDocument } from "./services/documentAI.js"

dotenv.config()

const app = express()
const PORT = Number(process.env.PORT || 3000)

const upload = multer({ dest: "uploads/" })

if (!fs.existsSync("uploads")) {
    fs.mkdirSync("uploads")
}

interface StoredAudio {
    buffer: Buffer
    mimeType: string
    createdAt: number
}

const audioStore = new Map<string, StoredAudio>()
const AUDIO_TTL_MS = 5 * 60 * 1000
const MAX_AUDIO_ITEMS = 40

function pruneAudioStore() {
    const now = Date.now()
    for (const [key, item] of audioStore.entries()) {
        if (now - item.createdAt > AUDIO_TTL_MS) {
            audioStore.delete(key)
        }
    }
    while (audioStore.size > MAX_AUDIO_ITEMS) {
        const oldestKey = audioStore.keys().next().value
        if (!oldestKey) break
        audioStore.delete(oldestKey)
    }
}

async function generateAndStoreAudio(answer: string, targetLang: string) {
    let audioUrl: string | null = null
    let ttsModel: string | null = null
    let speaker: string | null = null
    let ttsError: string | null = null

    if (answer) {
        try {
            console.log("Synthesizing TTS...", targetLang)
            const speech = await synthesizeSpeech(answer, targetLang)
            pruneAudioStore()
            const id = crypto.randomUUID()
            audioStore.set(id, {
                buffer: speech.audioBuffer,
                mimeType: speech.mimeType,
                createdAt: Date.now(),
            })
            audioUrl = `/api/audio/${id}`
            ttsModel = speech.model
            speaker = speech.speaker
            console.log(
                `TTS ready: ${audioUrl} (${speech.audioBuffer.length} bytes, ${speech.model}, ${speech.speaker})`
            )
        } catch (err: any) {
            console.error("TTS Error:", err?.response?.data || err.message)
            ttsError = err?.response?.data?.error?.message || err.message || "TTS failed"
        }
    }

    return { audioUrl, ttsModel, speaker, ttsError }
}

app.use(express.json({ limit: "2mb" }))

app.get("/health", (_req, res) => {
    res.json({ status: "Saathi backend is running" })
})

app.get("/api/audio/:id", (req, res) => {
    pruneAudioStore()
    const entry = audioStore.get(req.params.id)
    if (!entry) {
        res.status(404).json({ error: "Audio clip expired or not found" })
        return
    }
    res.setHeader("Content-Type", entry.mimeType)
    res.setHeader("Content-Length", String(entry.buffer.length))
    res.setHeader("Accept-Ranges", "bytes")
    res.setHeader("Cache-Control", "no-store")
    res.send(entry.buffer)
})

app.post("/api/voice", upload.single("audio"), async (req, res) => {
    if (!req.file) {
        res.status(400).json({ error: "No audio file sent" })
        return
    }

    const audioPath = req.file.path
    const requestedLang = typeof req.body?.languageCode === "string" ? req.body.languageCode : null
    const selectedLang = requestedLang ? resolveTtsLanguage(requestedLang) : null
    const documentText = typeof req.body?.documentText === "string" ? req.body.documentText.trim() : ""
    const documentName = typeof req.body?.documentName === "string" ? req.body.documentName.trim() : ""
    const lastContactName =
        typeof req.body?.lastContactName === "string" ? req.body.lastContactName.trim() : ""
    const lastContactNumber =
        typeof req.body?.lastContactNumber === "string" ? req.body.lastContactNumber.trim() : ""
    const lastContact = lastContactName
        ? { name: lastContactName, number: lastContactNumber || undefined }
        : null
    const history = parseHistory(req.body?.history)

    try {
        console.log(
            "Transcribing audio...",
            req.file.originalname,
            req.file.mimetype,
            "| Selected lang:",
            selectedLang ?? "unknown",
            documentText ? `| Doc attached (${documentText.length} chars)` : ""
        )
        const stt = await transcribeAudio(
            audioPath,
            req.file.originalname || "audio.m4a",
            req.file.mimetype || "audio/mp4",
            selectedLang
        )
        const transcript = stt.transcript
        const targetLang = selectedLang ?? resolveTtsLanguage(stt.languageCode)
        console.log("Transcript:", transcript, "| Using lang:", targetLang)

        if (!transcript) {
            res.json({
                transcript: "",
                answer: "",
                audioUrl: null,
                languageCode: targetLang,
                needsSms: false,
                usedSms: false,
                usedDocument: false,
            })
            return
        }

        const assistantIntent = await detectAssistantIntent(
            transcript,
            Boolean(documentText),
            lastContact
        )
        console.log("Assistant intent:", assistantIntent)

        if (assistantIntent.intent === "call" && assistantIntent.contactQuery) {
            const confirmPrompt = await askSarvam(
                `The user wants to call "${assistantIntent.contactQuery}". Write one short, calm sentence asking them to confirm before placing the call.`,
                targetLang
            )
            const tts = await generateAndStoreAudio(confirmPrompt, targetLang)
            res.json({
                action: "call",
                needsSms: false,
                usedSms: false,
                usedDocument: false,
                contactQuery: assistantIntent.contactQuery,
                contactNumber:
                    assistantIntent.useLastContact && lastContact?.number
                        ? lastContact.number
                        : undefined,
                searchTerms: assistantIntent.searchTerms,
                transcript,
                answer: confirmPrompt,
                languageCode: targetLang,
                ...tts,
            })
            return
        }

        if (assistantIntent.intent === "message" && assistantIntent.contactQuery) {
            const channel = assistantIntent.channel || "sms"
            const messageText =
                assistantIntent.messageDraft && !documentText
                    ? assistantIntent.messageDraft
                    : await draftShareMessage(transcript, targetLang, documentText, documentName)

            const channelLabel = channel === "sms" ? "SMS" : "WhatsApp"
            const confirmPrompt = await askSarvam(
                `The user wants to send a ${channelLabel} message to "${assistantIntent.contactQuery}". Write one short, calm sentence asking them to check the message and confirm before sending.`,
                targetLang
            )
            const tts = await generateAndStoreAudio(confirmPrompt, targetLang)
            res.json({
                action: "message",
                channel,
                needsSms: false,
                usedSms: false,
                usedDocument: Boolean(documentText),
                contactQuery: assistantIntent.contactQuery,
                contactNumber:
                    assistantIntent.useLastContact && lastContact?.number
                        ? lastContact.number
                        : undefined,
                searchTerms: assistantIntent.searchTerms,
                messageText,
                transcript,
                answer: confirmPrompt,
                languageCode: targetLang,
                ...tts,
            })
            return
        }

        if (assistantIntent.intent === "sms_lookup" && !documentText) {
            res.json({
                needsSms: true,
                transcript,
                searchTerms: assistantIntent.searchTerms,
                languageCode: targetLang,
            })
            return
        }

        if (assistantIntent.intent === "call_log") {
            res.json({ action: "call_log", transcript, languageCode: targetLang })
            return
        }

        if (assistantIntent.intent === "location_share") {
            res.json({ action: "location_share", transcript, languageCode: targetLang })
            return
        }

        if (assistantIntent.intent === "calendar_read") {
            res.json({ action: "calendar_read", transcript, languageCode: targetLang })
            return
        }

        if (assistantIntent.intent === "calendar_add") {
            const daysFromNow = assistantIntent.calendarDaysFromNow ?? 0
            const hour = assistantIntent.calendarHour ?? 10
            const minute = assistantIntent.calendarMinute ?? 0
            // Compute exact epoch ms for hour:minute in IST (UTC+05:30)
            const IST_OFFSET_MS = 330 * 60_000
            const nowIst = new Date(Date.now() + IST_OFFSET_MS)
            const startIstMidnightUtcMs = Date.UTC(
                nowIst.getUTCFullYear(),
                nowIst.getUTCMonth(),
                nowIst.getUTCDate() + daysFromNow,
                hour,
                minute,
                0,
                0
            )
            const startMs = startIstMidnightUtcMs - IST_OFFSET_MS
            const timeLabel = `${hour.toString().padStart(2, "0")}:${minute.toString().padStart(2, "0")}`
            const dayLabel = daysFromNow === 0 ? "today" : daysFromNow === 1 ? "tomorrow" : `in ${daysFromNow} days`
            const confirmMsg = await askSarvam(
                `Confirm adding calendar event: "${assistantIntent.calendarTitle}" on ${dayLabel} at ${timeLabel}. Write one calm short sentence asking the user to confirm.`,
                targetLang
            )
            const tts = await generateAndStoreAudio(confirmMsg, targetLang)
            res.json({
                action: "calendar_add",
                transcript,
                answer: confirmMsg,
                languageCode: targetLang,
                calendarTitle: assistantIntent.calendarTitle,
                calendarStartMs: startMs,
                calendarDurationMinutes: assistantIntent.calendarDurationMinutes ?? 60,
                ...tts,
            })
            return
        }

        if (assistantIntent.intent === "set_reminder") {
            const hour = assistantIntent.reminderHour ?? 8
            const minute = assistantIntent.reminderMinute ?? 0
            const timeLabel = `${hour.toString().padStart(2, "0")}:${minute.toString().padStart(2, "0")}`
            const confirmMsg = await askSarvam(
                `Setting alarm for ${timeLabel} with label "${assistantIntent.reminderLabel}". Write one calm short sentence telling the user the alarm will be set and they can confirm.`,
                targetLang
            )
            const tts = await generateAndStoreAudio(confirmMsg, targetLang)
            res.json({
                action: "set_reminder",
                transcript,
                answer: confirmMsg,
                languageCode: targetLang,
                reminderLabel: assistantIntent.reminderLabel ?? "Reminder",
                reminderHour: hour,
                reminderMinute: minute,
                ...tts,
            })
            return
        }

        if (assistantIntent.intent === "save_contact") {
            const confirmMsg = await askSarvam(
                `Saving contact: "${assistantIntent.saveContactName}" with number ${assistantIntent.saveContactPhone}. Write one calm short sentence asking the user to confirm before saving.`,
                targetLang
            )
            const tts = await generateAndStoreAudio(confirmMsg, targetLang)
            res.json({
                action: "save_contact",
                transcript,
                answer: confirmMsg,
                languageCode: targetLang,
                saveContactName: assistantIntent.saveContactName,
                saveContactPhone: assistantIntent.saveContactPhone,
                ...tts,
            })
            return
        }

        if (documentText) {
            console.log("Asking Sarvam LLM with active document...", targetLang, documentName)
            const answer = await askSarvam(transcript, targetLang, {
                documentText,
                documentName: documentName || "Document",
                history,
            })
            console.log("Answer (Doc):", answer)

            const tts = await generateAndStoreAudio(answer, targetLang)

            res.json({
                needsSms: false,
                usedSms: false,
                usedDocument: true,
                transcript,
                answer,
                languageCode: targetLang,
                ...tts,
            })
            return
        }

        console.log("Asking Sarvam LLM...", targetLang)
        const answer = await askSarvam(transcript, targetLang, { history })
        console.log("Answer:", answer)

        const tts = await generateAndStoreAudio(answer, targetLang)

        res.json({
            needsSms: false,
            usedSms: false,
            usedDocument: false,
            transcript,
            answer,
            languageCode: targetLang,
            ...tts,
        })
    } catch (err: any) {
        console.error("Error:", err?.response?.data || err.message)
        res.status(500).json({
            error: "Something went wrong",
            details: err?.response?.data || err.message,
        })
    } finally {
        fs.unlink(audioPath, () => { })
    }
})

app.post("/api/voice/answer-with-sms", async (req, res) => {
    const transcript = typeof req.body?.transcript === "string" ? req.body.transcript.trim() : ""
    const requestedLang = typeof req.body?.languageCode === "string" ? req.body.languageCode : null
    const targetLang = resolveTtsLanguage(requestedLang)
    const searchTerms = Array.isArray(req.body?.searchTerms)
        ? req.body.searchTerms.filter((t: unknown): t is string => typeof t === "string")
        : []
    const smsPermissionGranted = Boolean(req.body?.smsPermissionGranted)
    const rawMessages = Array.isArray(req.body?.smsMessages)
        ? (req.body.smsMessages as SmsInput[])
        : []

    if (!transcript) {
        res.status(400).json({ error: "Missing transcript" })
        return
    }

    try {
        const { selected, matchedCount } = selectRelevantSms(rawMessages, searchTerms, 25)
        console.log(
            `Answering with SMS | lang=${targetLang} | perm=${smsPermissionGranted} | inbox=${rawMessages.length} | sent=${selected.length} | matched=${matchedCount}`
        )

        const answer = await askSarvam(transcript, targetLang, {
            smsMessages: selected,
            smsPermissionGranted,
            history: parseHistory(req.body?.history),
        })
        console.log("Answer (SMS):", answer)

        const tts = await generateAndStoreAudio(answer, targetLang)

        res.json({
            needsSms: false,
            usedSms: true,
            matchedSmsCount: matchedCount,
            transcript,
            answer,
            languageCode: targetLang,
            ...tts,
        })
    } catch (err: any) {
        console.error("SMS Answer Error:", err?.response?.data || err.message)
        res.status(500).json({
            error: "Something went wrong",
            details: err?.response?.data || err.message,
        })
    }
})

interface CallLogInput {
    id: string;
    number: string;
    name: string;
    type: "incoming" | "outgoing" | "missed" | "rejected" | "unknown";
    date: number;
    duration: number;
}

app.post("/api/voice/answer-with-calls", async (req, res) => {
    const transcript = typeof req.body?.transcript === "string" ? req.body.transcript.trim() : ""
    const requestedLang = typeof req.body?.languageCode === "string" ? req.body.languageCode : null
    const targetLang = resolveTtsLanguage(requestedLang)
    const callLogPermissionGranted =
        typeof req.body?.callLogPermissionGranted === "boolean"
            ? req.body.callLogPermissionGranted
            : true
    const callLogs = Array.isArray(req.body?.callLogs)
        ? (req.body.callLogs as CallLogInput[])
        : []

    if (!transcript) {
        res.status(400).json({ error: "Missing transcript" })
        return
    }

    const sortedLogs = [...callLogs].sort((a, b) => b.date - a.date).slice(0, 20)
    const fmtCall = (c: CallLogInput) => {
        // Show ONLY the name when available so the assistant doesn't read out phone numbers unnecessarily
        const label = c.name?.trim() ? c.name.trim() : c.number || "Unknown"
        const when = new Date(c.date).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })
        const dur = c.duration > 0 ? `, ${Math.floor(c.duration / 60)}m ${c.duration % 60}s` : ""
        return `${c.type.toUpperCase()} | ${label} | ${when}${dur}`
    }
    const latestOverall = sortedLogs[0]
    const latestIncoming = sortedLogs.find((c) => c.type === "incoming")
    const latestOutgoing = sortedLogs.find((c) => c.type === "outgoing")
    const latestMissed = sortedLogs.find((c) => c.type === "missed" || c.type === "rejected")
    const nowStr = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })

    const summaryLines = latestOverall
        ? [
            `Current time (IST): ${nowStr}`,
            `Most recent call overall (#1): ${fmtCall(latestOverall)}`,
            latestIncoming ? `Most recent incoming call: ${fmtCall(latestIncoming)}` : null,
            latestOutgoing ? `Most recent outgoing call: ${fmtCall(latestOutgoing)}` : null,
            latestMissed ? `Most recent missed/rejected call: ${fmtCall(latestMissed)}` : null,
            "",
            "All recent calls (newest first):",
            ...sortedLogs.map((c, i) => `${i + 1}. ${fmtCall(c)}`),
        ].filter((line): line is string => line !== null)
        : []
    const logsText = summaryLines.join("\n")

    console.log(
        `Answering with Call Log | lang=${targetLang} | perm=${callLogPermissionGranted} | count=${callLogs.length}`
    )

    try {
        const answer = await askSarvam(transcript, targetLang, {
            callLogs: logsText,
            callLogPermissionGranted,
            history: parseHistory(req.body?.history),
        })
        const lowerAnswer = answer.toLowerCase()
        const matchedCall =
            sortedLogs.find((c) => {
                const nameHit = c.name && lowerAnswer.includes(c.name.trim().toLowerCase())
                const tailDigits = c.number.replace(/\D/g, "").slice(-6)
                const numHit = tailDigits.length >= 6 && answer.replace(/\D/g, "").includes(tailDigits)
                return Boolean(nameHit || numHit)
            }) ?? sortedLogs[0]
        const mentionedContact = matchedCall
            ? {
                name: (matchedCall.name || matchedCall.number || "").trim(),
                number: matchedCall.number,
            }
            : null
        const tts = await generateAndStoreAudio(answer, targetLang)
        res.json({
            transcript,
            answer,
            languageCode: targetLang,
            usedCallLog: true,
            mentionedContact,
            ...tts,
        })
    } catch (err: any) {
        console.error("Call Log Answer Error:", err?.response?.data || err.message)
        res.status(500).json({ error: "Something went wrong", details: err?.response?.data || err.message })
    }
})

app.post("/api/voice/answer-with-location", async (req, res) => {
    const transcript = typeof req.body?.transcript === "string" ? req.body.transcript.trim() : ""
    const targetLang = resolveTtsLanguage(typeof req.body?.languageCode === "string" ? req.body.languageCode : null)
    const lat = typeof req.body?.lat === "number" ? req.body.lat : null
    const lng = typeof req.body?.lng === "number" ? req.body.lng : null
    const address = typeof req.body?.address === "string" ? req.body.address : ""

    if (!transcript) { res.status(400).json({ error: "Missing transcript" }); return }

    const locationContext = lat !== null && lng !== null
        ? `User's current location: ${address || `${lat.toFixed(5)}, ${lng.toFixed(5)}`}. Coordinates: ${lat.toFixed(5)}, ${lng.toFixed(5)}.`
        : "Location permission was denied or location could not be determined."

    try {
        const answer = await askSarvam(transcript, targetLang, {
            documentText: locationContext,
            documentName: "Current Location",
            history: parseHistory(req.body?.history),
        })
        const tts = await generateAndStoreAudio(answer, targetLang)
        res.json({ transcript, answer, languageCode: targetLang, ...tts })
    } catch (err: any) {
        res.status(500).json({ error: "Something went wrong", details: err?.response?.data || err.message })
    }
})

app.post("/api/voice/answer-with-calendar", async (req, res) => {
    const transcript = typeof req.body?.transcript === "string" ? req.body.transcript.trim() : ""
    const targetLang = resolveTtsLanguage(typeof req.body?.languageCode === "string" ? req.body.languageCode : null)
    const events = Array.isArray(req.body?.events) ? req.body.events as Array<{ title: string; startMs: number; endMs: number; allDay: boolean; location: string }> : []

    if (!transcript) { res.status(400).json({ error: "Missing transcript" }); return }

    const IST_OFFSET_MS = 330 * 60_000
    const istDayKey = (ms: number) => {
        const d = new Date(ms + IST_OFFSET_MS)
        const dd = String(d.getUTCDate()).padStart(2, "0")
        const mm = String(d.getUTCMonth() + 1).padStart(2, "0")
        return `${dd}/${mm}/${d.getUTCFullYear()}`
    }
    const nowMs = Date.now()
    const todayKey = istDayKey(nowMs)
    const tomorrowKey = istDayKey(nowMs + 86_400_000)
    const dayAfterKey = istDayKey(nowMs + 2 * 86_400_000)

    const header = [
        `Today (IST): ${todayKey}`,
        `Tomorrow (IST): ${tomorrowKey}`,
        `Day after tomorrow (IST): ${dayAfterKey}`,
    ].join("\n")

    const calendarContext = events.length === 0
        ? `${header}\n\nNo upcoming events found in the user's calendar.`
        : `${header}\n\nUpcoming events:\n` + events.slice(0, 20).map((e, i) => {
            const key = istDayKey(e.startMs)
            const relTag =
                key === todayKey
                    ? "TODAY"
                    : key === tomorrowKey
                        ? "TOMORROW"
                        : key === dayAfterKey
                            ? "DAY AFTER TOMORROW"
                            : key
            const time = new Date(e.startMs).toLocaleTimeString("en-IN", {
                timeZone: "Asia/Kolkata",
                hour: "2-digit",
                minute: "2-digit",
            })
            const loc = e.location ? ` @ ${e.location}` : ""
            return `${i + 1}. [${relTag} · ${key}] ${e.title}${loc} — ${e.allDay ? "All day" : time}`
        }).join("\n")

    try {
        const answer = await askSarvam(transcript, targetLang, {
            documentText: calendarContext,
            documentName: "Upcoming Calendar",
            history: parseHistory(req.body?.history),
        })
        const tts = await generateAndStoreAudio(answer, targetLang)
        res.json({ transcript, answer, languageCode: targetLang, ...tts })
    } catch (err: any) {
        res.status(500).json({ error: "Something went wrong", details: err?.response?.data || err.message })
    }
})

app.post("/api/tts", async (req, res) => {
    const text = typeof req.body?.text === "string" ? req.body.text.trim() : ""
    const targetLang = resolveTtsLanguage(typeof req.body?.languageCode === "string" ? req.body.languageCode : null)
    if (!text) { res.status(400).json({ error: "Missing text" }); return }
    try {
        const tts = await generateAndStoreAudio(text, targetLang)
        res.json({ languageCode: targetLang, ...tts })
    } catch (err: any) {
        res.status(500).json({ error: "TTS failed", details: err?.response?.data || err.message })
    }
})

const DOC_READY_MESSAGES: Record<string, string> = {
    "en-IN": "I've read your document. What would you like to ask about it?",
    "hi-IN": "मैंने आपका दस्तावेज़ पढ़ लिया है। आप इसके बारे में क्या पूछना चाहते हैं?",
    "bn-IN": "আমি আপনার নথিটি পড়ে নিয়েছি। এ সম্পর্কে আপনি কী জানতে চান?",
    "ta-IN": "உங்கள் ஆவಣத்தைப் படித்துவிட்டேன். இதைப் பற்றி என்ன கேட்க விரும்புகிறீர்கள்?",
    "te-IN": "నేను మీ డాక్యుమెంట్ చదివాను. దీని గురించి మీరు ఏమి అడగాలనుకుంటున్నారు?",
    "kn-IN": "ನಾನು ನಿಮ್ಮ ದಾಖಲೆಯನ್ನು ಓದಿದ್ದೇನೆ. ಇದರ ಬಗ್ಗೆ ನೀವು ಏನು ಕೇಳಲು ಬಯಸುತ್ತೀರಿ?",
    "ml-IN": "ഞാൻ നിങ്ങളുടെ രേഖ വായിച്ചു. ഇതിനെക്കുറിച്ച് എന്താണ് ചോദിക്കേണ്ടത്?",
    "mr-IN": "मी तुमचे कागदपत्र वाचले आहे. तुम्हाला याबद्दल काय विचारायचे आहे?",
    "gu-IN": "મેં તમારો દસ્તાવેજ વાંચી લીધો છે. તમે આ વિશે શું પૂછવા માંગો છો?",
    "pa-IN": "ਮੈਂ ਤੁਹਾਡਾ ਦਸਤਾਵੇਜ਼ ਪੜ੍ਹ ਲਿਆ ਹੈ। ਤੁਸੀਂ ਇਸ ਬਾਰੇ ਕੀ ਪੁੱਛਣਾ ਚਾਹੁੰਦੇ ਹੋ?",
    "od-IN": "ମୁଁ ଆପଣଙ୍କ ଦସ୍ତାବିଜ୍ ପଢ଼ିସାରିଛି। ଏ ବିଷୟରେ ଆପଣ କଣ ପଚାରିବାକୁ ଚାହୁଁଛନ୍ତି?",
}

// Image/PDF → OCR → short ready prompt → TTS
app.post("/api/document", upload.single("file"), async (req, res) => {
    if (!req.file) {
        res.status(400).json({ error: "No file sent" })
        return
    }

    const filePath = req.file.path
    const mimeType = req.file.mimetype || "image/jpeg"
    const fileName = req.file.originalname || "document"
    const languageCode = typeof req.body?.languageCode === "string"
        ? resolveTtsLanguage(req.body.languageCode)
        : "hi-IN"

    try {
        console.log("Document OCR...", fileName, mimeType, "| lang:", languageCode)
        const extractedText = await extractTextFromDocument(filePath, mimeType, fileName, languageCode)
        console.log("Extracted text:", extractedText.slice(0, 220))

        const answer =
            DOC_READY_MESSAGES[languageCode] ??
            "I've read your document. What would you like to ask about it?"
        const tts = await generateAndStoreAudio(answer, languageCode)

        res.json({
            fileName,
            mimeType,
            extractedText,
            answer,
            audioUrl: tts.audioUrl,
            languageCode,
            ttsError: tts.ttsError,
        })
    } catch (err: any) {
        console.error("Document route error:", err?.response?.data || err.message)
        res.status(500).json({
            error: err?.response?.data?.error?.message || err?.response?.data?.message || err.message,
        })
    } finally {
        fs.unlink(filePath, () => { })
    }
})

app.post("/api/sms", async (req, res) => {
    const requestedLang = typeof req.body?.languageCode === "string" ? req.body.languageCode : null
    const targetLang = resolveTtsLanguage(requestedLang)
    const rawList = Array.isArray(req.body?.messages) ? req.body.messages : []
    const smsMessages: SmsInput[] = rawList
        .map((item: unknown) => {
            if (typeof item === "string") {
                return { address: "SMS", body: item, date: Date.now() }
            }
            if (item && typeof item === "object") {
                const obj = item as Partial<SmsInput>
                return {
                    address: typeof obj.address === "string" ? obj.address : "SMS",
                    body: typeof obj.body === "string" ? obj.body : "",
                    date: typeof obj.date === "number" ? obj.date : Date.now(),
                }
            }
            return null
        })
        .filter((item: SmsInput | null): item is SmsInput => Boolean(item && item.body.trim()))

    try {
        const { selected } = selectRelevantSms(
            smsMessages,
            ["bill", "due", "electricity", "broadband", "gas", "water", "amount", "payment"],
            25
        )
        const prompt =
            "Check these recent SMS messages and briefly summarize any pending bills, amounts, and due dates clearly. Do not invent any bill that is not in the messages."
        const answer = await askSarvam(prompt, targetLang, {
            smsMessages: selected,
            smsPermissionGranted: true,
        })
        const tts = await generateAndStoreAudio(answer, targetLang)
        res.json({ answer, audioUrl: tts.audioUrl, languageCode: targetLang })
    } catch (err: any) {
        console.error("SMS Bill Error:", err?.response?.data || err.message)
        res.status(500).json({
            error: "Failed to summarize bills",
            details: err?.response?.data || err.message,
        })
    }
})

app.listen(PORT, "0.0.0.0", () => {
    console.log(`Saathi server running on http://0.0.0.0:${PORT}`)
})
