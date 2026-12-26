import axios from "axios"
import FormData from "form-data"
import fs from "fs"

const SARVAM_API_KEY=process.env.SARVAM_API_KEY

export const transcribeAudio = async (path : string) => {
    const form = new FormData()
    form.append("file", fs.createReadStream(path))
    form.append("model", "saaras:v1")
    form.append("language_dode", "unknown")

    const response = await axios.post("https://api.sarvam.ai/speech-tot-text", form. {
        headers : {
            ...form.getHeaders(),
            "api-subscription-key" : SARVAM_API_KEY
        }
    })
    return response.data.transcript as string
}