import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * The landing page is the Sinbad story app: one self-contained HTML file kept
 * in `sinbad/index.html`, byte-for-byte the design preview. Nothing in that
 * file knows about this site. The few things the live site adds are done
 * here, so updating the story is a file copy:
 *
 *   1. site title, description and icons,
 *   2. the logo's path under /sinbad/,
 *   3. /sinbad/live.js, which saves the outro form and records progress,
 *   4. the read-aloud recordings' folder under /sinbad/audio/, with a version
 *      on each file's address so a browser never plays an old recording
 *      against new word timings.
 *
 * Read once at build time. The old lesson-by-lesson app lives at /old.
 */
export const dynamic = "force-static";

const TITLE = "نحو — تعلّم النحو بطريقة سلسة";
const DESCRIPTION = "اقرأ قصصًا مشوّقة وتحسّن شيئًا فشيئًا";

function page(): string {
  const src = readFileSync(join(process.cwd(), "sinbad", "index.html"), "utf8");

  const audioVersion = createHash("sha1")
    .update(readFileSync(join(process.cwd(), "public", "sinbad", "audio", "timings.json")))
    .digest("hex")
    .slice(0, 8);

  const head = [
    `<title>${TITLE}</title>`,
    `<meta name="description" content="${DESCRIPTION}">`,
    `<meta property="og:title" content="${TITLE}">`,
    `<meta property="og:description" content="${DESCRIPTION}">`,
    `<meta property="og:image" content="https://nahw.barada.dev/nahw-mark.png">`,
    `<meta property="og:url" content="https://nahw.barada.dev">`,
    `<meta name="theme-color" content="#fdfbf7">`,
    `<link rel="icon" href="/favicon.ico">`,
    `<link rel="apple-touch-icon" href="/apple-icon.png">`,
  ].join("\n");

  const out = src
    .replace(/<title>[^<]*<\/title>/, head)
    .replace(/<meta name="claude:[^>]*>\n?/g, "")
    .replace('src="nahw-mark.png"', 'src="/sinbad/nahw-mark.png"')
    .replace("const AUDIO='audio/', AQ=''", `const AUDIO='/sinbad/audio/', AQ='?v=${audioVersion}'`)
    .replace("</body>", '<script src="/sinbad/live.js" defer></script>\n</body>');

  if (
    !out.includes("/sinbad/live.js") ||
    !out.includes("/sinbad/nahw-mark.png") ||
    !out.includes("const AUDIO='/sinbad/audio/', AQ='?v=")
  ) {
    throw new Error("sinbad/index.html no longer has the markers app/route.ts patches");
  }
  return out;
}

export function GET() {
  return new Response(page(), {
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}
