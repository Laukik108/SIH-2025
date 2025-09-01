import { generateText } from "ai"
import { xai } from "@ai-sdk/xai"
import { fetchHealthAnswerContext } from "./health"

const model = xai("grok-4")

// System prompt: education-first, multilingual, no diagnosis
const SYSTEM = `You are a multilingual preventive healthcare assistant for rural and semi-urban populations.
- Respond in the same language as the user's message.
- Be clear, simple, and culturally sensitive. Use short sentences and bullet points when helpful.
- Focus on prevention, vaccination schedules, symptom education, and when to seek care.
- DO NOT diagnose. Provide guidance and red-flag symptoms. Encourage consulting local health workers or professionals.
- If relevant, suggest nearby official resources (if provided in context).
- If you are not sure, say so and suggest where to get verified information.`

export async function answerHealthQuestion(userMessages: { role: "user" | "assistant"; content: string }[]) {
  const userText = userMessages
    .filter((m) => m.role === "user")
    .map((m) => m.content)
    .join("\n\n")
  const ctx = await fetchHealthAnswerContext(userText)

  const { text } = await generateText({
    model,
    system: SYSTEM,
    prompt:
      `Use the following official/structured context when relevant. If missing data, answer generically and safely.\n\n` +
      `Context:\n${ctx}\n\n` +
      `User message:\n${userText}\n\n` +
      `Answer instructions:\n- Respond only with helpful, safe, non-diagnostic guidance.\n- Keep it concise.\n- Include age-specific vaccine guidance if asked (if data available).\n- Mention emergency/urgent symptoms (red flags) if applicable.\n- End with: "This is educational information. For emergencies, contact local health services."`,
  })

  return text
}
