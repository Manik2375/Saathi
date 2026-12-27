import express from "express"
import multer from "multer"
import dotenv from "dotenv"
import fs from "fs"
import crypto from "crypto"
import { transcribeAudio } from "./services/saras.js"
import {
    askSarvam,
    detectSmsIntent,
    selectRelevantSms,
    type SmsInput,
} from "./services/sarvam105b.js"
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

    try {
        console.log(
            "Transcribing audio...",
            req.file.originalname,
            req.file.mimetype,
            "| Selected lang:",
            selectedLang ?? "unknown"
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
            })
            return
        }

        const smsIntent = await detectSmsIntent(transcript)
        console.log("SMS intent:", smsIntent)

        if (smsIntent.needsSms) {
            res.json({
                needsSms: true,
                transcript,
                searchTerms: smsIntent.searchTerms,
                languageCode: targetLang,
            })
            return
        }

        console.log("Asking Sarvam LLM...", targetLang)
        const answer = await askSarvam(transcript, targetLang)
        console.log("Answer:", answer)

        const tts = await generateAndStoreAudio(answer, targetLang)

        res.json({
            needsSms: false,
            usedSms: false,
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
        fs.unlink(audioPath, () => {})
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

// Image/PDF → OCR → LLM → TTS
app.post("/api/document", upload.single("file"), async (req, res) => {
    if (!req.file) {
        res.status(400).json({ error: "No file sent" })
        return
    }

    const filePath = req.file.path
    const mimeType = req.file.mimetype || "image/jpeg"
    const languageCode = typeof req.body?.languageCode === "string"
        ? resolveTtsLanguage(req.body.languageCode)
        : "hi-IN"

    try {
        console.log("Document OCR...", req.file.originalname, mimeType)
        const extractedText = await extractTextFromDocument(filePath, mimeType)
        console.log("Extracted text:", extractedText.slice(0, 200))

        const prompt = `Here is the text from a document the user shared:\n\n${extractedText}\n\nExplain this document clearly and simply in 3 to 5 spoken sentences. Focus on what it means for the user, any amounts due, dates, or actions they need to take.`

        console.log("LLM explaining document...")
        const answer = await askSarvam(prompt, languageCode)
        console.log("Answer:", answer)

        let audioUrl: string | null = null
        if (answer) {
            const speech = await synthesizeSpeech(answer, languageCode)
            pruneAudioStore()
            const id = crypto.randomUUID()
            audioStore.set(id, { buffer: speech.audioBuffer, mimeType: speech.mimeType, createdAt: Date.now() })
            audioUrl = `/api/audio/${id}`
        }

        res.json({ extractedText, answer, audioUrl })
    } catch (err: any) {
        console.error("Document route error:", err?.response?.data || err.message)
        res.status(500).json({ error: err?.response?.data?.message || err.message })
    } finally {
        fs.unlink(filePath, () => {})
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
