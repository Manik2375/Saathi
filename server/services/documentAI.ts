import axios from "axios"
import FormData from "form-data"
import fs from "fs"
import dotenv from "dotenv"
dotenv.config()

const API_KEY = process.env.SARVAM_API_KEY

export async function extractTextFromDocument(filePath: string, mimeType: string): Promise<string> {
    const form = new FormData()
    form.append("file", fs.createReadStream(filePath), {
        filename: "document",
        contentType: mimeType,
    })

    const response = await axios.post(
        "https://api.sarvam.ai/parse/document",
        form,
        {
            headers: {
                ...form.getHeaders(),
                "api-subscription-key": API_KEY,
            },
            timeout: 30000,
        }
    )

    // Sarvam Parse returns { text: "..." } or { pages: [{text:"..."}] }
    const data = response.data
    if (typeof data?.text === "string" && data.text.trim()) {
        return data.text.trim()
    }
    if (Array.isArray(data?.pages)) {
        return (data.pages as { text?: string }[])
            .map(p => p.text ?? "")
            .join("\n")
            .trim()
    }
    throw new Error("No text extracted from document")
}
