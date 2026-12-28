import { addSignup, isWaitlistOwner, json, listSignups, parseSignup, readSignupStage } from "../server/waitlist.ts";

export async function POST(request: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: "invalid_json" }, 400);
  }
  const signup = parseSignup(body);
  if (!signup) return json({ error: "invalid_signup" }, 400);
  const stage = await readSignupStage(request);
  await addSignup(signup.name, signup.email, stage);
  return json({ ok: true });
}

export async function GET(request: Request): Promise<Response> {
  if (!(await isWaitlistOwner(request))) return json({ error: "unauthorized" }, 401);
  const url = new URL(request.url);
  const rows = await listSignups();
  if (url.searchParams.get("format") === "csv") {
    const lines = ["name,email,created_at,stage", ...rows.map((row) => {
      const stamp = new Date(row.created_at).toISOString();
      return [row.name, row.email, stamp, row.stage].map((value) => `"${String(value).replaceAll('"', '""')}"`).join(",");
    })];
    return new Response(lines.join("\n"), {
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "cache-control": "private, no-store",
        "content-disposition": "attachment; filename=saint-industry-waitlist.csv",
      },
    });
  }
  return json({ signups: rows });
}