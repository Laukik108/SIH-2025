const KV_URL = process.env.KV_REST_API_URL
const KV_TOKEN = process.env.KV_REST_API_TOKEN

async function kvFetch(path: string, init?: RequestInit) {
  if (!KV_URL || !KV_TOKEN) throw new Error("Upstash KV not configured")
  const url = `${KV_URL}${path}`
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${KV_TOKEN}`,
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
    cache: "no-store",
  })
  if (!res.ok) throw new Error(`KV error: ${res.status}`)
  return res.json()
}

// Sets per channel: smsSubscribers, waSubscribers
export async function addSubscriber(setKey: "smsSubscribers" | "waSubscribers", phone: string) {
  return kvFetch(`/sadd/${setKey}/${encodeURIComponent(phone)}`, { method: "POST" })
}
export async function removeSubscriber(setKey: "smsSubscribers" | "waSubscribers", phone: string) {
  return kvFetch(`/srem/${setKey}/${encodeURIComponent(phone)}`, { method: "POST" })
}
export async function getSubscribers(setKey: "smsSubscribers" | "waSubscribers") {
  const r = await kvFetch(`/smembers/${setKey}`, { method: "GET" })
  return (r?.result || []) as string[]
}

export async function getString(key: string) {
  const r = await kvFetch(`/get/${encodeURIComponent(key)}`, { method: "GET" })
  return r?.result as string | null
}
export async function setString(key: string, value: string) {
  return kvFetch(`/set/${encodeURIComponent(key)}`, { method: "POST", body: JSON.stringify({ value }) })
}
