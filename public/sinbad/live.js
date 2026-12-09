/* Live-site wiring for the Sinbad story page (added by app/route.ts, absent from the design preview).
   Saves the outro form and records how far a reader gets. Never blocks or changes the page. */
(function () {
  var $ = function (id) { return document.getElementById(id); };

  function session() {
    try {
      var id = localStorage.getItem("nahw-sinbad-session");
      if (!id) { id = crypto.randomUUID(); localStorage.setItem("nahw-sinbad-session", id); }
      return id;
    } catch (e) { return "anon"; }
  }

  function post(url, body) {
    try {
      return fetch(url, {
        method: "POST", keepalive: true,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      }).catch(function () {});
    } catch (e) { return Promise.resolve(); }
  }

  var seen = {};
  function track(kind, context, once) {
    var key = kind + "|" + (context || "");
    if (once && seen[key]) return;
    seen[key] = 1;
    post("/api/sinbad/event", { kind: kind, session_id: session(), context_id: context, website: "" });
  }

  function has(id, cls) { var e = $(id); return !!e && e.classList.contains(cls); }
  function watch(id, fn) {
    var e = $(id); if (!e) return;
    new MutationObserver(fn).observe(e, { attributes: true, attributeFilter: ["class"] });
  }
  /* `cur` and `les` are the story script's own page index and lesson index. */
  function pageNo() { try { return String(cur + 1); } catch (e) { return ""; } }
  function lessonNo() { try { return String(les() + 1); } catch (e) { return ""; } }

  track("open");

  /* welcome dismissed = reading started; from then on each story page shown is recorded once */
  var started = false;
  function start() { if (started || has("welcome", "on")) return; started = true; track("start"); track("page", pageNo(), true); }
  watch("welcome", start); start();
  var story = $("story");
  if (story) new MutationObserver(function () { if (started) track("page", pageNo(), true); }).observe(story, { childList: true });

  /* read aloud: the first press of «استمع» on each page */
  var listenBtn = $("listenBtn");
  if (listenBtn) listenBtn.addEventListener("click", function () { track("listen", pageNo(), true); });

  watch("full", function () { if (has("full", "on")) track("rule", lessonNo(), true); });

  /* outro: reached, then sent. The page's own script validates and flips to the thank-you state; we save at that moment. */
  var wasSent = false;
  watch("outro", function () {
    if (has("outro", "on")) track("outro", "", true);
    var sent = has("outro", "sent");
    if (sent && !wasSent) {
      post("/api/sinbad/feedback", {
        comment: ($("oMsg") || {}).value || "",
        email: ($("oMail") || {}).value || "",
        name: ($("oName") || {}).value || "",
        session_id: session(),
        website: "",
      });
    }
    wasSent = sent;
  });
})();
