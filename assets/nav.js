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
    { href: "lessons/fund-01-wire.html", label: "The wire" },
    { href: "lessons/fund-02-dns.html", label: "DNS" },
    { href: "lessons/fund-03-packets.html", label: "Packets" },
    { href: "lessons/fund-04-tcp.html", label: "TCP" },
    { href: "lessons/fund-05-tls.html", label: "TLS" },
    { href: "lessons/fund-06-http.html", label: "HTTP" },
    { href: "lessons/fund-07-linux.html", label: "Linux" },
    { href: "lessons/fund-08-queues.html", label: "Queues" },
    { href: "lessons/fund-09-debug.html", label: "Debugging" },
    { href: "lessons/00-from-scratch.html", label: "From scratch" },
    { href: "lessons/01-foundations.html", label: "Foundations" },
    { href: "lessons/02-routing.html", label: "Routing" },
    { href: "lessons/03-dns.html", label: "Route 53" },
    { href: "lessons/04-containers.html", label: "ECS & ECR" },
    { href: "lessons/05-terraform.html", label: "Terraform" },
    { href: "lessons/06-simulator.html", label: "Playground" },
    { href: "lessons/08-estate.html", label: "The rest" },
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

  var SUN = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  var MOON = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/></svg>';

  function themeLabel(btn) {
    var dark = document.documentElement.getAttribute("data-theme") === "dark";
    btn.innerHTML = dark ? SUN : MOON;
    var label = dark ? "Switch to light theme" : "Switch to dark theme";
    btn.setAttribute("aria-label", label);
    btn.setAttribute("title", label);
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
      '<a class="brand" href="' + ROOT + 'index.html"><span class="brand-mark" aria-hidden="true"></span>' +
      '<span class="brand__name">AWS <span>Field Guide</span></span></a>' +
      '<nav class="bar-links" aria-label="Primary">' +
      barLink("index.html", "Course") +
      barLink("lessons/06-simulator.html", "Playground") +
      barLink("reference/diagnostics.html", "Reference", "reference/") +
      "</nav>" +
      '<div class="bar-tools">' +
      '<button class="search-btn" type="button" aria-label="Search the guide">Search <kbd>' + key + '</kbd></button>' +
      '<button class="theme-btn" type="button" id="theme-toggle"></button>' +
      "</div></div>";
  }

  var FOLDER = '<svg class="folder" width="20" height="16" viewBox="0 0 20 16" aria-hidden="true"><path d="M1 3a2 2 0 0 1 2-2h4.3l2 2.2H17a2 2 0 0 1 2 2V13a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2Z"/><path class="folder__lip" d="M1 6.6h18"/></svg>';
  var CHEV = '<svg class="mod__chev" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>';
  var FILE = '<svg class="lesson__mark" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z"/><path d="M14 3v5h5"/></svg>';
  var CHECK = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true"><path d="m4 12 5 5L20 6"/></svg>';

  var FOLDER_COLOURS = ["sand", "green", "violet", "orange", "blue", "teal", "rose", "olive", "slate"];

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

    var html = '<div class="tree-root">' +
      '<svg width="22" height="18" viewBox="0 0 20 16" aria-hidden="true"><path d="M1 3a2 2 0 0 1 2-2h4.3l2 2.2H17a2 2 0 0 1 2 2V13a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2Z" fill="currentColor"/></svg>' +
      "<span>Course</span><span class=\"tree-root__meta\">" + total + " steps</span></div>";

    html += '<nav class="course" aria-label="Course">';
    if (course) {
      var lastPart = null, groupOpen = false, collapsed = readParts();
      course.units.forEach(function (u, ui) {
        var open = u.page === HERE;
        if (u.part && u.part !== lastPart) {
          if (groupOpen) html += "</div></div></div>";
          lastPart = u.part;
          var shut = !!collapsed[u.part] && !open;
          html += '<div class="side-group' + (shut ? " is-collapsed" : "") + '" data-part="' + esc(u.part) + '">' +
            '<button class="side-part" type="button" aria-expanded="' + (shut ? "false" : "true") + '">' +
            "<span>" + (u.part === "I" ? "Part I · The fundamentals" : "Part II · The AWS guide") + "</span>" +
            '<svg class="side-part__chev" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>' +
            '</button><div class="side-group__body"><div class="side-group__clip">';
          groupOpen = true;
        }
        var udone = 0;
        u.steps.forEach(function (st) { if (done[u.id + "#" + st.id]) udone++; });
        html += '<section class="mod' + (open ? " is-open" : "") + '" data-mod="' + esc(u.id) + '">' +
          '<button class="mod__head" type="button" aria-expanded="' + (open ? "true" : "false") + '">' +
          CHEV +
          FOLDER.replace('class="folder"', 'class="folder folder--' + FOLDER_COLOURS[ui % FOLDER_COLOURS.length] + '"') +
          '<span class="mod__title">' + (ui < 9 ? "0" : "") + (ui + 1) + ". " +
          esc(String(u.label).replace(/^Unit \d+ · /, "")) + "</span>" +
          '<span class="mod__count">' + udone + "/" + u.steps.length + "</span></button>" +
          '<div class="mod__body"><div class="mod__clip"><ul class="mod__lessons">';
        u.steps.forEach(function (st, si) {
          var k = u.id + "#" + st.id;
          var active = u.page === HERE && (location.hash ? location.hash === "#" + st.id : si === 0);
          var isDone = !!done[k];
          html += '<li class="lesson' + (active ? " is-current" : "") + (isDone ? " is-done" : "") +
            '" data-key="' + esc(k) + '"><a href="' + ROOT + u.page + "#" + st.id + '">' +
            '<span class="lesson__markbox">' + FILE + "</span>" +
            '<span class="lesson__title">' + esc(st.title) + "</span></a></li>";
        });
        html += "</ul></div></div></section>";
      });
      if (groupOpen) html += "</div></div></div>";
    }
    html += "</nav>";

    html += '<section class="card progress" id="progress">' +
      '<button class="progress__head" type="button" aria-expanded="false" aria-controls="progress-body">' +
      '<span class="eyebrow">Progress</span><span class="progress__pct">' + pct + "%</span>" +
      '<svg class="progress__chev" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg></button>' +
      '<div class="progress__body" id="progress-body"><div class="progress__clip">' +
      '<div class="bar"><span style="width:' + pct + '%"></span></div><ul class="progress__list">';
    if (course) {
      course.units.forEach(function (u) {
        var udone = 0;
        u.steps.forEach(function (st) { if (done[u.id + "#" + st.id]) udone++; });
        var state = udone === 0 ? "" : (udone === u.steps.length ? " is-on" : " is-part");
        html += "<li><span class=\"check" + state + "\">" + CHECK + "</span>" +
          '<span class="progress__label">' + esc(String(u.label).replace(/^Unit \d+ · /, "")) + "</span>" +
          '<span class="progress__count">' + udone + "/" + u.steps.length + "</span></li>";
      });
    }
    html += "</ul></div></div></section>";

    html += '<div class="side-foot"><details class="side-ref"><summary>Reference</summary><div>';
    MORE.forEach(function (p2) {
      html += '<a' + (p2.href === HERE ? ' class="is-active"' : "") + ' href="' + ROOT + p2.href + '">' + p2.label + "</a>";
    });
    html += "</div></details></div>";
    return html;
  }

  /* The sidebar follows the reader: one active lesson at a time. */
  function setSideActive(k) {
    var items = document.querySelectorAll(".lesson");
    for (var i = 0; i < items.length; i++) {
      items[i].classList.toggle("is-current", items[i].getAttribute("data-key") === k);
    }
    var li = document.querySelector('.lesson[data-key="' + k + '"]');
    var mod = li && li.closest(".mod");
    if (mod && !mod.classList.contains("is-open")) {
      mod.classList.add("is-open");
      var head = mod.querySelector(".mod__head");
      if (head) head.setAttribute("aria-expanded", "true");
    }
  }

  function updateDone(course, done) {
    if (!course) return;
    var total = 0, got = 0;
    course.units.forEach(function (u) {
      var ud = 0;
      u.steps.forEach(function (st) {
        total++;
        var k = u.id + "#" + st.id;
        var is = !!done[k];
        if (is) { ud++; got++; }
        var li = document.querySelector('.lesson[data-key="' + k + '"]');
        if (li) li.classList.toggle("is-done", is);
      });
      var head = document.querySelector('.mod[data-mod="' + u.id + '"] .mod__count');
      if (head) head.textContent = ud + "/" + u.steps.length;
    });
    var pct = total ? Math.round((got / total) * 100) : 0;
    var pc = document.querySelector(".progress__pct");
    if (pc) pc.textContent = pct + "%";
    var bar = document.querySelector(".progress .bar span");
    if (bar) bar.style.width = pct + "%";
    var rows = document.querySelectorAll(".progress__list li");
    for (var i = 0; i < rows.length && i < course.units.length; i++) {
      var u2 = course.units[i], d2 = 0;
      u2.steps.forEach(function (st) { if (done[u2.id + "#" + st.id]) d2++; });
      var c = rows[i].querySelector(".check");
      var n = rows[i].querySelector(".progress__count");
      if (c) { c.classList.toggle("is-on", d2 === u2.steps.length); c.classList.toggle("is-part", d2 > 0 && d2 < u2.steps.length); }
      if (n) n.textContent = d2 + "/" + u2.steps.length;
    }
  }

  function readParts() {
    try { return JSON.parse(localStorage.getItem("afg.parts") || "{}") || {}; }
    catch (e) { return {}; }
  }
  function saveParts(o) {
    try { localStorage.setItem("afg.parts", JSON.stringify(o)); } catch (e) { /* private mode */ }
  }

  function wireSide() {
    var partBtns = document.querySelectorAll(".side-part");
    for (var b = 0; b < partBtns.length; b++) {
      partBtns[b].addEventListener("click", function () {
        var group = this.parentNode;
        var shut = group.classList.toggle("is-collapsed");
        this.setAttribute("aria-expanded", shut ? "false" : "true");
        var st = readParts();
        st[group.getAttribute("data-part")] = shut;
        saveParts(st);
      });
    }
    var heads = document.querySelectorAll(".mod__head");
    for (var i = 0; i < heads.length; i++) {
      heads[i].addEventListener("click", function () {
        var mod = this.parentNode;
        var open = mod.classList.toggle("is-open");
        this.setAttribute("aria-expanded", open ? "true" : "false");
      });
    }
    var ph = document.querySelector(".progress__head");
    if (ph) ph.addEventListener("click", function () {
      var card = document.getElementById("progress");
      var open = card.classList.toggle("is-open");
      this.setAttribute("aria-expanded", open ? "true" : "false");
    });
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
    wireSide();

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
      var a = e.target.closest && e.target.closest(".lesson");
      if (a) setSideActive(a.getAttribute("data-key"));
    });
    window.addEventListener("hashchange", function () {
      var link = document.querySelector('.lesson a[href$="' + location.hash + '"]');
      if (link && link.parentNode) setSideActive(link.parentNode.getAttribute("data-key"));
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
