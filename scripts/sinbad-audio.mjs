#!/usr/bin/env node
/**
 * Read-aloud audio for the Sinbad story pages, generated once with ElevenLabs.
 *
 *   ELEVENLABS_API_KEY=... node scripts/sinbad-audio.mjs [--lessons 1,2] [--model eleven_v3] [--seed N] [--check]
 *
 * Each LESSON is recorded in one take, so its pages share one voice and pace
 * (separate requests drift: every page came out sounding a little different).
 * The take is then cut into pages in the silence between them. It writes
 *   public/sinbad/audio/pN.mp3         the narration of story page N
 *   public/sinbad/audio/timings.json   { voice, model, seed, pages: [{ words, starts, ends }] }
 * where starts/ends are seconds from the start of that page's file, one per
 * word, in the order the page shows them. A "word" is a run of non-space
 * characters that has an Arabic letter; index.html counts words the same way
 * (see markWords there).
 *
 * The key is read from the environment only. It is never written anywhere.
 * --dry prints the text without calling the API.
 * --check also sends each page's mp3 to ElevenLabs speech-to-text and lists
 * words whose letters (vowel marks ignored) differ from the page. Vowel slips
 * need a listener.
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
const ONLY = arg("lessons", "") ? arg("lessons", "").split(",").map(Number) : null;
const SEED = Number(arg("seed", "20261209"));
const CHECK = process.argv.includes("--check");
const DRY = process.argv.includes("--dry");

const LETTER = /[ء-ي]/;
const END_PUNCT = /[،.؛:!؟]$/;

/** Words the voice reads wrong as written on the page, and what to send instead. One word in, one word out. */
const SAY = {
  // the kasra was dragged out before the pause («الإنسانِه»); read straight on into the next word
  "الْإِنْسَانِ،": "الْإِنْسَانِ",
};

/** The story pages, taken from the page's own script so there is one copy. */
export function loadPages() {
  const html = readFileSync(join(ROOT, "sinbad", "index.html"), "utf8");
  const a = html.indexOf("const W=(t,k,p)");
  const b = html.indexOf("let cur=0;");
  if (a < 0 || b < 0) throw new Error("could not find PAGES in sinbad/index.html");
  return new Function(html.slice(a, b) + ";return {lessons:LES,pages:PAGES.map(p=>p.map(x=>x===BR?' ':typeof x==='string'?x:(x.p||'')+x.t).join(''))}")();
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
  return sent.map((w) => SAY[w] || w);
}

const strip = (s) => s.replace(/[^ء-ي]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه");

async function speak(text, key) {
  const r = await fetch(`${API}/text-to-speech/${VOICE}/with-timestamps?output_format=mp3_44100_64`, {
    method: "POST",
    headers: { "xi-api-key": key, "content-type": "application/json" },
    body: JSON.stringify({ text, model_id: MODEL, language_code: "ar", seed: SEED }),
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
  if (starts.length !== n) throw new Error(`alignment has ${starts.length} words, the text has ${n}`);
  return { starts, ends };
}

const BITRATES = { 1: [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], 2: [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160] };
const RATES = { 3: [44100, 48000, 32000], 2: [22050, 24000, 16000], 0: [11025, 12000, 8000] };

/** The audio frames of a Layer III mp3: [{ at, len, t }] with t = seconds at the frame's start. */
export function mp3Frames(buf) {
  let i = 0;
  if (buf.toString("latin1", 0, 3) === "ID3") i = 10 + ((buf[6] & 127) << 21 | (buf[7] & 127) << 14 | (buf[8] & 127) << 7 | (buf[9] & 127));
  const frames = [];
  let t = 0;
  while (i + 4 <= buf.length) {
    if (buf[i] !== 0xff || (buf[i + 1] & 0xe0) !== 0xe0) { i++; continue; }
    const ver = (buf[i + 1] >> 3) & 3, layer = (buf[i + 1] >> 1) & 3;
    const br = BITRATES[ver === 3 ? 1 : 2][buf[i + 2] >> 4], sr = (RATES[ver] || [])[(buf[i + 2] >> 2) & 3];
    if (layer !== 1 || !br || !sr) { i++; continue; }
    const samples = ver === 3 ? 1152 : 576;
    const len = Math.floor((samples / 8) * br * 1000 / sr) + ((buf[i + 2] >> 1) & 1);
    const body = buf.toString("latin1", i, Math.min(i + 48, buf.length));
    if (!(frames.length === 0 && /Xing|Info/.test(body))) { frames.push({ at: i, len, t }); t += samples / sr; }
    i += len;
  }
  return { frames, duration: t };
}

/** Cut an mp3 at the given seconds (moved to the nearest frame start). Returns [{ mp3, from }]. */
export function cutMp3(buf, cuts) {
  const { frames, duration } = mp3Frames(buf);
  const idx = [0, ...cuts.map((c) => frames.findIndex((f) => f.t >= c)), frames.length];
  return idx.slice(0, -1).map((a, k) => {
    const b = idx[k + 1];
    return { mp3: buf.subarray(frames[a].at, b < frames.length ? frames[b].at : frames[b - 1].at + frames[b - 1].len), from: frames[a].t, to: b < frames.length ? frames[b].t : duration };
  });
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
  const { lessons, pages } = loadPages();
  if (DRY) {
    pages.forEach((p, i) => { const w = wordsOf(p); console.log(`page ${i + 1}: ${w.length} words\n${w.join(" ")}\n`); });
    return;
  }
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) { console.error("ELEVENLABS_API_KEY is not set"); process.exit(2); }
  mkdirSync(OUT, { recursive: true });
  const file = join(OUT, "timings.json");
  const all = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : { pages: [] };
  all.voice = VOICE; all.model = MODEL; all.seed = SEED;
  const r2 = (x) => Math.round(x * 100) / 100;

  for (let l = 0; l < lessons.length; l++) {
    if (ONLY && !ONLY.includes(l + 1)) continue;
    const idx = Array.from({ length: lessons[l].n }, (_, k) => lessons[l].from + k);
    const words = idx.map((i) => wordsOf(pages[i]));
    // one take for the whole lesson; a blank line between pages gives a pause to cut in
    const res = await speak(words.map((w) => w.join(" ")).join("\n\n"), key);
    const al = res.alignment || res.normalized_alignment;
    if (!al) throw new Error(`lesson ${l + 1}: no alignment returned by model ${MODEL}`);
    const t = wordTimes(al, words.flat().length);
    const take = Buffer.from(res.audio_base64, "base64");
    // cut in the middle of the silence between one page's last word and the next page's first
    const firsts = []; let n = 0;
    for (const w of words) { firsts.push(n); n += w.length; }
    const cuts = firsts.slice(1).map((f) => (t.ends[f - 1] + t.starts[f]) / 2);
    const parts = cutMp3(take, cuts);
    console.log(`lesson ${l + 1}: one take of ${r2(t.ends.at(-1))}s, pauses between pages ${firsts.slice(1).map((f) => r2(t.starts[f] - t.ends[f - 1]) + "s").join(", ")}`);
    for (let k = 0; k < idx.length; k++) {
      const i = idx[k], a = firsts[k], b = a + words[k].length, { mp3, from, to } = parts[k];
      writeFileSync(join(OUT, `p${i + 1}.mp3`), mp3);
      all.pages[i] = {
        words: words[k],
        starts: t.starts.slice(a, b).map((x) => r2(Math.max(0, x - from))),
        ends: t.ends.slice(a, b).map((x) => r2(x - from)),
      };
      console.log(`page ${i + 1}: ${words[k].length} words, ${r2(to - from)}s, ${Math.round(mp3.length / 1024)} KB`);
      if (CHECK) {
        try {
          const heard = (await transcribe(mp3, key)).split(/\s+/).map(strip).filter(Boolean);
          const missing = words[k].filter((w) => !heard.includes(strip(w)));
          console.log(missing.length ? `  check: not heard as written: ${missing.join(" ، ")}` : "  check: every word heard");
          console.log(`  heard: ${heard.join(" ")}`);
        } catch (e) { console.log(`  check skipped: ${e.message}`); }
      }
    }
  }
  writeFileSync(file, JSON.stringify(all) + "\n");
  console.log(`wrote ${file}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main().catch((e) => { console.error(e.message); process.exit(1); });
