#!/usr/bin/env node
/**
 * Read-aloud audio for the Sinbad story pages, generated once with ElevenLabs.
 *
 *   ELEVENLABS_API_KEY=... node scripts/sinbad-audio.mjs [--pages 1,2] [--model eleven_v3] [--check]
 *
 * For every story page in sinbad/index.html it writes
 *   public/sinbad/audio/pN.mp3      the narration
 * and one file for all pages
 *   public/sinbad/audio/timings.json   { voice, model, pages: [{ words, starts, ends }] }
 * where starts/ends are seconds for each word, in the same order the page
 * shows them. A "word" is a run of non-space characters that has an Arabic
 * letter; index.html counts words the same way (see markWords there).
 *
 * The key is read from the environment only. It is never written anywhere.
 * --check also sends each mp3 to ElevenLabs speech-to-text and lists words
 * whose letters (vowel marks ignored) differ from the page. Vowel slips need
 * a listener.
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "public", "sinbad", "audio");
const VOICE = process.env.ELEVENLABS_VOICE_ID || "BrKeRgI6Ivb2zWjD6qte";
const API = "https://api.elevenlabs.io/v1";

const arg = (name, dflt) => {
  const i = process.argv.indexOf("--" + name);
  return i < 0 ? dflt : process.argv[i + 1];
};
const MODEL = arg("model", "eleven_v3");
const ONLY = arg("pages", "") ? arg("pages", "").split(",").map(Number) : null;
const CHECK = process.argv.includes("--check");
const DRY = process.argv.includes("--dry");

const LETTER = /[ء-ي]/;
const END_PUNCT = /[،.؛:!؟]$/;

/** The story pages, taken from the page's own script so there is one copy. */
export function loadPages() {
  const html = readFileSync(join(ROOT, "sinbad", "index.html"), "utf8");
  const a = html.indexOf("const W=(t,k,p)");
  const b = html.indexOf("let cur=0;");
  if (a < 0 || b < 0) throw new Error("could not find PAGES in sinbad/index.html");
  return new Function(html.slice(a, b) + ";return PAGES.map(p=>p.map(x=>x===BR?' ':typeof x==='string'?x:(x.p||'')+x.t).join(''))")();
}

/** Display words (with a letter), and the text sent to the voice. */
export function wordsOf(pageText) {
  const sent = [];
  let quote = false; // inside a quoted sentence (not a «name», which opens and closes in one word)
  for (const raw of pageText.split(/\s+/)) {
    let tok = raw.replace(/[«»\u200d]/g, "");
    const closes = quote && raw.includes("»");
    if (raw.includes("«") && !raw.includes("»")) quote = true;
    if (closes) { quote = false; if (LETTER.test(tok) && !END_PUNCT.test(tok)) tok += "."; }
    if (LETTER.test(tok)) sent.push(tok);
    else if (sent.length && !END_PUNCT.test(sent[sent.length - 1])) {
      // a dash becomes a short pause; closing marks stay with their word
      sent[sent.length - 1] += /[–—-]/.test(tok) ? "،" : tok;
    }
  }
  return sent;
}

const strip = (s) => s.replace(/[^ء-ي]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه");

async function speak(text, key) {
  const r = await fetch(`${API}/text-to-speech/${VOICE}/with-timestamps?output_format=mp3_44100_64`, {
    method: "POST",
    headers: { "xi-api-key": key, "content-type": "application/json" },
    body: JSON.stringify({ text, model_id: MODEL, language_code: "ar" }),
  });
  if (!r.ok) throw new Error(`ElevenLabs ${r.status}: ${(await r.text()).slice(0, 400)}`);
  return r.json();
}

/** Character timings to word timings: split the returned characters on spaces. */
function wordTimes(al, n) {
  const starts = [], ends = [];
  let open = false;
  al.characters.forEach((ch, i) => {
    if (/\s/.test(ch)) { open = false; return; }
    if (!open) { starts.push(al.character_start_times_seconds[i]); ends.push(0); open = true; }
    ends[ends.length - 1] = al.character_end_times_seconds[i];
  });
  if (starts.length !== n) throw new Error(`alignment has ${starts.length} words, the page has ${n}`);
  const r = (x) => Math.round(x * 100) / 100;
  return { starts: starts.map(r), ends: ends.map(r) };
}

async function transcribe(mp3, key) {
  const form = new FormData();
  form.append("model_id", "scribe_v1");
  form.append("language_code", "ar");
  form.append("file", new Blob([mp3], { type: "audio/mpeg" }), "page.mp3");
  const r = await fetch(`${API}/speech-to-text`, { method: "POST", headers: { "xi-api-key": key }, body: form });
  if (!r.ok) throw new Error(`speech-to-text ${r.status}: ${(await r.text()).slice(0, 300)}`);
  return (await r.json()).text || "";
}

async function main() {
  const pages = loadPages();
  if (DRY) {
    pages.forEach((p, i) => { const w = wordsOf(p); console.log(`page ${i + 1}: ${w.length} words\n${w.join(" ")}\n`); });
    return;
  }
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) { console.error("ELEVENLABS_API_KEY is not set"); process.exit(2); }
  mkdirSync(OUT, { recursive: true });
  const file = join(OUT, "timings.json");
  const all = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : { pages: [] };
  all.voice = VOICE; all.model = MODEL;

  for (let i = 0; i < pages.length; i++) {
    if (ONLY && !ONLY.includes(i + 1)) continue;
    const words = wordsOf(pages[i]);
    const res = await speak(words.join(" "), key);
    const al = res.alignment || res.normalized_alignment;
    if (!al) throw new Error(`page ${i + 1}: no alignment returned by model ${MODEL}`);
    const mp3 = Buffer.from(res.audio_base64, "base64");
    writeFileSync(join(OUT, `p${i + 1}.mp3`), mp3);
    all.pages[i] = { words, ...wordTimes(al, words.length) };
    const dur = all.pages[i].ends.at(-1);
    console.log(`page ${i + 1}: ${words.length} words, ${dur}s, ${Math.round(mp3.length / 1024)} KB`);
    if (CHECK) {
      try {
        const heard = (await transcribe(mp3, key)).split(/\s+/).map(strip).filter(Boolean);
        const want = words.map(strip);
        const missing = want.filter((w) => !heard.includes(w));
        console.log(missing.length ? `  check: not heard as written: ${words.filter((w) => missing.includes(strip(w))).join(" ، ")}` : "  check: every word heard");
        console.log(`  heard: ${heard.join(" ")}`);
      } catch (e) { console.log(`  check skipped: ${e.message}`); }
    }
  }
  writeFileSync(file, JSON.stringify(all) + "\n");
  console.log(`wrote ${file}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main().catch((e) => { console.error(e.message); process.exit(1); });
