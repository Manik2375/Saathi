import axios from "axios"
import FormData from "form-data"
import fs from "fs"
import dotenv from "dotenv"
dotenv.config()

const SARVAM_API_KEY = process.env.SARVAM_API_KEY

export interface TranscriptionResult {
    transcript: string
    languageCode: string | null
}

export const transcribeAudio = async (
    path: string,
    originalName = "audio.m4a",
    mimeType = "audio/mp4",
    preferredLanguageCode?: string | null
): Promise<TranscriptionResult> => {
    const form = new FormData()
    form.append("file", fs.createReadStream(path), {
        filename: originalName,
        contentType: mimeType,
    })
    form.append("model", "saaras:v3")
    form.append("language_code", preferredLanguageCode || "unknown")

    const response = await axios.post("https://api.sarvam.ai/speech-to-text", form, {
        headers: {
            ...form.getHeaders(),
            "api-subscription-key": SARVAM_API_KEY,
        },
        timeout: 30000,
    })

    return {
        transcript: typeof response.data?.transcript === "string" ? response.data.transcript.trim() : "",
        languageCode:
            typeof response.data?.language_code === "string"
                ? response.data.language_code
                : preferredLanguageCode ?? null,
    }
}
