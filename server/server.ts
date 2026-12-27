import express from "express"
import multer from "multer"
import dotenv from "dotenv"
import fs from "fs"
import crypto from "crypto"
import { transcribeAudio } from "./services/saras.js"
import { askSarvam, askSarvamWithSms, detectSmsIntent } from "./services/sarvam105b.js"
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

app.use(express.json())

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
            })
            return
        }

        // Intent check: does this need SMS inbox to answer?
        const needsSms = await detectSmsIntent(transcript)
        console.log("Needs SMS:", needsSms)

        if (needsSms) {
            res.json({
                transcript,
                answer: "",
                audioUrl: null,
                languageCode: targetLang,
                action: "readSms",
            })
            return
        }

        console.log("Asking Sarvam LLM...", targetLang)
        const answer = await askSarvam(transcript, targetLang)
        console.log("Answer:", answer)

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
                console.log(`TTS ready: ${audioUrl} (${speech.audioBuffer.length} bytes, ${speech.model}, ${speech.speaker})`)
            } catch (err: any) {
                console.error("TTS Error:", err?.response?.data || err.message)
                ttsError = err?.response?.data?.error?.message || err.message || "TTS failed"
            }
        }

        res.json({
            transcript,
            answer,
            audioUrl,
            languageCode: targetLang,
            ttsModel,
            speaker,
            ttsError,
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

// Called by frontend after it reads SMS on the device and sends it back
app.post("/api/voice-with-context", async (req, res) => {
    const transcript: string = req.body?.transcript ?? ""
    const smsTexts: string[] = Array.isArray(req.body?.smsTexts) ? req.body.smsTexts : []
    const languageCode: string = typeof req.body?.languageCode === "string"
        ? resolveTtsLanguage(req.body.languageCode)
        : "hi-IN"

    if (!transcript) {
        res.status(400).json({ error: "No transcript provided" })
        return
    }

    try {
        console.log(`voice-with-context: "${transcript}" + ${smsTexts.length} SMS, lang: ${languageCode}`)
        const answer = await askSarvamWithSms(transcript, smsTexts, languageCode)
        console.log("Answer:", answer)

        let audioUrl: string | null = null
        if (answer) {
            const speech = await synthesizeSpeech(answer, languageCode)
            pruneAudioStore()
            const id = crypto.randomUUID()
            audioStore.set(id, { buffer: speech.audioBuffer, mimeType: speech.mimeType, createdAt: Date.now() })
            audioUrl = `/api/audio/${id}`
        }

        res.json({ answer, audioUrl, languageCode })
    } catch (err: any) {
        console.error("voice-with-context error:", err?.response?.data || err.message)
        res.status(500).json({ error: err.message })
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
    const messages: string[] = Array.isArray(req.body?.messages) ? req.body.messages : []
    const languageCode: string = typeof req.body?.languageCode === "string"
        ? resolveTtsLanguage(req.body.languageCode)
        : "hi-IN"

    if (messages.length === 0) {
        res.status(400).json({ error: "No SMS messages provided" })
        return
    }

    try {
        const smsBlock = messages.slice(0, 40).join("\n---\n")
        const prompt = `Here are the user's recent SMS messages:\n\n${smsBlock}\n\nSummarize only the important bills, dues, recharge reminders, or bank transactions in 3 to 4 simple spoken sentences. Skip OTPs and promotional messages.`

        console.log(`SMS → LLM (${messages.length} messages, lang: ${languageCode})`)
        const answer = await askSarvam(prompt, languageCode)
        console.log("SMS answer:", answer)

        let audioUrl: string | null = null
        if (answer) {
            const speech = await synthesizeSpeech(answer, languageCode)
            pruneAudioStore()
            const id = crypto.randomUUID()
            audioStore.set(id, {
                buffer: speech.audioBuffer,
                mimeType: speech.mimeType,
                createdAt: Date.now(),
            })
            audioUrl = `/api/audio/${id}`
            console.log(`SMS TTS ready: ${audioUrl}`)
        }

        res.json({ answer, audioUrl })
    } catch (err: any) {
        console.error("SMS route error:", err?.response?.data || err.message)
        res.status(500).json({ error: err.message })
    }
})

app.listen(PORT, "0.0.0.0", () => {
    console.log(`Saathi server running on http://0.0.0.0:${PORT}`)
})
