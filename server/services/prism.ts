import axios from "axios";
import dotenv from "dotenv";
dotenv.config();

const API_KEY = process.env.SARVAM_API_KEY;
const PRISM_ENDPOINT = "https://api.sarvam.ai/v2/systemone";
const WHATSAPP_THRESHOLD = 0.6;

export type PrismIntentKind =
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

export interface PrismIntentResult {
  intent: PrismIntentKind;
  channel: "sms" | "whatsapp";
  confidence: number;
  whatsappProbability: number;
  latencyMs: number;
}

interface PrismChoiceAnswer {
  type: "choice";
  choice?: string;
  confidence?: number;
  probabilities?: Record<string, number>;
}

interface PrismNoulAnswer {
  type: "noul";
  noul?: number;
}

interface PrismResponse {
  model?: string;
  answers?: {
    intent?: PrismChoiceAnswer;
    explicit_whatsapp?: PrismNoulAnswer;
  };
}

export async function classifyIntentWithPrism(
  userMessage: string,
  hasActiveDocument: boolean
): Promise<PrismIntentResult> {
  const startedAt = Date.now();

  const response = await axios.post<PrismResponse>(
    PRISM_ENDPOINT,
    {
      model: "sarvam-prism",
      state: {
        user_message: userMessage.trim(),
        active_document: hasActiveDocument,
      },
      questions: {
        intent: {
          type: "choice",
          instructions:
            "Classify the user voice request into one intent. Pay attention to active_document: if active_document is true and the user asks a question about the document/bill/letter, pick chat (NOT sms_lookup).",
          criteria: {
            chat: "Normal conversation, greeting, general knowledge, or asking a question about the currently open/active document.",
            sms_lookup:
              "User asks to check their phone SMS inbox or asks for info typically in SMS (bill amount, due date, OTP, PNR, application/reference number, order ID, bank alert). Do NOT pick this when active_document is true and the user is asking about that document.",
            call: "User wants to place a phone call or ring a person.",
            message:
              "User wants to send an SMS, text, or WhatsApp message to a person, including forwarding or sending details from the active document.",
            call_log:
              "User wants to know about recent call history: who called last, missed calls, last outgoing call, recent calls list.",
            location_share:
              "User wants to know their current location, where they are, or wants to share their location with someone.",
            calendar_read:
              "User wants to know about upcoming calendar events, appointments, schedule, meetings, doctor visits.",
            calendar_add:
              "User wants to add, create, or schedule a new calendar event or appointment.",
            set_reminder:
              "User wants to set an alarm, reminder, or timer — e.g. medicine reminder, wake-up alarm.",
            save_contact:
              "User wants to save or add a new phone contact with a name and number.",
          },
        },
        explicit_whatsapp: {
          type: "noul",
          instructions:
            "Did the user explicitly mention WhatsApp (including in Indian languages like व्हाट्सएप/व्हाट्सऐप/WA) as the app to send the message on?",
        },
      },
    },
    {
      headers: {
        "api-subscription-key": API_KEY,
        "Content-Type": "application/json",
      },
      timeout: 8000,
    }
  );

  const latencyMs = Date.now() - startedAt;
  const rawChoice = response.data?.answers?.intent?.choice;
  const confidence = Number(response.data?.answers?.intent?.confidence ?? 0);
  const whatsappProbability = Number(
    response.data?.answers?.explicit_whatsapp?.noul ?? 0
  );

  const VALID_INTENTS = new Set(["call","message","sms_lookup","call_log","location_share","calendar_read","calendar_add","set_reminder","save_contact"]);
  const intent: PrismIntentKind = VALID_INTENTS.has(rawChoice ?? "") ? (rawChoice as PrismIntentKind) : "chat";

  return {
    intent: intent === "sms_lookup" && hasActiveDocument ? "chat" : intent,
    channel: whatsappProbability >= WHATSAPP_THRESHOLD ? "whatsapp" : "sms",
    confidence,
    whatsappProbability,
    latencyMs,
  };
}
