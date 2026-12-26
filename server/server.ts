import express from "express"
import multer from "multer"
import dotenv from "dotenv"
import fs from "fs"
import { transcribeAudio } from "./services/saras.js"
import { askSarvam } from "./services/sarvam105b.js"

dotenv.config()

const app = express()
const PORT = process.env.PORT || 3000

const upload = multer({ dest: "uploads/" })

if (!fs.existsSync("uploads")) {
    fs.mkdirSync("uploads")
}

app.use(express.json())

app.get("/health", (_req, res) => {
    res.json({ status: "Saathi backend is running" })
})


app.post("/api/voice", upload.single("audio"), async (req, res) => {
    if (!req.file) {
        res.status(400).json({ error: "No audio file sent" })
        return
    }

    const audioPath = req.file.path

    try {
        console.log("Transcribing audio...", req.file.originalname, req.file.mimetype)
        const transcript = await transcribeAudio(
            audioPath,
            req.file.originalname || "audio.m4a",
            req.file.mimetype || "audio/mp4"
        )
        console.log("Transcript:", transcript)


        console.log("Asking Sarvam LLM...")
        const answer = await askSarvam(transcript)
        console.log("Answer:", answer)

        res.json({ transcript, answer })

    } catch (err: any) {
        console.error("Error:", err?.response?.data || err.message)
        res.status(500).json({ error: "Something went wrong", details: err?.response?.data || err.message })
    } finally {

        fs.unlink(audioPath, () => { })
    }
})

const NUMERIC_PORT = Number(PORT)

app.listen(NUMERIC_PORT, "0.0.0.0", () => {
    console.log(`Saathi server running on http://0.0.0.0:${NUMERIC_PORT}`)
})
