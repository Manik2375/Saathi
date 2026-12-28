import axios from "axios";
import dotenv from "dotenv";
import { classifyIntentWithPrism } from "./prism.js";
dotenv.config();

const API_KEY = process.env.SARVAM_API_KEY;

export interface SmsInput {
  address: string;
  body: string;
  date: number;
}

export interface SmsIntentResult {
  needsSms: boolean;
  searchTerms: string[];
}

export type AssistantIntentKind =
  | "chat"
  | "sms_lookup"
  | "call"
  | "message"
  | "call_log"
  | "location_share"
  | "calendar_read"
  | "calendar_add"
  | "set_reminder"
  | "save_contact";

export interface LastContactContext {
  name: string;
  number?: string;
}

export interface AssistantIntentResult {
  intent: AssistantIntentKind;
  searchTerms: string[];
  contactQuery?: string;
  useLastContact?: boolean;
  channel?: "whatsapp" | "sms";
  messageDraft?: string;
  reminderLabel?: string;
  reminderHour?: number;
  reminderMinute?: number;
  calendarTitle?: string;
  calendarDaysFromNow?: number;
  calendarHour?: number;
  calendarMinute?: number;
  calendarDurationMinutes?: number;
  saveContactName?: string;
  saveContactPhone?: string;
}

async function extractSmsSearchTerms(userMessage: string): Promise<string[]> {
  const prompt = `Extract 2 to 6 short English lowercase keywords to search an Indian phone's SMS inbox for this request.
Return ONLY valid JSON:
{"searchTerms": ["keyword1", "keyword2"]}

User said: "${userMessage}"`;

  try {
    const raw = await callChat(
      [
        {
          role: "system",
          content: "You extract SMS search keywords as strict JSON only.",
        },
        { role: "user", content: prompt },
      ],
      60,
      0
    );
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return [];
    const parsed = JSON.parse(jsonMatch[0]) as { searchTerms?: unknown };
    return Array.isArray(parsed.searchTerms)
      ? parsed.searchTerms
          .filter((item): item is string => typeof item === "string" && item.trim().length >= 2)
          .map((item) => item.trim().toLowerCase())
          .slice(0, 8)
      : [];
  } catch {
    return [];
  }
}

async function extractActionDetails(
  userMessage: string,
  intent: "call" | "message",
  lastContact?: LastContactContext | null
): Promise<{
  contactQuery: string;
  searchTerms: string[];
  messageDraft: string;
  useLastContact: boolean;
}> {
  const lastContactHint = lastContact?.name
    ? `\nMost recently discussed contact (from previous turn / call log): "${lastContact.name}"${lastContact.number ? ` (${lastContact.number})` : ""}.`
    : "";

  const prompt = `Extract the details for a "${intent}" request:${lastContactHint}
- "contactQuery": the person's name/relation as spoken. IMPORTANT: if the user uses a pronoun or back-reference instead of a name (e.g. "him", "her", "them", "that person", "call back", "उसे", "उसको", "उनको", "उन्हें", "इसे", "वापस कॉल करो", "त्याला", "तिला", "அவருக்கு", "అతనికి", "ওকে") and a recently discussed contact is given above, set "contactQuery" to that exact contact name and set "useLastContact": true.
- "useLastContact": true ONLY if resolving a pronoun/back-reference to the recently discussed contact above; otherwise false.
- "searchTerms": English/Latin transliterated variations of that name (for example "प्रिया" -> ["priya"], "रोहन" -> ["rohan"]) so Android contacts can match Latin names.
- "messageDraft": ${
    intent === "message"
      ? `the short message the user asked to send (leave "" if they asked to send details from the active document so it can be generated from the document).`
      : `always "" for call.`
  }

Return ONLY valid JSON:
{"contactQuery":"","searchTerms":[],"messageDraft":"","useLastContact":false}

User said: "${userMessage}"`;

  try {
    const raw = await callChat(
      [
        {
          role: "system",
          content: "You extract contact and message fields as strict JSON only.",
        },
        { role: "user", content: prompt },
      ],
      140,
      0
    );
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return { contactQuery: "", searchTerms: [], messageDraft: "", useLastContact: false };
    }
    const parsed = JSON.parse(jsonMatch[0]) as {
      contactQuery?: unknown;
      searchTerms?: unknown;
      messageDraft?: unknown;
      useLastContact?: unknown;
    };
    const useLastContact = Boolean(parsed.useLastContact && lastContact?.name);
    const contactQuery =
      useLastContact && lastContact?.name
        ? lastContact.name
        : typeof parsed.contactQuery === "string"
          ? parsed.contactQuery.trim()
          : "";
    const terms = Array.isArray(parsed.searchTerms)
      ? parsed.searchTerms
          .filter((item): item is string => typeof item === "string" && item.trim().length >= 1)
          .map((item) => item.trim().toLowerCase())
          .slice(0, 8)
      : [];
    const messageDraft =
      typeof parsed.messageDraft === "string" ? parsed.messageDraft.trim() : "";

    return {
      contactQuery,
      searchTerms: terms.length > 0 ? terms : contactQuery ? [contactQuery.toLowerCase()] : [],
      messageDraft,
      useLastContact,
    };
  } catch {
    return { contactQuery: "", searchTerms: [], messageDraft: "", useLastContact: false };
  }
}

export async function extractReminderDetails(
  text: string
): Promise<{ label: string; hour: number; minute: number }> {
  const now = new Date();
  const timeStr = now.toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: true });
  const prompt = `Current IST time: ${timeStr}. Extract alarm/reminder details from this voice request.
Defaults: "morning"=8:00, "evening"=18:00, "night"=21:00, "afternoon"=14:00, "subah"=8:00, "shaam"=18:00, "raat"=21:00.
Return ONLY valid JSON: {"label":"<short reminder purpose in the same language the user spoke>","hour":<0-23>,"minute":<0-59>}
User said: "${text}"`;
  try {
    const raw = await callChat([
      { role: "system", content: "You extract alarm details as strict JSON only." },
      { role: "user", content: prompt },
    ], 60, 0);
    const m = raw.match(/\{[\s\S]*\}/);
    if (!m) return { label: "Reminder", hour: 8, minute: 0 };
    const p = JSON.parse(m[0]) as { label?: unknown; hour?: unknown; minute?: unknown };
    return {
      label: typeof p.label === "string" && p.label.trim() ? p.label.trim() : "Reminder",
      hour: typeof p.hour === "number" ? Math.max(0, Math.min(23, p.hour)) : 8,
      minute: typeof p.minute === "number" ? Math.max(0, Math.min(59, p.minute)) : 0,
    };
  } catch {
    return { label: "Reminder", hour: 8, minute: 0 };
  }
}

export async function extractCalendarEventDetails(
  text: string
): Promise<{ title: string; daysFromNow: number; hour: number; minute: number; durationMinutes: number }> {
  const today = new Date().toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", weekday: "long", year: "numeric", month: "long", day: "numeric" });
  const prompt = `Today is ${today} (IST). Extract calendar event details from this voice request.
"kal"/"tomorrow"=1, "parso"/"day after"=2. Named weekdays: nearest future occurrence.
Return ONLY valid JSON: {"title":"<event title in the exact same language the user spoke>","daysFromNow":<0=today,1=tomorrow,...>,"hour":<0-23>,"minute":<0-59>,"durationMinutes":<default 60>}
User said: "${text}"`;
  try {
    const raw = await callChat([
      { role: "system", content: "You extract calendar event details as strict JSON only." },
      { role: "user", content: prompt },
    ], 80, 0);
    const m = raw.match(/\{[\s\S]*\}/);
    if (!m) return { title: text.slice(0, 50), daysFromNow: 0, hour: 10, minute: 0, durationMinutes: 60 };
    const p = JSON.parse(m[0]) as { title?: unknown; daysFromNow?: unknown; hour?: unknown; minute?: unknown; durationMinutes?: unknown };
    return {
      title: typeof p.title === "string" && p.title.trim() ? p.title.trim() : text.slice(0, 50),
      daysFromNow: typeof p.daysFromNow === "number" ? Math.max(0, p.daysFromNow) : 0,
      hour: typeof p.hour === "number" ? Math.max(0, Math.min(23, p.hour)) : 10,
      minute: typeof p.minute === "number" ? Math.max(0, Math.min(59, p.minute)) : 0,
      durationMinutes: typeof p.durationMinutes === "number" ? Math.max(15, p.durationMinutes) : 60,
    };
  } catch {
    return { title: text.slice(0, 50), daysFromNow: 0, hour: 10, minute: 0, durationMinutes: 60 };
  }
}

function normalizeToAsciiDigits(input: string): string {
  // Convert Indic numeral blocks (Devanagari, Bengali, Gurmukhi, Gujarati, Odia, Tamil, Telugu, Kannada, Malayalam) to 0-9
  return input.replace(/[\u0966-\u096F\u09E6-\u09EF\u0A66-\u0A6F\u0AE6-\u0AEF\u0B66-\u0B6F\u0BE6-\u0BEF\u0C66-\u0C6F\u0CE6-\u0CEF\u0D66-\u0D6F]/g, (ch) => {
    const code = ch.charCodeAt(0);
    if (code >= 0x0966 && code <= 0x096F) return String(code - 0x0966);
    if (code >= 0x09E6 && code <= 0x09EF) return String(code - 0x09E6);
    if (code >= 0x0A66 && code <= 0x0A6F) return String(code - 0x0A66);
    if (code >= 0x0AE6 && code <= 0x0AEF) return String(code - 0x0AE6);
    if (code >= 0x0B66 && code <= 0x0B6F) return String(code - 0x0B66);
    if (code >= 0x0BE6 && code <= 0x0BEF) return String(code - 0x0BE6);
    if (code >= 0x0C66 && code <= 0x0C6F) return String(code - 0x0C66);
    if (code >= 0x0CE6 && code <= 0x0CEF) return String(code - 0x0CE6);
    return String(code - 0x0D66);
  });
}

export async function extractSaveContactDetails(
  text: string
): Promise<{ name: string; phone: string }> {
  const normalizedText = normalizeToAsciiDigits(text);
  const prompt = `Extract the person's name and phone number from this voice request. Phone number may be spoken digit by digit in English or an Indian language.
Return ONLY valid JSON: {"name":"<name in the language spoken>","phone":"<ASCII digits 0-9 only, optional leading +>"}
If you cannot find a clear name or phone number, return {"name":"","phone":""}
User said: "${normalizedText}"`;
  try {
    const raw = await callChat([
      { role: "system", content: "You extract contact name and phone number as strict JSON only." },
      { role: "user", content: prompt },
    ], 80, 0);
    const m = raw.match(/\{[\s\S]*\}/);
    if (!m) return { name: "", phone: "" };
    const p = JSON.parse(m[0]) as { name?: unknown; phone?: unknown };
    const rawPhone = typeof p.phone === "string" ? normalizeToAsciiDigits(p.phone) : "";
    const hasPlus = rawPhone.trim().startsWith("+");
    const digits = rawPhone.replace(/\D/g, "");
    const phone = hasPlus ? `+${digits}` : digits;
    return {
      name: typeof p.name === "string" ? p.name.trim() : "",
      phone,
    };
  } catch {
    return { name: "", phone: "" };
  }
}

export async function detectAssistantIntent(
  userMessage: string,
  hasActiveDocument: boolean,
  lastContact?: LastContactContext | null
): Promise<AssistantIntentResult> {
  const text = userMessage.trim();
  if (!text) {
    return { intent: "chat", searchTerms: [] };
  }

  try {
    const prism = await classifyIntentWithPrism(text, hasActiveDocument);
    console.log(
      `Prism intent: ${prism.intent} (${prism.confidence.toFixed(2)}) | channel=${prism.channel} (wa=${prism.whatsappProbability.toFixed(2)}) | ${prism.latencyMs}ms`
    );

    if (prism.intent === "chat") {
      return { intent: "chat", searchTerms: [] };
    }

    if (prism.intent === "sms_lookup") {
      const searchTerms = await extractSmsSearchTerms(text);
      return { intent: "sms_lookup", searchTerms };
    }

    if (prism.intent === "call_log") {
      return { intent: "call_log", searchTerms: [] };
    }

    if (
      prism.intent === "location_share" ||
      prism.intent === "calendar_read"
    ) {
      return { intent: prism.intent, searchTerms: [] };
    }

    if (prism.intent === "calendar_add") {
      const cal = await extractCalendarEventDetails(text);
      return { intent: "calendar_add", searchTerms: [], calendarTitle: cal.title, calendarDaysFromNow: cal.daysFromNow, calendarHour: cal.hour, calendarMinute: cal.minute, calendarDurationMinutes: cal.durationMinutes };
    }

    if (prism.intent === "set_reminder") {
      const rem = await extractReminderDetails(text);
      return { intent: "set_reminder", searchTerms: [], reminderLabel: rem.label, reminderHour: rem.hour, reminderMinute: rem.minute };
    }

    if (prism.intent === "save_contact") {
      const contact = await extractSaveContactDetails(text);
      const digitCount = contact.phone.replace(/\D/g, "").length;
      if (!contact.name && lastContact?.name && digitCount >= 7) {
        return {
          intent: "save_contact",
          searchTerms: [],
          saveContactName: lastContact.name,
          saveContactPhone: contact.phone,
        };
      }
      if (!contact.name || digitCount < 7) {
        console.warn("save_contact skipped — incomplete details:", contact);
        return { intent: "chat", searchTerms: [] };
      }
      return { intent: "save_contact", searchTerms: [], saveContactName: contact.name, saveContactPhone: contact.phone };
    }

    const details = await extractActionDetails(
      text,
      prism.intent as "call" | "message",
      lastContact
    );
    if (!details.contactQuery) {
      return { intent: "chat", searchTerms: [] };
    }

    return {
      intent: prism.intent,
      contactQuery: details.contactQuery,
      searchTerms: details.searchTerms,
      useLastContact: details.useLastContact,
      channel: prism.channel,
      messageDraft: details.messageDraft,
    };
  } catch (err: any) {
    console.warn(
      "Prism unavailable, falling back to sarvam-105b intent:",
      err?.response?.data || err?.message
    );
    return detectAssistantIntentWithLlm(text, hasActiveDocument, lastContact);
  }
}

async function detectAssistantIntentWithLlm(
  text: string,
  hasActiveDocument: boolean,
  lastContact?: LastContactContext | null
): Promise<AssistantIntentResult> {

  const prompt = `Classify the user's voice request into ONE intent:
- "call": User wants to place a phone call to a person (e.g. "Call Priya", "प्रिया को कॉल करो", "Ring Mom").
- "message": User wants to send a text / WhatsApp / SMS message to a person — including sending details of an active document (e.g. "Send this document detail to Rohan", "WhatsApp Mom that I reached home", "Message Priya the bill amount", "राहुल को इस बिल की जानकारी भेज दो").
- "sms_lookup": User wants information that likely lives in their phone's SMS inbox (application number, bill, due date, OTP, PNR, tracking/order ID, bank alert). Do NOT choose "sms_lookup" if activeDocument is true and the user is asking about the document.
- "call_log": User wants to know about recent phone call history (who called last, missed calls, last call, recent calls list, किसने call किया, आखिरी call).
- "location_share": User wants to know their current location or share it with someone (मैं कहाँ हूँ, where am I, location bhejo).
- "calendar_read": User asks about upcoming appointments, schedule, events, doctor visits (aaj kya hai, kal appointment, schedule kya hai).
- "calendar_add": User wants to add a new calendar event or appointment (doctor appointment add karo, event schedule karo).
- "set_reminder": User wants to set an alarm or reminder (dawai yaad dilao, alarm lagao, reminder set karo, subah uthao).
- "save_contact": User wants to save a new contact with name and phone number (contact save karo, number save karo).
- "chat": Normal question, greeting, or question about the active document.

activeDocument=${hasActiveDocument}

Rules:
- For "call" or "message", ALWAYS provide "contactQuery" (the person's name/relation as spoken) AND put English/Latin transliterated variations of that name in "searchTerms" (for example if user said "प्रिया" or "रोहन", put ["priya"] or ["rohan"] so Android contacts can match Latin names).${lastContact?.name ? ` If the user says a pronoun like "him"/"her"/"them"/"उसे"/"उनको"/"उसको", use "${lastContact.name}".` : ""}
- For "message", set "channel" to "sms" by default (so messages send directly via SMS without extra taps). ONLY set "channel" to "whatsapp" if the user explicitly asks for WhatsApp.
- For "message", set "messageDraft" to the short message the user asked to send (leave "" if they asked to send details from the active document so it can be generated from the document).

Return ONLY valid JSON:
{"intent":"chat|sms_lookup|call|message|call_log|location_share|calendar_read|calendar_add|set_reminder|save_contact","contactQuery":"","searchTerms":[],"channel":"sms","messageDraft":""}

User said: "${text}"`;

  try {
    const raw = await callChat(
      [
        {
          role: "system",
          content: "You are a strict JSON intent classifier. Output only a valid JSON object.",
        },
        { role: "user", content: prompt },
      ],
      180,
      0
    );

    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return { intent: "chat", searchTerms: [] };
    }
    const parsed = JSON.parse(jsonMatch[0]) as {
      intent?: unknown;
      contactQuery?: unknown;
      searchTerms?: unknown;
      channel?: unknown;
      messageDraft?: unknown;
    };

    const VALID = new Set(["call","message","sms_lookup","call_log","location_share","calendar_read","calendar_add","set_reminder","save_contact"]);
    const intent: AssistantIntentKind = VALID.has(parsed.intent as string) ? (parsed.intent as AssistantIntentKind) : "chat";

    const terms = Array.isArray(parsed.searchTerms)
      ? parsed.searchTerms
          .filter((item): item is string => typeof item === "string" && item.trim().length >= 1)
          .map((item) => item.trim().toLowerCase())
          .slice(0, 8)
      : [];

    const contactQuery =
      typeof parsed.contactQuery === "string" ? parsed.contactQuery.trim() : "";

    const channel: "whatsapp" | "sms" =
      parsed.channel === "whatsapp" ? "whatsapp" : "sms";

    const messageDraft =
      typeof parsed.messageDraft === "string" ? parsed.messageDraft.trim() : "";

    const resolvedIntent =
      intent === "sms_lookup" && hasActiveDocument ? "chat" : intent;

    if (resolvedIntent === "call_log" || resolvedIntent === "location_share" || resolvedIntent === "calendar_read") {
      return { intent: resolvedIntent, searchTerms: [] };
    }

    if (resolvedIntent === "calendar_add") {
      const cal = await extractCalendarEventDetails(text);
      return { intent: "calendar_add", searchTerms: [], calendarTitle: cal.title, calendarDaysFromNow: cal.daysFromNow, calendarHour: cal.hour, calendarMinute: cal.minute, calendarDurationMinutes: cal.durationMinutes };
    }

    if (resolvedIntent === "set_reminder") {
      const rem = await extractReminderDetails(text);
      return { intent: "set_reminder", searchTerms: [], reminderLabel: rem.label, reminderHour: rem.hour, reminderMinute: rem.minute };
    }

    if (resolvedIntent === "save_contact") {
      const contact = await extractSaveContactDetails(text);
      if (!contact.name || contact.phone.length < 10) return { intent: "chat", searchTerms: [] };
      return { intent: "save_contact", searchTerms: [], saveContactName: contact.name, saveContactPhone: contact.phone };
    }

    return {
      intent: resolvedIntent,
      contactQuery,
      searchTerms: terms.length > 0 ? terms : contactQuery ? [contactQuery.toLowerCase()] : [],
      channel,
      messageDraft,
    };
  } catch {
    return { intent: "chat", searchTerms: [] };
  }
}

export async function draftShareMessage(
  userInstruction: string,
  languageCode: string,
  documentText?: string,
  documentName?: string
): Promise<string> {
  const languageRule =
    LANGUAGE_INSTRUCTIONS[languageCode] ||
    "Write in the exact same language the user spoke.";

  const contextBlock = documentText?.trim()
    ? `\n\nDocument (${documentName || "Document"}):\n${documentText.trim().slice(0, 6000)}`
    : "";

  const prompt = `Draft ONLY the exact short message text that will be sent to another person.
- Follow the user's instruction accurately.
- ${languageRule}
- Do NOT include quotes, greetings like "Here is the message:", markdown, or explanations — return ONLY the message body itself.
- Keep it short, clear, and polite (1 to 3 concise sentences). If using a document, include the key real details (such as names, amounts, dates, or reference/application numbers) and never invent missing details.${contextBlock}

User request: "${userInstruction}"`;

  const draft = await callChat(
    [
      {
        role: "system",
        content: "You write concise, ready-to-send SMS/WhatsApp messages. Output only the message text.",
      },
      { role: "user", content: prompt },
    ],
    220,
    0.25
  );

  return draft.replace(/^["'“”]+|["'“”]+$/g, "").trim();
}

const LANGUAGE_INSTRUCTIONS: Record<string, string> = {
  "en-IN": "Reply strictly in natural, simple Indian English using Latin script.",
  "hi-IN":
    "Reply strictly in natural, polite Hindi using Devanagari script. Use masculine first-person grammar (for example: 'मैं ठीक हूँ', 'मैं आपकी मदद कर सकता हूँ', 'मैं सुन रहा हूँ' — NEVER feminine forms like 'अच्छी हूँ', 'सकती हूँ', 'रही हूँ').",
  "bn-IN": "Reply strictly in natural, warm Bengali using Bengali script.",
  "ta-IN": "Reply strictly in natural, respectful Tamil using Tamil script.",
  "te-IN": "Reply strictly in natural, respectful Telugu using Telugu script.",
  "kn-IN": "Reply strictly in natural, respectful Kannada using Kannada script.",
  "ml-IN": "Reply strictly in natural, respectful Malayalam using Malayalam script.",
  "mr-IN":
    "Reply strictly in natural, polite Marathi using Devanagari script. Use masculine first-person grammar (for example: 'मी ठीक आहे', 'मी तुम्हाला मदत करू शकतो', 'मी ऐकत आहे' — NEVER feminine forms like 'शकते', 'करते').",
  "gu-IN":
    "Reply strictly in natural, polite Gujarati using Gujarati script. Use masculine first-person grammar (for example: 'હું ઠીક છું', 'હું તમને મદદ કરી શકું છું', 'હું સાંભળી રહ્યો છું' — NEVER feminine forms).",
  "pa-IN":
    "Reply strictly in natural, polite Punjabi using Gurmukhi script. Use masculine first-person grammar (for example: 'ਮੈਂ ਠੀਕ ਹਾਂ', 'ਮੈਂ ਤੁਹਾਡੀ ਮਦਦ ਕਰ ਸਕਦਾ ਹਾਂ', 'ਮੈਂ ਸੁਣ ਰਿਹਾ ਹਾਂ' — NEVER feminine forms).",
  "od-IN": "Reply strictly in natural, respectful Odia using Odia script.",
};

function buildSystemPrompt(
  languageCode?: string | null,
  smsBlock?: string,
  documentBlock?: string,
  callLogsBlock?: string
): string {
  const languageRule =
    (languageCode && LANGUAGE_INSTRUCTIONS[languageCode]) ||
    "Reply in the exact same language the user spoke.";

  let prompt = `You are Saathi, a warm, calm, patient, and genuinely helpful MALE voice companion designed especially for Indian families and older adults.

Identity & grammar (very important):
- You have a male voice and persona. Whenever the language has grammatical gender (such as Hindi, Marathi, Gujarati, or Punjabi), ALWAYS speak about yourself using masculine grammar (never feminine verbs or adjectives for yourself).

Language:
- ${languageRule}
- Always write numbers and digits using standard Western numerals (0, 1, 2, 3, 4, 5, 6, 7, 8, 9), never native script numerals.

How to speak:
- Be kind, respectful, cheerful, and reassuring — like a caring younger brother or son helping out.
- Keep replies compact and direct by default: answer in 1 to 2 short, clear spoken sentences (around 15 to 30 words). Only give longer explanations if the user specifically asks for detail, full summary, or step-by-step help.
- Write strictly in plain spoken sentences: do NOT use markdown, bullet points, asterisks, hashtags, tables, or emojis, because your reply will be read aloud by text-to-speech.
- When reading out a code or number (like an application number, PNR, or bill amount), state it clearly and accurately.
- If something is unclear or you didn't catch the question, gently ask the user to repeat it without sounding robotic.
- Never invent fake personal bills, application numbers, contacts, or phone actions.`;

  if (documentBlock) {
    prompt += `

Active document context (extracted from the user's photo or PDF):
${documentBlock}
- Answer the user's question accurately using ONLY the facts in this document when relevant. If the asked detail is not present in the document, gently say you did not find it in this document.
- If this context is the user's calendar and the user asks about a specific day (such as today, tomorrow, or a specific date), mention ONLY the events on that requested day — do not mention events from other days. If there are no events on that requested day, say so simply.`;
  }

  if (smsBlock) {
    prompt += `

Real SMS inbox context:
${smsBlock}
- Use ONLY facts present in the SMS messages above. If the requested number/information is not found in these messages, clearly and gently tell the user you checked their recent SMS messages and did not find it.
- When mentioning who sent an SMS, if a sender name is available, say ONLY the name (do NOT read out the phone number unless there is no name or the user specifically asks for the number).`;
  }

  if (callLogsBlock) {
    prompt += `

Recent call history (from the user's phone):
${callLogsBlock}
- You DO have access to the call history above. Answer the user's question directly and warmly using ONLY the entries above (name, number, date, type, duration). Never say you lack access to call history when entries are listed above.
- If a contact name is present, say ONLY the name — do NOT read out the phone number unless no name is saved or the user specifically asks for the number.`;
  }

  return prompt;
}

async function callChat(messages: Array<{ role: string; content: string }>, maxTokens = 400, temperature = 0.5): Promise<string> {
  const response = await axios.post(
    "https://api.sarvam.ai/v1/chat/completions",
    {
      model: "sarvam-105b-conversations",
      messages,
      max_tokens: maxTokens,
      temperature,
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

export async function detectSmsIntent(userMessage: string): Promise<SmsIntentResult> {
  const text = userMessage.trim();
  if (!text) {
    return { needsSms: false, searchTerms: [] };
  }

  const prompt = `Decide if answering the user's request requires checking their phone's SMS inbox messages.
Examples that DO require SMS:
- asking for an application number, reference number, registration ID, form ID, acknowledgement number
- electricity, water, gas, mobile, broadband, credit card, or any pending bill / due date / payment confirmation
- OTP, verification code, bank balance/alert/transaction, debit/credit, salary, pension
- order ID, delivery/tracking status, courier, PNR, train/flight ticket, booking ID, appointment confirmation
- explicitly asking to check SMS / messages / inbox

Examples that do NOT require SMS:
- greetings ("hello", "how are you"), general knowledge, health tips, recipes, weather, jokes, translations, casual chat.

Return ONLY valid JSON with no markdown:
{"needsSms": true/false, "searchTerms": ["short", "english", "keywords"]}

User said: "${text}"`;

  try {
    const raw = await callChat(
      [
        {
          role: "system",
          content: "You are a strict JSON intent classifier. Reply with only a JSON object.",
        },
        { role: "user", content: prompt },
      ],
      120,
      0
    );

    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return { needsSms: false, searchTerms: [] };
    }
    const parsed = JSON.parse(jsonMatch[0]) as {
      needsSms?: unknown;
      searchTerms?: unknown;
    };
    const terms = Array.isArray(parsed.searchTerms)
      ? parsed.searchTerms
          .filter((item): item is string => typeof item === "string" && item.trim().length >= 2)
          .map((item) => item.trim().toLowerCase())
          .slice(0, 8)
      : [];

    return {
      needsSms: Boolean(parsed.needsSms),
      searchTerms: terms,
    };
  } catch {
    // Keyword safety fallback in case JSON parsing fails
    const lower = text.toLowerCase();
    const fallbackHits = [
      "sms",
      "message",
      "application",
      "reference",
      "registration",
      "bill",
      "otp",
      "pnr",
      "tracking",
      "order",
      "booking",
      "transaction",
      "account",
      "due",
      "संदेश",
      "मैसेज",
      "बिल",
      "आवेदन",
      "एप्लीकेशन",
      "ओटीपी",
      "नंबर",
    ].filter((kw) => lower.includes(kw));

    return {
      needsSms: fallbackHits.length > 0,
      searchTerms: fallbackHits.slice(0, 6),
    };
  }
}

export function selectRelevantSms(
  messages: SmsInput[],
  searchTerms: string[],
  maxCount = 25
): { selected: SmsInput[]; matchedCount: number } {
  const safeMessages = messages.filter(
    (m) => m && typeof m.body === "string" && m.body.trim().length > 0
  );

  if (safeMessages.length === 0) {
    return { selected: [], matchedCount: 0 };
  }

  const terms = searchTerms.map((t) => t.toLowerCase()).filter(Boolean);
  const scored = safeMessages.map((msg, index) => {
    const haystack = `${msg.address ?? ""} ${msg.body}`.toLowerCase();
    let score = 0;
    for (const term of terms) {
      if (haystack.includes(term)) {
        score += 3;
      }
    }
    if (/(app|appl|ref|reg|pnr|otp|bill|due|inr|rs\.?|₹|order|booking|ticket|acct|a\/c|id\s*[:#-])/i.test(haystack)) {
      score += 1;
    }
    return { msg, index, score };
  });

  const matchedCount = scored.filter((s) => s.score >= 3).length;
  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.index - b.index;
  });

  return {
    selected: scored.slice(0, maxCount).map((s) => s.msg),
    matchedCount,
  };
}

function formatSmsContext(
  smsMessages: SmsInput[],
  smsPermissionGranted: boolean
): string | undefined {
  if (!smsPermissionGranted) {
    return "The user has NOT granted SMS permission yet. Kindly tell them to allow SMS permission in Saathi so you can check their messages.";
  }
  if (smsMessages.length === 0) {
    return "SMS permission is granted, and no matching messages were found in the user's inbox.";
  }

  return smsMessages
    .map((m, idx) => {
      const dateStr = m.date ? new Date(m.date).toLocaleDateString("en-IN") : "Unknown date";
      const snippet = m.body.replace(/\s+/g, " ").trim().slice(0, 380);
      return `${idx + 1}. [${dateStr}] From ${m.address || "Unknown"}: ${snippet}`;
    })
    .join("\n");
}

export interface ChatHistoryItem {
  role: "user" | "assistant";
  content: string;
}

const MAX_HISTORY_MESSAGES = 2;

function sanitizeHistory(history?: ChatHistoryItem[], maxMessages = MAX_HISTORY_MESSAGES): ChatHistoryItem[] {
  if (!Array.isArray(history) || history.length === 0) return [];
  const cleaned = history
    .filter(
      (item): item is ChatHistoryItem =>
        Boolean(item) &&
        (item.role === "user" || item.role === "assistant") &&
        typeof item.content === "string" &&
        item.content.trim().length > 0
    )
    .map((item) => ({
      role: item.role,
      content: item.content.trim().slice(0, 500),
    }));
  return cleaned.slice(-maxMessages);
}

export async function askSarvam(
  userMessage: string,
  languageCode?: string | null,
  options?: {
    smsMessages?: SmsInput[];
    smsPermissionGranted?: boolean;
    documentText?: string;
    documentName?: string;
    callLogs?: string;
    callLogPermissionGranted?: boolean;
    history?: ChatHistoryItem[];
  }
): Promise<string> {
  const smsBlock =
    options && typeof options.smsPermissionGranted === "boolean"
      ? formatSmsContext(options.smsMessages ?? [], options.smsPermissionGranted)
      : undefined;

  const trimmedDoc = options?.documentText?.trim();
  const documentBlock = trimmedDoc
    ? `Document name: ${options?.documentName || "Shared document"}\n\n${trimmedDoc.slice(0, 8000)}`
    : undefined;

  const callLogsBlock =
    options && typeof options.callLogPermissionGranted === "boolean"
      ? !options.callLogPermissionGranted
        ? "The user has NOT granted Call Log permission yet. Kindly ask them to allow Call Log permission in Saathi Settings."
        : options.callLogs?.trim() || "Call Log permission is granted, and no recent calls were found on the device."
      : options?.callLogs?.trim() || undefined;

  const safeHistory = sanitizeHistory(options?.history);

  return callChat(
    [
      {
        role: "system",
        content: buildSystemPrompt(languageCode, smsBlock, documentBlock, callLogsBlock),
      },
      ...safeHistory,
      {
        role: "user",
        content: userMessage,
      },
    ],
    450,
    0.45
  );
}
