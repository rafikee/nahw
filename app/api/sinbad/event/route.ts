import { NextResponse } from "next/server";
import { insertSinbadEvent } from "@/lib/db";

export const runtime = "nodejs";

const SESSION_RE = /^[A-Za-z0-9-]{1,60}$/;

/** open → start (left the welcome screen) → page N → rule (lesson N) → outro (reached the feedback form).
 *  listen (page N): the reader started the read-aloud on that page. */
const VALID_KINDS = new Set(["open", "start", "page", "rule", "outro", "listen"]);

type Body = {
  kind?: unknown;
  session_id?: unknown;
  context_id?: unknown;
  website?: unknown;
};

export async function POST(req: Request) {
  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ ok: false, error: "invalid_json" }, { status: 400 });
  }

  // Honeypot — silently accept and discard.
  if (typeof body.website === "string" && body.website.trim().length > 0) {
    return NextResponse.json({ ok: true });
  }

  const kind = typeof body.kind === "string" ? body.kind : "";
  if (!VALID_KINDS.has(kind)) {
    return NextResponse.json({ ok: false, error: "invalid_kind" }, { status: 400 });
  }

  const sessionId = typeof body.session_id === "string" ? body.session_id : "";
  if (!SESSION_RE.test(sessionId)) {
    return NextResponse.json({ ok: false, error: "invalid_session" }, { status: 400 });
  }

  let contextId: string | null = null;
  if (typeof body.context_id === "string") {
    const trimmed = body.context_id.trim();
    if (trimmed.length > 0 && trimmed.length <= 40) {
      contextId = trimmed;
    }
  }

  try {
    insertSinbadEvent.run(kind, sessionId, contextId);
  } catch {
    return NextResponse.json({ ok: false, error: "server_error" }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
