import type { NextRequest } from "next/server"
import { answerHealthQuestion } from "@/lib/ai"
import { addSubscriber, removeSubscriber } from "@/lib/store"

function twimlMessage(body: string) {
  return `<?xml version="1.0" encoding="UTF-8"?><Response><Message>${body}</Message></Response>`
}

// Twilio sends application/x-www-form-urlencoded. Parse manually.
async function parseForm(req: NextRequest) {
  const text = await req.text()
  const params = new URLSearchParams(text)
  const Body = params.get("Body") || ""
  const From = params.get("From") || ""
  const WaId = params.get("WaId") // whatsapp-specific
  const Channel = From.startsWith("whatsapp:") || WaId ? "whatsapp" : "sms"
  return { Body: Body.trim(), From, Channel }
}

export async function POST(req: NextRequest) {
  try {
    const { Body, From, Channel } = await parseForm(req)
    const lower = Body.toLowerCase()

    if (lower === "join") {
      if (Channel === "whatsapp") await addSubscriber("waSubscribers", From.replace(/^whatsapp:/, ""))
      else await addSubscriber("smsSubscribers", From)
      const xml = twimlMessage("Subscribed to outbreak alerts. Reply STOP to unsubscribe.")
      return new Response(xml, { headers: { "Content-Type": "application/xml" } })
    }
    if (lower === "stop") {
      if (Channel === "whatsapp") await removeSubscriber("waSubscribers", From.replace(/^whatsapp:/, ""))
      else await removeSubscriber("smsSubscribers", From)
      const xml = twimlMessage("You have been unsubscribed. You will no longer receive alerts.")
      return new Response(xml, { headers: { "Content-Type": "application/xml" } })
    }

    const text = await answerHealthQuestion([{ role: "user", content: Body }])
    const xml = twimlMessage(
      `${text}\n\nThis is educational information. For emergencies, contact local health services.`,
    )
    return new Response(xml, { headers: { "Content-Type": "application/xml" } })
  } catch (e) {
    const xml = twimlMessage("Sorry, there was an error. Please try again later.")
    return new Response(xml, { headers: { "Content-Type": "application/xml" }, status: 500 })
  }
}
