import { getIdentity } from "../cursor/identity.ts";
import { sql } from "./db.ts";

export type WaitlistRow = {
  id: number;
  name: string;
  email: string;
  created_at: string;
  stage: string;
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OWNER_USER_ID = 164737900;

function json(data: unknown, status = 200): Response {
  return Response.json(data, {
    status,
    headers: { "cache-control": "private, no-store" },
  });
}

function cleanName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const name = value.trim().replace(/\s+/g, " ");
  if (name.length < 1 || name.length > 80) return null;
  if (/[\u0000-\u001f]/.test(name)) return null;
  return name;
}

function cleanEmail(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  if (!EMAIL.test(email) || email.length > 120) return null;
  return email;
}

function adminKeyMatches(request: Request): boolean {
  const expected = process.env.WAITLIST_ADMIN_KEY?.trim() ?? "";
  const provided = request.headers.get("x-waitlist-admin-key")?.trim() ?? "";
  if (!expected || !provided || expected.length !== provided.length) return false;
  let mismatch = 0;
  for (let i = 0; i < expected.length; i += 1) mismatch |= expected.charCodeAt(i) ^ provided.charCodeAt(i);
  return mismatch === 0;
}

function localDevServer(): boolean {
  return !process.env.CURSOR_APP_ID?.trim() && !process.env.VERCEL;
}

export async function isWaitlistOwner(request: Request): Promise<boolean> {
  if (adminKeyMatches(request)) return true;
  const identity = await getIdentity(request);
  if (!identity.verified || identity.kind !== "person") return false;
  if (localDevServer()) return true;
  return identity.userId === OWNER_USER_ID;
}

export async function readSignupStage(request: Request): Promise<"preview" | "production"> {
  const identity = await getIdentity(request);
  if (identity.verified && identity.stage === "preview") return "preview";
  return "production";
}

export async function addSignup(name: string, email: string, stage: "preview" | "production"): Promise<void> {
  const existing = await sql<{ id: number }>(
    "select id from waitlist_signups where lower(email) = $1 and stage = $2 limit 1",
    [email, stage],
  );
  if (existing[0]) {
    await sql("update waitlist_signups set name = $1 where id = $2", [name, existing[0].id]);
    return;
  }
  await sql("insert into waitlist_signups (name, email, stage) values ($1, $2, $3)", [name, email, stage]);
}

export async function countSignups(): Promise<number> {
  const rows = await sql<{ count: string | number }>(
    "select count(*)::int as count from waitlist_signups where stage = $1",
    ["production"],
  );
  return Number(rows[0]?.count ?? 0);
}

export async function listSignups(): Promise<WaitlistRow[]> {
  return sql<WaitlistRow>(
    "select id, name, email, created_at, stage from waitlist_signups order by created_at desc limit 500",
  );
}

export function parseSignup(body: unknown): { name: string; email: string } | null {
  if (!body || typeof body !== "object") return null;
  const record = body as { name?: unknown; email?: unknown };
  const name = cleanName(record.name);
  const email = cleanEmail(record.email);
  if (!name || !email) return null;
  return { name, email };
}

export { json };