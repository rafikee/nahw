/**
 * Push a short notice to Rafik's phone through ntfy.
 *
 * NTFY_URL is the full topic URL (https://ntfy.sh/<topic>), set in Coolify at
 * runtime. The topic name is the only credential on ntfy's public server, so
 * it never goes in the repo or the image, and nothing private (an email
 * address) goes in a message. With the variable unset this does nothing,
 * which is the case in local dev and during the build.
 *
 * Never throws: a notice that fails to send must not affect the request that
 * caused it.
 */
export async function notify(title: string, message: string): Promise<void> {
  const url = process.env.NTFY_URL;
  if (!url) return;
  try {
    const res = await fetch(url, {
      method: "POST",
      // Header values must be ASCII; keep titles plain and put Arabic in the body.
      headers: { Title: title, Tags: "speech_balloon" },
      body: message,
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) console.error(`notify: ntfy answered ${res.status}`);
  } catch (err) {
    console.error("notify: ntfy send failed", err);
  }
}
