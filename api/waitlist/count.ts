import { countSignups, json } from "../../server/waitlist.ts";

export async function GET(): Promise<Response> {
  const count = await countSignups();
  return json({ count });
}