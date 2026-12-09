import { after, NextResponse } from "next/server";
import { insertSinbadFeedback, insertSubscriber } from "@/lib/db";
import { notify } from "@/lib/notify";

export const runtime = "nodejs";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SESSION_RE = /^[A-Za-z0-9-]{1,60}$/;

type Body = {
  comment?: unknown;
  email?: unknown;
  name?: unknown;
  session_id?: unknown;
  website?: unknown;
};

/**
 * The outro form of the Sinbad story app. Everything is optional, with two
 * rules that match the form: something must be filled in, and a name needs an
 * email. An email also joins the subscribers list, so there is one list to
 * write to when more is ready. Each saved submission also sends a push notice
 * (lib/notify.ts).
 */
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

  const comment =
    typeof body.comment === "string" && body.comment.trim().length > 0
      ? body.comment.trim().slice(0, 2000)
      : null;

  let email: string | null = null;
  if (typeof body.email === "string" && body.email.trim().length > 0) {
    const candidate = body.email.trim().toLowerCase();
    if (!EMAIL_RE.test(candidate)) {
      return NextResponse.json({ ok: false, error: "invalid_email" }, { status: 400 });
    }
    email = candidate;
  }

  const name =
    typeof body.name === "string" && body.name.trim().length > 0
      ? body.name.trim().slice(0, 80)
      : null;

  if (name !== null && email === null) {
    return NextResponse.json({ ok: false, error: "name_needs_email" }, { status: 400 });
  }
  if (comment === null && email === null) {
    return NextResponse.json({ ok: false, error: "empty" }, { status: 400 });
  }

  const sessionId =
    typeof body.session_id === "string" && SESSION_RE.test(body.session_id)
      ? body.session_id
      : null;

  try {
    insertSinbadFeedback.run(comment, email, name, sessionId);
    if (email !== null) insertSubscriber.run(email, name, "sinbad_outro");
  } catch {
    return NextResponse.json({ ok: false, error: "server_error" }, { status: 500 });
  }

  // Tell Rafik, once the reader already has their answer. The email address
  // stays out of the notice: ntfy's public server is readable by topic name.
  after(() =>
    notify(
      "nahw: new feedback",
      [
        comment ?? "(no comment)",
        "",
        email !== null ? `From: ${name ?? "no name"} (left an email)` : "No email left",
      ].join("\n"),
    ),
  );

  return NextResponse.json({ ok: true });
}
