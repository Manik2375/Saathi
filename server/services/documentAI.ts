import axios from "axios"
import FormData from "form-data"
import fs from "fs"
import dotenv from "dotenv"
dotenv.config()

const API_KEY = process.env.SARVAM_API_KEY
const BASE_URL = "https://api.sarvam.ai/doc-ai/v1/job"

interface DocBlock {
    text?: string
    reading_order?: number
}

interface DocPage {
    page_num?: number
    blocks?: DocBlock[]
}

interface DocItem {
    pages?: DocPage[]
}

function guessExtension(mimeType: string, originalName?: string): string {
    if (originalName && originalName.includes(".")) {
        return ""
    }
    if (mimeType.includes("pdf")) return ".pdf"
    if (mimeType.includes("png")) return ".png"
    if (mimeType.includes("webp")) return ".webp"
    return ".jpg"
}

function stripHtmlTags(input: string): string {
    return input
        .replace(/<br\s*\/?>/gi, "\n")
        .replace(/<\/(tr|p|div|li|h[1-6])>/gi, "\n")
        .replace(/<\/t[dh]>/gi, " | ")
        .replace(/<[^>]+>/g, " ")
        .replace(/[ \t]+/g, " ")
        .replace(/\n{3,}/g, "\n\n")
        .trim()
}

function extractTextFromResultsPayload(data: unknown): string {
    const payload = data as {
        text?: string
        markdown?: string
        pages?: Array<{ text?: string; markdown?: string; blocks?: DocBlock[] }>
        documents?: DocItem[]
    } | null

    if (!payload) return ""

    if (typeof payload.text === "string" && payload.text.trim()) {
        return stripHtmlTags(payload.text)
    }
    if (typeof payload.markdown === "string" && payload.markdown.trim()) {
        return stripHtmlTags(payload.markdown)
    }

    const parts: string[] = []

    if (Array.isArray(payload.documents)) {
        for (const doc of payload.documents) {
            for (const page of doc.pages ?? []) {
                if (Array.isArray(page.blocks) && page.blocks.length > 0) {
                    const ordered = [...page.blocks].sort(
                        (a, b) => (a.reading_order ?? 0) - (b.reading_order ?? 0)
                    )
                    for (const block of ordered) {
                        if (typeof block.text === "string" && block.text.trim()) {
                            parts.push(stripHtmlTags(block.text))
                        }
                    }
                }
            }
        }
    }

    if (parts.length === 0 && Array.isArray(payload.pages)) {
        for (const page of payload.pages) {
            if (typeof page.text === "string" && page.text.trim()) {
                parts.push(stripHtmlTags(page.text))
            } else if (typeof page.markdown === "string" && page.markdown.trim()) {
                parts.push(stripHtmlTags(page.markdown))
            } else if (Array.isArray(page.blocks)) {
                for (const block of page.blocks) {
                    if (typeof block.text === "string" && block.text.trim()) {
                        parts.push(stripHtmlTags(block.text))
                    }
                }
            }
        }
    }

    return parts.join("\n").replace(/\n{3,}/g, "\n\n").trim()
}

function sleep(ms: number) {
    return new Promise((resolve) => setTimeout(resolve, ms))
}

export async function extractTextFromDocument(
    filePath: string,
    mimeType: string,
    originalName?: string,
    languageCode?: string
): Promise<string> {
    const ext = guessExtension(mimeType, originalName)
    const safeName = `${originalName || "document"}${ext}`.replace(/[^a-zA-Z0-9._-]/g, "_")

    const form = new FormData()
    form.append("file", fs.createReadStream(filePath), {
        filename: safeName,
        contentType: mimeType || "image/jpeg",
    })
    form.append("language", languageCode && languageCode !== "unknown" ? languageCode : "indic")
    form.append("output_format", "md")
    form.append("content_type", "mixed")

    const submitRes = await axios.post(`${BASE_URL}/parse`, form, {
        headers: {
            ...form.getHeaders(),
            "api-subscription-key": API_KEY,
        },
        timeout: 30000,
    })

    const jobId = submitRes.data?.job_id as string | undefined
    if (!jobId) {
        const inlineText = extractTextFromResultsPayload(submitRes.data)
        if (inlineText) return inlineText
        throw new Error("Sarvam Document AI did not return a job ID.")
    }

    console.log(`Doc AI job submitted: ${jobId}`)

    const deadline = Date.now() + 65000
    let status = String(submitRes.data?.status || "pending").toLowerCase()

    while (
        status !== "completed" &&
        status !== "partially_completed" &&
        status !== "failed" &&
        status !== "cancelled" &&
        Date.now() < deadline
    ) {
        await sleep(1200)
        const statusRes = await axios.get(`${BASE_URL}/${jobId}/status`, {
            headers: { "api-subscription-key": API_KEY },
            timeout: 15000,
        })
        status = String(statusRes.data?.status || status).toLowerCase()
        console.log(`Doc AI job ${jobId} status: ${status}`)
    }

    if (status === "failed" || status === "cancelled") {
        throw new Error(`Document processing ${status}. Please try a clearer image or PDF.`)
    }

    if (status !== "completed" && status !== "partially_completed") {
        throw new Error("Document processing timed out. Please try again.")
    }

    const resultsRes = await axios.get(`${BASE_URL}/${jobId}/results`, {
        headers: { "api-subscription-key": API_KEY },
        timeout: 20000,
    })

    const extracted = extractTextFromResultsPayload(resultsRes.data)
    if (!extracted) {
        throw new Error("No readable text was found in this document.")
    }

    return extracted
}
