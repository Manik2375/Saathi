import axios from "axios"
import FormData from "form-data"
import fs from "fs"
import dotenv from "dotenv"
dotenv.config()

const SARVAM_API_KEY = process.env.SARVAM_API_KEY

export const transcribeAudio = async (
    path: string,
    originalName = "audio.m4a",
    mimeType = "audio/mp4"
) => {
    const form = new FormData()
    form.append("file", fs.createReadStream(path), {
        filename: originalName,
        contentType: mimeType,
    })
    form.append("model", "saaras:v3")
    form.append("language_code", "unknown")

    const response = await axios.post("https://api.sarvam.ai/speech-to-text", form, {
        headers: {
            ...form.getHeaders(),
            "api-subscription-key": SARVAM_API_KEY
        }
    })
    return response.data.transcript as string
}
