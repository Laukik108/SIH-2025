import { type NextRequest, NextResponse } from "next/server"
import { getOutbreaks } from "@/lib/health"
import { getSubscribers, getString, setString } from "@/lib/store"
import { sendTwilioSMS, sendWhatsAppCloud } from "@/lib/messaging"

export const dynamic = "force-dynamic"

export async function GET(_req: NextRequest) {
  try {
    const outbreaks = await getOutbreaks()
    if (outbreaks.length === 0) return NextResponse.json({ ok: true, sent: 0 })

    // Use latest updatedAt as watermark
    const latest = outbreaks.reduce((max, o) => (o.updatedAt > max ? o.updatedAt : max), "0")
    const last = (await getString("outbreaks:lastSent")) || "0"
    if (latest <= last) return NextResponse.json({ ok: true, sent: 0, note: "No new updates" })

    const messageLines = outbreaks
      .map(
        (o) =>
          `Outbreak: ${o.disease} | Region: ${o.region} | Level: ${o.severity}${o.advice ? ` | Advice: ${o.advice}` : ""}`,
      )
      .slice(0, 5) // keep concise

    const payload =
      messageLines.join("\n") +
      "\n\nStay safe: hygiene, safe water/food, avoid exposure. For symptoms or emergencies, contact local health services."

    // Send to subscribers
    const [smsSubs, waSubs] = await Promise.all([getSubscribers("smsSubscribers"), getSubscribers("waSubscribers")])

    let sent = 0
    await Promise.all([
      ...smsSubs.map(async (p) => {
        try {
          await sendTwilioSMS(p, payload)
          sent++
        } catch {}
      }),
      ...waSubs.map(async (p) => {
        try {
          // Try WhatsApp Cloud first; if your deployment uses Twilio WA, switch accordingly.
          await sendWhatsAppCloud(p.replace(/^whatsapp:/, ""))
          // If using Twilio WA instead, comment the above and uncomment the next line:
          // await sendTwilioWhatsApp(p, payload)
          sent++
        } catch {}
      }),
    ])

    await setString("outbreaks:lastSent", latest)
    return NextResponse.json({ ok: true, sent, latest })
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Cron error" }, { status: 500 })
  }
}
