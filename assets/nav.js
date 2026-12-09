/* Shared nav, quiz engine and offline search.
   No external requests: the search corpus is a plain JS file, so this works
   from file:// as well as from a server. */
(function () {
  /* Every href below is relative to the repository root. A page tells us where
     it sits with data-root ("" at the root, "../" one level down) and data-page
     (its own root-relative path), so links resolve from any depth and the active
     nav item is an exact match rather than a basename guess. */
  var BODY = document.body;
  var ROOT = (BODY && BODY.getAttribute("data-root")) || "";
  var HERE = (BODY && BODY.getAttribute("data-page")) || "index.html";

  var PAGES = [
    { href: "index.html", label: "Start" },
    { href: "lessons/00-from-scratch.html", label: "From scratch" },
    { href: "lessons/01-foundations.html", label: "Foundations" },
    { href: "lessons/02-routing.html", label: "Routing" },
    { href: "lessons/03-dns.html", label: "Route 53" },
    { href: "lessons/04-containers.html", label: "ECS & ECR" },
    { href: "lessons/05-terraform.html", label: "Terraform" },
    { href: "lessons/06-simulator.html", label: "Simulator" },
    { href: "lessons/07-recap.html", label: "Recap" }
  ];

  /* Reference material: everything that is looked up, not read in order. */
  var MORE = [
    { href: "reference/diagnostics.html", label: "Error diagnostics" },
    { href: "reference/secrets.html", label: "Secrets & runtime config" },
    { href: "reference/deploy.html", label: "Deploy safety" },
    { href: "reference/data.html", label: "Data tier" },
    { href: "reference/variables.html", label: "envrc → resources" }
  ];

  var STORE_KEY = "afg.v2.";

  var THEME_KEY = "afg.theme";

  function themeLabel(btn) {
    var dark = document.documentElement.getAttribute("data-theme") === "dark";
    btn.textContent = dark ? "Light" : "Dark";
    btn.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
  }

  function readDone() {
    var out = {};
    try {
      var raw = JSON.parse(localStorage.getItem("afg.course.v1") || "{}");
      (raw.done || []).forEach(function (k) { out[k] = true; });
    } catch (e) { /* ignore */ }
    return out;
  }

  function barLink(href, label, match) {
    var on = HERE === href || (match && HERE.indexOf(match) === 0);
    return '<a class="bar-link' + (on ? " is-on" : "") + '" href="' + ROOT + href + '">' + label + "</a>";
  }

  function renderBar() {
    var mac = /Mac|iPhone|iPad/.test(navigator.platform || "");
    var key = mac ? "⌘K" : "Ctrl K";
    return '<div class="bar-in">' +
      '<a class="bar-brand-mini" href="' + ROOT + 'index.html">AWS <b>Field Guide</b></a>' +
      '<nav class="bar-links" aria-label="Primary">' +
      barLink("index.html", "Course") +
      barLink("lessons/06-simulator.html", "Simulator") +
      barLink("reference/diagnostics.html", "Reference", "reference/") +
      "</nav>" +
      '<div class="bar-tools">' +
      '<button class="search-btn" type="button" aria-label="Search the guide">Search <kbd>' + key + '</kbd></button>' +
      '<button class="theme-btn" type="button" id="theme-toggle"></button>' +
      "</div></div>";
  }

  var I_FOLDER = '<svg class="ic-folder" viewBox="0 0 16 14" aria-hidden="true"><path d="M1 3.4c0-.8.7-1.4 1.4-1.4h3.2c.4 0 .7.2 1 .5l1.1 1.3h6.9c.8 0 1.4.6 1.4 1.4v6.4c0 .8-.6 1.4-1.4 1.4H2.4c-.8 0-1.4-.6-1.4-1.4V3.4Z" fill="currentColor"/></svg>';
  var I_PAGE = '<svg class="ic-page" viewBox="0 0 12 14" aria-hidden="true"><path d="M2.2 1.4h4.6l3 3v8.2H2.2z" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/><path d="M6.8 1.4v3h3" fill="none" stroke="currentColor" stroke-width="1.2"/></svg>';
  var I_COURSE = '<svg class="ic-folder ic-course" viewBox="0 0 16 14" aria-hidden="true"><path d="M1 3.4c0-.8.7-1.4 1.4-1.4h3.2c.4 0 .7.2 1 .5l1.1 1.3h6.9c.8 0 1.4.6 1.4 1.4v6.4c0 .8-.6 1.4-1.4 1.4H2.4c-.8 0-1.4-.6-1.4-1.4V3.4Z" fill="currentColor"/></svg>';
  var I_LOGO = '<svg class="brand-mark" viewBox="0 0 18 18" aria-hidden="true">' +
    '<rect x="2" y="2" width="14" height="5.4" rx="1.4" class="bm-top"/>' +
    '<rect x="2" y="9.6" width="6.2" height="6.2" rx="1.4" class="bm-left"/>' +
    '<rect x="9.8" y="9.6" width="6.2" height="6.2" rx="1.4" class="bm-right"/></svg>';

  function renderSide(course, done) {
    var total = 0, doneCount = 0;
    if (course) {
      course.units.forEach(function (u) {
        u.steps.forEach(function (st) {
          total++;
          if (done[u.id + "#" + st.id]) doneCount++;
        });
      });
    }
    var pct = total ? Math.round((doneCount / total) * 100) : 0;

    var nextHref = "";
    if (course) {
      outer:
      for (var ui = 0; ui < course.units.length; ui++) {
        var uu = course.units[ui];
        for (var si = 0; si < uu.steps.length; si++) {
          if (!done[uu.id + "#" + uu.steps[si].id]) {
            nextHref = ROOT + uu.page + "#" + uu.steps[si].id;
            break outer;
          }
        }
      }
    }

    var html = '<a class="side-brand" href="' + ROOT + 'index.html">' + I_LOGO +
      '<span class="side-brand-name">AWS <b>Field Guide</b></span></a>';

    html += '<div class="side-course">' + I_COURSE +
      '<span class="side-course-label">Course</span>' +
      '<span class="side-count">' + total + " steps</span></div>";

    html += '<nav class="side-units" aria-label="Course">';
    if (course) {
      course.units.forEach(function (u, ui) {
        var isCurrent = u.page === HERE;
        var udone = 0;
        u.steps.forEach(function (st) { if (done[u.id + "#" + st.id]) udone++; });
        html += '<details class="side-unit' + (isCurrent ? " is-current" : "") + '"' + (isCurrent ? " open" : "") + ">" +
          '<summary><span class="su-chev" aria-hidden="true"></span>' +
          '<span class="side-icon u' + (ui + 1) + '" aria-hidden="true">' + I_FOLDER + "</span>" +
          '<span class="su-t"><b class="su-n">' + (ui < 9 ? "0" : "") + (ui + 1) + ".</b> " +
          esc(String(u.label).replace(/^Unit \d+ · /, "")) + "</span>" +
          '<span class="su-c">' + udone + "/" + u.steps.length + "</span></summary>";
        html += '<ol class="side-steps">';
        u.steps.forEach(function (st, si) {
          var k = u.id + "#" + st.id;
          var active = u.page === HERE && (location.hash ? location.hash === "#" + st.id : si === 0);
          html += '<li><a class="side-step' + (done[k] ? " is-done" : "") + (active ? " is-active" : "") +
            '" data-key="' + esc(k) + '" href="' + ROOT + u.page + "#" + st.id + '">' +
            I_PAGE + "<span>" + esc(st.title) + "</span></a></li>";
        });
        html += "</ol></details>";
      });
    }
    html += "</nav>";

    html += '<div class="side-foot">' +
      '<a class="side-progress-card" href="' + (nextHref || (ROOT + "index.html#the-course")) + '">' +
      '<span class="spc-top"><span class="eyebrow">Progress</span>' +
      '<span class="spc-count">' + doneCount + " / " + total + '</span>' +
      '<span class="spc-arrow" aria-hidden="true">›</span></span>' +
      '<span class="spc-bar" role="img" aria-label="' + doneCount + " of " + total + ' steps done">' +
      '<i style="width:' + pct + '%"></i></span></a>' +
      '<details class="side-ref"><summary>Reference<span class="su-chev" aria-hidden="true"></span></summary><div>';
    MORE.forEach(function (p) {
      html += '<a' + (p.href === HERE ? ' class="is-active"' : "") + ' href="' + ROOT + p.href + '">' + p.label + "</a>";
    });
    html += "</div></details></div>";
    return html;
  }

  /* The sidebar follows the reader: one active lesson at a time. */
  function setSideActive(k) {
    var links = document.querySelectorAll(".side-step");
    for (var i = 0; i < links.length; i++) {
      links[i].classList.toggle("is-active", links[i].getAttribute("data-key") === k);
    }
    var li = document.querySelector('.side-step[data-key="' + k + '"]');
    var unit = li && li.closest(".side-unit");
    if (unit && !unit.open) unit.open = true;
  }

  function buildNav() {
    var host = document.getElementById("site-nav");
    if (!host) return;
    var course = window.COURSE || null;
    var done = readDone();

    host.innerHTML = renderBar();

    var side = document.getElementById("side-nav");
    if (!side) {
      side = document.createElement("aside");
      side.id = "side-nav";
      side.className = "side";
      side.setAttribute("aria-label", "Lesson list");
      var header = host.closest("header") || host;
      header.insertAdjacentElement("afterend", side);
    }
    side.innerHTML = renderSide(course, done);

    var tbtn = host.querySelector("#theme-toggle");
    themeLabel(tbtn);
    tbtn.addEventListener("click", function () {
      var next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      try { localStorage.setItem(THEME_KEY, next); } catch (e) { /* private mode */ }
      themeLabel(tbtn);
    });

    host.querySelector(".search-btn").addEventListener("click", openSearch);

    document.addEventListener("afg:step", function (e) {
      if (e.detail && e.detail.key) setSideActive(e.detail.key);
    });
    side.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest(".side-step");
      if (a) setSideActive(a.getAttribute("data-key"));
    });
    window.addEventListener("hashchange", function () {
      var el = document.querySelector('.side-step.is-active');
      var link = document.querySelector('.side-step[href$="' + location.hash + '"]');
      if (link) setSideActive(link.getAttribute("data-key"));
      else if (el) el.classList.remove("is-active");
    });
    document.addEventListener("keydown", function (e) {
      var typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target.tagName || "").toUpperCase());
      if ((e.metaKey || e.ctrlKey) && String(e.key).toLowerCase() === "k") {
        e.preventDefault(); openSearch();
      } else if (e.key === "/" && !typing) {
        e.preventDefault(); openSearch();
      }
    });
  }

  /* ------------------------------------------------------------ page polish */
  /* Small, honest enhancements: heading anchors, copy buttons, reading bar. */

  function addAnchors() {
    var hs = document.querySelectorAll("main h2[id], main h3[id]");
    for (var i = 0; i < hs.length; i++) {
      if (hs[i].querySelector(".h-anchor")) continue;
      var a = document.createElement("a");
      a.className = "h-anchor";
      a.href = "#" + hs[i].id;
      a.setAttribute("aria-label", "Link to this section");
      a.textContent = "#";
      hs[i].appendChild(a);
    }
  }

  function addCopy() {
    var pres = document.querySelectorAll("main pre");
    for (var i = 0; i < pres.length; i++) {
      (function (pre) {
        if (pre.querySelector(".copy-btn")) return;
        var b = document.createElement("button");
        b.type = "button";
        b.className = "copy-btn";
        b.textContent = "Copy";
        b.addEventListener("click", function () {
          var text = pre.textContent;
          function done() {
            b.textContent = "Copied";
            b.classList.add("is-done");
            setTimeout(function () { b.textContent = "Copy"; b.classList.remove("is-done"); }, 1400);
          }
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(done, function () { legacy(text, done); });
          } else {
            legacy(text, done);
          }
        });
        pre.classList.add("has-copy");
        pre.appendChild(b);
      })(pres[i]);
    }
  }

  function legacy(text, done) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); done(); } catch (e) { /* nothing to do */ }
    document.body.removeChild(ta);
  }

  function readingBar() {
    var bar = document.querySelector(".read-bar");
    if (!bar) {
      bar = document.createElement("div");
      bar.className = "read-bar";
      bar.setAttribute("aria-hidden", "true");
      document.body.appendChild(bar);
    }
    function tick() {
      var h = document.documentElement;
      var max = h.scrollHeight - h.clientHeight;
      bar.style.width = (max > 0 ? (h.scrollTop / max) * 100 : 0) + "%";
    }
    window.addEventListener("scroll", tick, { passive: true });
    tick();
  }

  /* ------------------------------------------------------------------ quiz */
  /* Markup: .card.quiz[data-answer="n"] > p.q, .opts > button…, p.explain
     Behaviour: wrong answers can be retried; a correct answer locks the card.
     Progress is per page in localStorage, so a reload keeps what you solved. */

  var announcer;

  function announce(msg) {
    if (!announcer) {
      announcer = document.createElement("p");
      announcer.className = "sr-only";
      announcer.setAttribute("role", "status");
      announcer.setAttribute("aria-live", "polite");
      document.body.appendChild(announcer);
    }
    announcer.textContent = msg;
  }

  function store() {
    try {
      return JSON.parse(localStorage.getItem(STORE_KEY + HERE) || "{}");
    } catch (e) {
      return {};
    }
  }

  function save(obj) {
    try { localStorage.setItem(STORE_KEY + HERE, JSON.stringify(obj)); } catch (e) {}
  }

  function wireQuizzes() {
    var quizzes = Array.prototype.slice.call(document.querySelectorAll(".quiz"));
    if (!quizzes.length) return;

    var saved = store();
    var bar = document.createElement("div");
    bar.className = "quiz-score";
    bar.innerHTML = '<span class="label"></span><span class="bar"><i></i></span>' +
                    '<button type="button" class="reset">reset</button>';
    quizzes[0].parentNode.insertBefore(bar, quizzes[0]);

    function progress() {
      var done = quizzes.filter(function (q) { return q.getAttribute("data-done") === "1"; });
      var first = done.filter(function (q) { return q.getAttribute("data-first") === "1"; });
      return { done: done.length, first: first.length, total: quizzes.length };
    }

    function paint() {
      var p = progress();
      var pct = p.total ? Math.round((p.done / p.total) * 100) : 0;
      bar.querySelector(".label").textContent =
        p.done + " of " + p.total + " solved" +
        (p.done ? " · " + p.first + " first try" : "");
      bar.querySelector("i").style.width = pct + "%";
      save({
        done: quizzes.map(function (q) { return q.getAttribute("data-done") === "1" ? 1 : 0; }),
        first: quizzes.map(function (q) { return q.getAttribute("data-first") === "1" ? 1 : 0; })
      });
    }

    quizzes.forEach(function (quiz, qi) {
      var answer = parseInt(quiz.getAttribute("data-answer"), 10);
      var buttons = quiz.querySelectorAll(".opts button");
      var explain = quiz.querySelector(".explain");
      var attempted = false;

      function lock() {
        quiz.setAttribute("data-done", "1");
        for (var k = 0; k < buttons.length; k++) {
          buttons[k].disabled = true;
          if (k === answer) buttons[k].classList.add("correct");
        }
        if (explain) explain.classList.add("show");
      }

      for (var b = 0; b < buttons.length; b++) {
        (function (btn, idx) {
          btn.addEventListener("click", function () {
            if (quiz.getAttribute("data-done") === "1") return;
            if (idx === answer) {
              if (!attempted) quiz.setAttribute("data-first", "1");
              lock();
              announce("Correct. " + (explain ? explain.textContent.trim() : ""));
            } else {
              attempted = true;
              btn.classList.add("wrong");
              btn.disabled = true;
              if (explain) explain.classList.add("show");
              announce("Not this one. Read the explanation, then try another answer.");
            }
            paint();
          });
        })(buttons[b], b);
      }

      /* restore a solved card */
      if (saved.done && saved.done[qi] === 1) {
        lock();
        if (saved.first && saved.first[qi] === 1) quiz.setAttribute("data-first", "1");
      }
    });

    bar.querySelector(".reset").addEventListener("click", function () {
      try { localStorage.removeItem(STORE_KEY + HERE); } catch (e) {}
      location.reload();
    });

    paint();
  }

  /* ---------------------------------------------------------------- search */

  var modal = null, corpus = null, loading = false, loadFailed = false,
      waiting = null, selection = 0, resultsEl, inputEl, opener = null;

  function drain() {
    var fns = waiting || [];
    waiting = null;
    for (var i = 0; i < fns.length; i++) fns[i]();
  }

  /* A failed load must not be cached: [] is truthy, so caching the failure would
     disable search for the rest of the session with no way back. Retry next open. */
  function loadCorpus(cb) {
    if (corpus && corpus.length) return cb();
    waiting = waiting || [];
    waiting.push(cb);
    if (loading) return;

    loading = true;
    var s = document.createElement("script");
    s.src = ROOT + "assets/search-data.js";
    s.onload = function () {
      corpus = window.AFG_SEARCH || null;
      loading = false;
      loadFailed = !corpus || !corpus.length;
      drain();
    };
    s.onerror = function () {
      corpus = null;
      loading = false;
      loadFailed = true;
      drain();
    };
    document.head.appendChild(s);
  }

  function buildModal() {
    modal = document.createElement("div");
    modal.className = "search-modal";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.innerHTML =
      '<div class="search-panel">' +
      '<input class="search-input" type="search" placeholder="Search lessons, errors, terms…" ' +
      'aria-label="Search the guide" autocomplete="off" spellcheck="false">' +
      '<div class="search-results"></div></div>';
    document.body.appendChild(modal);
    inputEl = modal.querySelector(".search-input");
    resultsEl = modal.querySelector(".search-results");

    modal.addEventListener("click", function (e) {
      if (e.target === modal) closeSearch();
    });
    inputEl.addEventListener("input", function () { selection = 0; render(inputEl.value); });
    modal.addEventListener("keydown", function (e) {
      if (e.key !== "Tab") return;
      var f = [inputEl].concat(Array.prototype.slice.call(resultsEl.querySelectorAll("a")));
      if (!f.length) return;
      var i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    });
    inputEl.addEventListener("keydown", function (e) {
      var rows = resultsEl.querySelectorAll("a");
      if (e.key === "ArrowDown") { e.preventDefault(); selection = Math.min(selection + 1, rows.length - 1); mark(rows); }
      else if (e.key === "ArrowUp") { e.preventDefault(); selection = Math.max(selection - 1, 0); mark(rows); }
      else if (e.key === "Enter" && rows[selection]) { e.preventDefault(); location.href = rows[selection].getAttribute("href"); }
      else if (e.key === "Escape") { closeSearch(); }
    });
  }

  function mark(rows) {
    for (var i = 0; i < rows.length; i++) rows[i].classList.toggle("sel", i === selection);
    if (rows[selection]) rows[selection].scrollIntoView({ block: "nearest" });
  }

  function search(query) {
    if (!corpus) return [];
    var terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length) {
      /* empty query: one entry per page, so the panel is a table of contents */
      var seen = {}, first = [];
      for (var i = 0; i < corpus.length; i++) {
        if (!seen[corpus[i].p]) { seen[corpus[i].p] = 1; first.push(corpus[i]); }
      }
      return first;
    }
    var scored = [];
    for (var i = 0; i < corpus.length; i++) {
      var item = corpus[i];
      var hay = (item.h + " " + item.t + " " + item.p).toLowerCase();
      var score = 0, ok = true;
      for (var t = 0; t < terms.length; t++) {
        var at = hay.indexOf(terms[t]);
        if (at === -1) { ok = false; break; }
        score += (item.h.toLowerCase().indexOf(terms[t]) !== -1) ? 12 : 2;
      }
      if (!ok) continue;
      score -= Math.min(8, Math.floor(hay.length / 400));
      scored.push([score, item]);
    }
    scored.sort(function (a, b) { return b[0] - a[0]; });
    return scored.slice(0, 20).map(function (x) { return x[1]; });
  }

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  function render(query) {
    if (!corpus) {
      resultsEl.innerHTML = '<div class="none">Search could not load <code>assets/search-data.js</code>.' +
        ' Reload the page — or, if the file is missing, run <code>python3 tools/build_search_index.py</code>.</div>';
      return;
    }
    var hits = search(query);
    if (!hits.length) {
      resultsEl.innerHTML = '<div class="none">No match. Try a term from a table, an error string, or a file name like <code>sg.tf</code>.</div>';
      return;
    }
    var html = "";
    for (var i = 0; i < hits.length; i++) {
      var h = hits[i];
      html += '<a href="' + esc(ROOT + h.p) + "#" + esc(h.id) + '"' + (i === 0 ? ' class="sel"' : "") + ">" +
              '<span class="where">' + esc(h.title) + "</span>" +
              esc(h.h) + '<span class="snip">' + esc(h.s) + "</span></a>";
    }
    resultsEl.innerHTML = html;
    selection = 0;
  }

  function openSearch() {
    if (!modal) buildModal();
    opener = document.activeElement;
    loadCorpus(function () {
      modal.classList.add("open");
      inputEl.value = "";
      render("");
      inputEl.focus();
    });
  }

  function closeSearch() {
    if (!modal || !modal.classList.contains("open")) return;
    modal.classList.remove("open");
    if (opener && opener.focus) opener.focus();
    opener = null;
  }

  document.addEventListener("DOMContentLoaded", function () {
    buildNav();
    addAnchors();
    addCopy();
    readingBar();
    wireQuizzes();
    /* deep link: page#search opens the search panel (and is testable) */
    if (location.hash === "#search") openSearch();
  });
})();
