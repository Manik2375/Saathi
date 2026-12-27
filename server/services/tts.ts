import axios from "axios"
import dotenv from "dotenv"

dotenv.config()

const SARVAM_API_KEY = process.env.SARVAM_API_KEY

export const TTS_MODEL = "bulbul:v4-flash"
export const TTS_MALE_SPEAKER = "shubh_enhi_companion"

const SUPPORTED_TTS_LANGUAGES = new Set([
    "hi-IN",
    "en-IN",
    "bn-IN",
    "ta-IN",
    "te-IN",
    "mr-IN",
    "kn-IN",
    "ml-IN",
    "gu-IN",
    "pa-IN",
    "od-IN",
])

const SHORT_TO_BCP47: Record<string, string> = {
    hi: "hi-IN",
    en: "en-IN",
    bn: "bn-IN",
    ta: "ta-IN",
    te: "te-IN",
    mr: "mr-IN",
    kn: "kn-IN",
    ml: "ml-IN",
    gu: "gu-IN",
    pa: "pa-IN",
    od: "od-IN",
}

export function resolveTtsLanguage(code?: string | null): string {
    if (!code) return "hi-IN"
    const trimmed = code.trim()
    if (SUPPORTED_TTS_LANGUAGES.has(trimmed)) return trimmed
    const mapped = SHORT_TO_BCP47[trimmed.toLowerCase()]
    return mapped ?? "hi-IN"
}

export interface SynthesizedSpeech {
    audioBuffer: Buffer
    mimeType: string
    languageCode: string
    model: string
    speaker: string
}

export async function synthesizeSpeech(
    text: string,
    languageCode?: string | null
): Promise<SynthesizedSpeech> {
    const cleanText = text.replace(/[*#_`~]/g, "").trim().slice(0, 2400)
    if (!cleanText) {
        throw new Error("Cannot synthesize empty text")
    }

    const targetLanguage = resolveTtsLanguage(languageCode)

    const response = await axios.post(
        "https://api.sarvam.ai/text-to-speech",
        {
            text: cleanText,
            target_language_code: targetLanguage,
            model: TTS_MODEL,
            speaker: TTS_MALE_SPEAKER,
            pace: 1.08,
            pitch: 0.2,
            speech_sample_rate: 22050,
            enable_preprocessing: true,
            output_audio_codec: "mp3",
        },
        {
            headers: {
                "api-subscription-key": SARVAM_API_KEY,
                "Content-Type": "application/json",
            },
            timeout: 30000,
        }
    )

    const base64Audio = response.data?.audios?.[0]
    if (typeof base64Audio !== "string" || !base64Audio) {
        throw new Error("Sarvam TTS returned no audio")
    }

    return {
        audioBuffer: Buffer.from(base64Audio, "base64"),
        mimeType: "audio/mpeg",
        languageCode: targetLanguage,
        model: TTS_MODEL,
        speaker: TTS_MALE_SPEAKER,
    }
}
