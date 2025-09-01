const TWILIO_SID = process.env.TWILIO_ACCOUNT_SID
const TWILIO_TOKEN = process.env.TWILIO_AUTH_TOKEN
const TWILIO_SMS_NUMBER = process.env.TWILIO_SMS_NUMBER // e.g. "+15551234567"
const TWILIO_WA_NUMBER = process.env.TWILIO_WHATSAPP_NUMBER // e.g. "whatsapp:+14155238886"

const WHATSAPP_TOKEN = process.env.WHATSAPP_TOKEN
const WHATSAPP_PHONE_ID = process.env.WHATSAPP_PHONE_ID // e.g. "123456789012345"
const GRAPH_BASE = "https://graph.facebook.com/v20.0"

function basicAuthHeader() {
  if (!TWILIO_SID || !TWILIO_TOKEN) throw new Error("Twilio credentials missing")
  const b64 = Buffer.from(`${TWILIO_SID}:${TWILIO_TOKEN}`).toString("base64")
  return { Authorization: `Basic ${b64}`, "Content-Type": "application/x-www-form-urlencoded" }
}

export async function sendTwilioSMS(to: string, body: string) {
  const url = `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_SID}/Messages.json`
  const params = new URLSearchParams({ To: to, From: TWILIO_SMS_NUMBER || "", Body: body })
  const res = await fetch(url, { method: "POST", headers: basicAuthHeader(), body: params.toString() })
  if (!res.ok) throw new Error(`Twilio SMS error: ${res.status}`)
  return res.json()
}

export async function sendTwilioWhatsApp(to: string, body: string) {
  const url = `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_SID}/Messages.json`
  const params = new URLSearchParams({
    To: `whatsapp:${to.replace(/^whatsapp:/, "")}`,
    From: TWILIO_WA_NUMBER || "",
    Body: body,
  })
  const res = await fetch(url, { method: "POST", headers: basicAuthHeader(), body: params.toString() })
  if (!res.ok) throw new Error(`Twilio WA error: ${res.status}`)
  return res.json()
}

export async function sendWhatsAppCloud(to: string, body: string) {
  if (!WHATSAPP_TOKEN || !WHATSAPP_PHONE_ID) throw new Error("WhatsApp Cloud credentials missing")
  const url = `${GRAPH_BASE}/${WHATSAPP_PHONE_ID}/messages`
  const payload = {
    messaging_product: "whatsapp",
    to,
    type: "text",
    text: { body },
  }
  const res = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Bearer ${WHATSAPP_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  })
  if (!res.ok) throw new Error(`WhatsApp Cloud send error: ${res.status}`)
  return res.json()
}
