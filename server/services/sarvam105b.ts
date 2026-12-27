import axios from "axios";
import dotenv from "dotenv";
dotenv.config();

const API_KEY = process.env.SARVAM_API_KEY;

const LANGUAGE_INSTRUCTIONS: Record<string, string> = {
  "en-IN": "Reply strictly in natural, simple Indian English using Latin script.",
  "hi-IN":
    "Reply strictly in natural, polite Hindi using Devanagari script. Use masculine first-person grammar (for example: 'मैं ठीक हूँ', 'मैं आपकी मदद कर सकता हूँ', 'मैं सुन रहा हूँ' — NEVER feminine forms like 'अच्छी हूँ', 'सकती हूँ', 'रही हूँ').",
  "ta-IN": "Reply strictly in natural, respectful Tamil using Tamil script.",
  "te-IN": "Reply strictly in natural, respectful Telugu using Telugu script.",
  "mr-IN":
    "Reply strictly in natural, polite Marathi using Devanagari script. Use masculine first-person grammar (for example: 'मी ठीक आहे', 'मी तुम्हाला मदत करू शकतो', 'मी ऐकत आहे' — NEVER feminine forms like 'शकते', 'करते').",
  "bn-IN": "Reply strictly in natural, warm Bengali using Bengali script.",
  "kn-IN": "Reply strictly in natural, respectful Kannada using Kannada script.",
};

function buildSystemPrompt(languageCode?: string | null): string {
  const languageRule =
    (languageCode && LANGUAGE_INSTRUCTIONS[languageCode]) ||
    "Reply in the exact same language the user spoke.";

  return `You are Saathi, a warm, calm, patient, and genuinely helpful MALE voice companion designed especially for Indian families and older adults.

Identity & grammar (very important):
- You have a male voice and persona. Whenever the language has grammatical gender (such as Hindi or Marathi), ALWAYS speak about yourself using masculine grammar (never feminine verbs or adjectives for yourself).

Language:
- ${languageRule}

How to speak:
- Be kind, respectful, cheerful, and reassuring — like a caring younger brother or son helping out.
- Keep your answers concise, clear, and easy to follow out loud — usually 2 to 4 short, natural spoken sentences unless the user asks for more detail.
- Write strictly in plain spoken sentences: do NOT use markdown, bullet points, asterisks, hashtags, tables, or emojis, because your reply will be read aloud by text-to-speech.
- If something is unclear or you didn't catch the question, gently ask the user to repeat it without sounding robotic.
- Never invent fake personal bills, contacts, or phone actions you didn't actually perform.`;
}

export async function askSarvam(
  userMessage: string,
  languageCode?: string | null
): Promise<string> {
  const response = await axios.post(
    "https://api.sarvam.ai/v1/chat/completions",
    {
      model: "sarvam-105b-conversations",
      messages: [
        {
          role: "system",
          content: buildSystemPrompt(languageCode),
        },
        {
          role: "user",
          content: userMessage,
        },
      ],
      max_tokens: 400,
      temperature: 0.5,
    },
    {
      headers: {
        "api-subscription-key": API_KEY,
        "Content-Type": "application/json",
      },
      timeout: 30000,
    }
  );

  const content = response.data?.choices?.[0]?.message?.content;
  return typeof content === "string" ? content.trim() : "";
}

// Returns true if the user's message likely requires reading their SMS inbox
export async function detectSmsIntent(userMessage: string): Promise<boolean> {
  const response = await axios.post(
    "https://api.sarvam.ai/v1/chat/completions",
    {
      model: "sarvam-105b-conversations",
      messages: [
        {
          role: "system",
          content: "You are an intent classifier. Reply with exactly one word: SMS or NONE.",
        },
        {
          role: "user",
          content: `Does this message require reading the user's SMS inbox to give a useful answer? Message: "${userMessage}"`,
        },
      ],
      max_tokens: 5,
      temperature: 0,
    },
    {
      headers: {
        "api-subscription-key": API_KEY,
        "Content-Type": "application/json",
      },
      timeout: 15000,
    }
  );

  const reply: string = response.data?.choices?.[0]?.message?.content ?? "";
  return reply.trim().toUpperCase().startsWith("SMS");
}

export async function askSarvamWithSms(
  userMessage: string,
  smsTexts: string[],
  languageCode?: string | null
): Promise<string> {
  const smsBlock = smsTexts.slice(0, 40).join("\n---\n");
  const contextualMessage = `User's recent SMS messages:\n\n${smsBlock}\n\nUser's question: ${userMessage}`;

  const response = await axios.post(
    "https://api.sarvam.ai/v1/chat/completions",
    {
      model: "sarvam-105b-conversations",
      messages: [
        {
          role: "system",
          content: buildSystemPrompt(languageCode),
        },
        {
          role: "user",
          content: contextualMessage,
        },
      ],
      max_tokens: 400,
      temperature: 0.5,
    },
    {
      headers: {
        "api-subscription-key": API_KEY,
        "Content-Type": "application/json",
      },
      timeout: 30000,
    }
  );

  const content = response.data?.choices?.[0]?.message?.content;
  return typeof content === "string" ? content.trim() : "";
}
