import axios from "axios";
import dotenv from "dotenv";
dotenv.config();

const API_KEY = process.env.SARVAM_API_KEY;

export async function askSarvam(userMessage: string) {
  const response = await axios.post(
    "https://api.sarvam.ai/v1/chat/completions",
    {
      model: "sarvam-105b-conversations",
      messages: [
        {
          role: "system",
          content: "You are Saathi, a helpful assistant for Indian users. Reply in the same language the user speaks.",
        },
        {
          role: "user",
          content: userMessage,
        },
      ],
      max_tokens: 500,
    },
    {
      headers: {
        "api-subscription-key": API_KEY,
        "Content-Type": "application/json",
      },
    }
  );

  return response.data.choices[0].message.content;
}
