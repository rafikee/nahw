# The Sinbad story app

This is the app at **https://nahw.barada.dev/** since 2026-12-09, and the direction
the project is taking. The lesson-by-lesson app the rest of the repo describes is
at `/old` and on hold.

This file is the reference for what the story app is, how a lesson is put
together, and how a change reaches the site. It is refreshed whenever
`index.html` is re-copied from the design preview (see [Updating the site](#updating-the-site)).
If it disagrees with `index.html`, the HTML is right and this file is behind.

## Why it exists

The rule-by-rule app was clear but not engaging. By December 2026, 306 sessions
had opened it, about 90% left during onboarding, 4 finished a lesson and 3
subscribed. In September 2026 Rafik decided to stop building out the whole rule
book and teach grammar inside a story instead.

- **Audience:** kids aged 10 to 15, especially those growing up abroad. The
  first testers are adults and teachers.
- **Story:** Kamel Kilani's السندباد البحري (children's version, fully voweled),
  starting with voyage 1. Sinbad is the first book, not the product: the long
  view is a reader other books can be brought into.
- **Grammar:** every rule, definition and test shown to a learner comes from
  الدروس النحوية, the same book the old lessons were built from
  ([`source-content/`](../source-content/)). Nothing from outside it.
  Illustrations may use story words but explain the way the book explains.
- **No onboarding.** One welcome screen, one book title screen, then the story.

## What a reader sees

1. Welcome (two screens): what this is, then the book's title page.
2. Story pages. A few words are coloured; tapping one shows what kind of word
   it is with the book's definition. Hard words have a faint dotted underline;
   tapping one shows an Arabic meaning and an English one.
   «استمع» in the top bar reads the page aloud and lights up each word as it
   is spoken. Tapping a coloured or dotted word pauses the reading; turning
   the page stops it. While a page is being read a restart icon sits beside
   «استمع» and reads the page again from its first word. There is no starting
   from a tapped word: Rafik tried it and turned it down.
   The Home icon in the top bar (story and rule page) goes back to the
   welcome screen and page 1 in one tap.
3. After a lesson's last story page, the rule page («القاعدة»): the rule in one
   sentence, an example row from the story just read, then one tab per kind
   (definition, an illustration, three examples). It can also be opened at any
   time from the top bar.
4. After the last lesson's rule page, the outro: one open question, optional
   email and name, then a thank-you screen.

Live now: lesson 1 أنواع الكلمات (chapter ١ of voyage 1) and lesson 2 أقسام
الفعل (chapters ٢ and ٣). Three story pages each.

## How a lesson is built

**The rule** is the book's next section in order (volume 1 transcript:
[`source-content/vol1-009-038.md`](../source-content/vol1-009-038.md)). Next is
أقسام الاسم (المذكر والمؤنث). Each section is split into small "atoms"; a
lesson teaches the simple ones and the rest wait for a later lesson. What a
lesson says must be true, only incomplete. A clue is stated in one direction
only ("if you see ال it is a noun"), never the reverse.

**The scene** is the next Kilani chapters, about 150 words over 3 pages of 45
to 65 words. Short chapters are combined. Next unused chapter: (٤) حقيقة
الجزيرة. The voweling is proofread before use.

**Colour** shows the kinds the *current* lesson teaches the reader to tell
apart, in the story and on the rule page alike.

| Lesson | Kinds and colours |
|---|---|
| 1 | اسم blue `#0b78a6`, فعل orange-red `#cf4014`, حرف purple `#8a35b5` |
| 2 | ماضٍ dark wine `#7a0f24`, مضارع bright orange `#d9530c`, أمر magenta `#b5179e` |

- Colour only, no underline, no box. 4 to 6 coloured words a page, spread out,
  clear cases only.
- Sub-kinds must differ in both hue and darkness. Near shades of one hue do
  not separate in thin 22px story text. Judge colours on the story page at
  phone size, not on the rule page.
- Verbs stay warm, nouns cool. Never green, never amber or brown (they read as
  the brass buttons).
- A word the book's definition would mislead on stays uncoloured (lesson 2:
  verbs after لَمْ أَكَدْ, and كان and ظل).
- A word is coloured or glossed, never both. 3 to 5 glossed words a page.

**The tap card** on a coloured word is the kind's name as a heading, the word,
and the book's definition, the same text as the rule page tab. Keep the two in
sync.

**Flow.** The last story page's next button reads «القاعدة ←». The rule page
has a fixed «التالي ←» bar into the next lesson (the outro after the last one).
«السابق» on a lesson's first page goes to the previous lesson's last page. The
page counter is in words, «١ من ٣», per lesson.

**English.** Story cards for hard words always show English. The EN switch is
on the rule page only, and there English translates the rules, never
vocabulary. The first welcome screen keeps its small English lines; the book
title screen is all Arabic.

**Tashkeel.** The story, the rule text and headings are fully voweled.
Buttons, the page counter, form labels, and everything on the welcome and
outro screens are not, but they keep the marks a word needs to be read right
(shadda, tanween: يهمّنا، تودّ، شكرًا), like careful modern Arabic. Arrows on
buttons stay.

**Look.** Noto Naskh Arabic 22px, weight 500, line height 2.2, unjustified,
warm off-white page, brass (`#8f5d12`) for titles, labels and rules. Things
you tap are navy (`#12324d`, the logo's colour), flat and squared ("style B",
Rafik 2026-12-15, replacing thin brass outlined pills): the one main action
on a screen is a filled navy block, small actions are navy words on a brass
rule, icons are navy line icons. Forward buttons carry a drawn chevron; EN
is a filled navy chip. Navy never appears on a story word. The older brass
pill rules are still in the stylesheet above the "BUTTONS, style B" block,
which overrides them. Proper names
keep Kilani's «…» marks, drawn small and soft grey, with the name kept on one
line.

## Read aloud

One recording per story page, made once with ElevenLabs, never live. The voice
is "Celil" (`BrKeRgI6Ivb2zWjD6qte`, Rafik's pick, a Voice Library voice that
needs a paid ElevenLabs plan), model `eleven_v3`.

- [`scripts/sinbad-audio.mjs`](../scripts/sinbad-audio.mjs) reads the pages
  out of `index.html` and records **each lesson in one take** with a fixed
  seed, then cuts the take into pages in the silence between them. Pages
  recorded one request at a time each sounded a little different. It writes
  `public/sinbad/audio/pN.mp3` plus `timings.json` (word start and end
  seconds within each page's file). `--dry` prints the text without calling
  the API, `--lessons 2` redoes one lesson, `--seed N` tries another take,
  `--check` transcribes the result and lists words that were not heard as
  written. The check ignores vowel marks, so a person still has to listen.
- It needs `ELEVENLABS_API_KEY` in the environment. The key is in
  `.env.local` on the Mac mini and nowhere in the repo or the app. Cloud
  sessions cannot reach ElevenLabs; run it on the Mac mini.
- The text sent to the voice is the page's words without «», with Kilani's
  dashes turned into commas and a full stop after a quoted sentence. A word
  the voice gets wrong is given a replacement in the script's `SAY` table
  (one word in, one word out, so the word count never changes).
- `index.html` holds the word start times inline (`TIMES`, pasted from
  `timings.json`) and plays `AUDIO + 'pN.mp3'`. `markWords()` wraps every
  word in `span.rw`; words are counted the same way in the script and the
  page (a run of non-space characters with an Arabic letter).
- The story top bar is Home, «استمع», the restart icon (kept in the layout
  while hidden so the title does not move), the title centred, «القاعدة».
  It was measured to fit from 320 to 430 wide; recheck if anything is added.
- The word being read is marked by one box (`#rwbox`) placed behind it, not
  by a background on the word. A background inside a coloured or dotted word
  (a button) was cut off at the button's edge on iPhone.
- **When a story page's text changes or a page is added, regenerate that
  lesson's audio and paste the new `TIMES`**, or the highlight will drift. The
  preview artifact carries its own copies of the mp3 files under `audio/`.
  On the site `app/route.ts` adds a version to each mp3's address, taken from
  `timings.json`, so browsers fetch the new recording.

## The rule page, top to bottom

Rafik approved this shape on lesson 1 and it is the template for every lesson.

1. Top bar: Home icon, «القاعدة» in brass, the EN switch, «القصة» back to the
   story.
2. Title with a brass hairline, then the rule in one sentence with the key
   terms in their colours. No label above it.
3. «مثال من القصة»: one quiet tinted row, words from one sentence just read,
   each word's kind right under it.
4. Tabs, one kind at a time, a small English term under each tab name.
5. In a tab: «التعريف» in the book's wording, then an illustration block (the
   word large in its colour, one or two very short lines beside it, key terms
   bold), then «أمثلة», three story words in a soft tinted panel. Every tab
   needs an illustration; plain sentences alone feel lacking.
6. A form fact from the book gets its own small block (lesson 2: a مضارع
   starts with أ، ن، ي or ت), stated in the book's direction only.

House rules for it: nothing that only takes up space; no tiny labels; no «»
around ال or quoted words, highlight them instead; a sentence with parts is
broken into a box and short lines; standalone example words drop their end
vowel unless the vowel is the point; no vocabulary glosses here.

## Atom tracker

Which pieces of each book topic are taught, and which wait. Update it with
every lesson.

**A. أنواع الكلمات** (vol 1 p.9, vol 2 p.79, vol 3 p.166-167)

| | Atom | State |
|---|---|---|
| A1 | every word is one of three kinds | lesson 1 |
| A2 | فعل = حصول شيء وزمنه | lesson 1 |
| A3 | اسم = a word we name a person or thing with | lesson 1 |
| A4 | حرف = its meaning only shows with other words | lesson 1 |
| A5 | clue: ال or tanween means اسم | lesson 1 |
| A6 | nouns also cover qualities and ideas | waiting |
| A7 | هذا، ذلك، الذي and the pronouns are nouns | waiting |
| A8 | a word after من/على/في is a noun | waiting |
| A9 | other noun signs (النداء، الإضافة، الإسناد) | waiting |
| A10 | verb signs (قد، السين، سوف، لم، لن، endings) | waiting |
| A11 | حرف takes none of the signs | waiting |

**B. أقسام الفعل** (vol 1; deeper passes in vol 2 to 4 not yet read)

| | Atom | State |
|---|---|---|
| B1 | the verb splits into ماضٍ، مضارع، أمر | lesson 2 |
| B2 | الماضي = حصول شيء في زمن مضى | lesson 2 |
| B3 | المضارع = حصول شيء في الحال أو الاستقبال | lesson 2 (shown with the future only) |
| B4 | المضارع starts with أ، ن، ي or ت | lesson 2 (no ت example yet; first is تَرْعَى in chapter ٦) |
| B5 | الأمر = ما يطلب به حصول شيء | lesson 2 |
| B6 | المضارع for "now" on a clear story case | waiting (needs direct speech in the present) |
| B7 | present form, past meaning after لم | waiting, belongs with الجوازم |
| B8 | signs of each kind, بناء (vol 2 to 4) | not yet read |

**Next topics in book order:** C أقسام الاسم (المذكر والمؤنث), D المفرد
والمثنى والجمع, E أقسام الجمع, F الكلام (الجملة الفعلية والاسمية), G المبني
والمعرب.

The book teaches the word kinds three times, deeper each time: by meaning
(vol 1), by independence of meaning and time (vol 2), by signs (vol 3). A
first lesson uses the vol 1 form only. The full scan is
`source-content/nahw-full-book.pdf` on the Mac mini (not in git, image only);
[`source-content/page-map.json`](../source-content/page-map.json) maps every
page to its heading.

## How `index.html` is organised

One self-contained file: styles, markup and script.

- `PAGES` is one flat list of story pages. `LES = [{from, n}]` says which
  pages belong to which lesson. `HEAD` maps a page index to its chapter number
  and title.
- `W(text, kind, prefix)` is a coloured word. Kinds: `ism` `fil` `harf`
  (lesson 1), `madi` `mud` `amr` (lesson 2). A prefix (وَ or لِ) stays ink
  coloured inside the same button so it never wraps away from its word.
- `G(text, arabic, english)` is a glossed word. `BR` is a paragraph gap.
- Names are typed as «…» inside plain strings; `renderStory()` styles them.
- Each kind needs an entry in `COL`, `KV` (card heading), `DEF` (definition,
  Arabic and English), `ENK`, and its CSS classes (the "colour rule" block in
  the stylesheet). `PAUSE` lists words shown without their end vowel.
- Rule pages are `.rule[data-l="N"]` inside `#rbody`. `openRule()` decides
  whether the next bar shows.
- To add a lesson: append pages, add a `LES` entry and `HEAD` entries, add the
  next `.rule[data-l]`, and add the new kinds with their CSS.

## Updating the site

`index.html` is designed in a Claude artifact (the "preview") and copied here
**unchanged**. Rafik reviews and comments on the preview; the site does not
follow it automatically.

- Preview: https://claude.ai/artifact/WTcvBTz34nbsDUq92pTgi1 (private to Rafik).
- To ship a preview change: save the preview's current `index.html` over
  [`sinbad/index.html`](./index.html), commit, and merge to `main`. A push to
  `main` is the deploy ([`CLAUDE.md`](../CLAUDE.md)). Only when Rafik asks.
- Remove any preview-only line first (for example one that opens the page on a
  particular screen for review).
- Do not hand-edit site wiring into `index.html`. Everything the live site
  adds is done in [`app/route.ts`](../app/route.ts): the title, description
  and icons, the logo path (`/sinbad/nahw-mark.png`), the audio folder
  (`/sinbad/audio/`), and the `/sinbad/live.js` script. If the copy no longer has the markers that route
  patches, the build fails rather than shipping a broken page.
- Check the result on a phone-sized screen (390x844) before calling it done.

## What the site records

[`public/sinbad/live.js`](../public/sinbad/live.js) watches the page and posts
to two endpoints. It never changes or blocks the page.

| Endpoint | Table | What |
|---|---|---|
| `POST /api/sinbad/event` | `sinbad_events` | `open`, `start` (left the welcome screen), `page` N, `rule` N, `outro` (reached the form), `listen` N (pressed «استمع» on page N), one row each per session |
| `POST /api/sinbad/feedback` | `sinbad_feedback` | the outro form: comment, email, name. An email also joins `subscribers` with source `sinbad_outro` |

The session id is an anonymous UUID in `localStorage["nahw-sinbad-session"]`.
These tables are separate from the lesson app's (`events`, `feedback`), so the
old numbers stay comparable.

Each saved outro submission also pushes a notice to Rafik's phone through ntfy
([`lib/notify.ts`](../lib/notify.ts)): the comment and the name, never the
email address, because ntfy's public server is readable by anyone who knows the
topic. The topic URL is the `NTFY_URL` env var in Coolify; unset, nothing is
sent. The honeypot and rejected submissions send nothing.

`scripts/prod-stats.sh` prints the reader funnel
and outro counts. One test row in `sinbad_events` has session id
`deploy-check-20261209`; leave it out of any count.

## Where the rest is kept

- **Rafik's direction and parked ideas:** the note "Nahw" at notes.barada.dev
  (its "Backlog / Future thoughts" section).
- **Design decisions still in motion, and Rafik's working preferences:** the
  nahw project's memory on claude.ai. This file is the settled part.
- **Deploying, the Pi, backups:** [`CLAUDE.md`](../CLAUDE.md) here and the
  runbooks in `~/dev` on the Mac mini.
