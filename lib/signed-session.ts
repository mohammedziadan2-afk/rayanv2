import { createHmac, randomBytes, timingSafeEqual } from "crypto"
import { sql } from "@/lib/db"

// جلسات موقّعة من الخادم (HMAC). السرّ يُؤخذ من متغير بيئة إن وُجد،
// وإلا يُولَّد مرة واحدة ويُحفظ في قاعدة البيانات فلا يمكن تزويره من الكود المصدري.
let cachedSecret: string | null = null

async function getSecret(): Promise<string> {
  const fromEnv = process.env.SESSION_SECRET
  if (fromEnv && fromEnv.length >= 16) return fromEnv
  if (cachedSecret) return cachedSecret
  await sql`CREATE TABLE IF NOT EXISTS app_secrets (key TEXT PRIMARY KEY, value TEXT NOT NULL)`
  const fresh = randomBytes(32).toString("hex")
  await sql`INSERT INTO app_secrets (key, value) VALUES ('session', ${fresh}) ON CONFLICT (key) DO NOTHING`
  const rows = await sql`SELECT value FROM app_secrets WHERE key = 'session'`
  cachedSecret = String(rows[0].value)
  return cachedSecret
}

export interface SessionPayload {
  kind: "merchant" | "admin"
  uid: string
  role?: string
  exp: number // seconds since epoch
}

function b64u(buf: Buffer) {
  return buf.toString("base64url")
}

export async function signSession(payload: Omit<SessionPayload, "exp">, ttlSeconds: number): Promise<string> {
  const full: SessionPayload = { ...payload, exp: Math.floor(Date.now() / 1000) + ttlSeconds }
  const body = b64u(Buffer.from(JSON.stringify(full)))
  const sig = b64u(createHmac("sha256", await getSecret()).update(body).digest())
  return `${body}.${sig}`
}

export async function verifySession(token: string | undefined | null, kind: SessionPayload["kind"]): Promise<SessionPayload | null> {
  if (!token || typeof token !== "string") return null
  const [body, sig] = token.split(".")
  if (!body || !sig) return null
  const expected = createHmac("sha256", await getSecret()).update(body).digest()
  let given: Buffer
  try {
    given = Buffer.from(sig, "base64url")
  } catch {
    return null
  }
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as SessionPayload
    if (payload.kind !== kind) return null
    if (!payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null
    return payload
  } catch {
    return null
  }
}
