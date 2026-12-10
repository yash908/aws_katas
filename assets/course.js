/* The course navigator.
   Turns a manifest of units and steps into one linear path: "Unit 3 of 9,
   step 2 of 6", with progress that survives a reload. Pure functions first
   (tools/course.test.js runs them under node --test); DOM wiring is mount*(). */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.Course = api;
})(typeof self !== "undefined" ? self : this, function (root) {
  "use strict";

  function key(unitId, stepId) { return unitId + "#" + stepId; }

  function parseKey(k) {
    var i = String(k).indexOf("#");
    return i < 0 ? { unit: String(k), step: "" } : { unit: k.slice(0, i), step: k.slice(i + 1) };
  }

  /* One flat, ordered list of steps — the single source of truth for
     "next", "previous", progress and the syllabus. */
  function flatten(course) {
    var out = [];
    (course.units || []).forEach(function (u, ui) {
      (u.steps || []).forEach(function (s, si) {
        out.push({
          unitId: u.id,
          unitLabel: u.label,
          unitIndex: ui,
          unitCount: course.units.length,
          page: u.page,
          stepId: s.id,
          stepIndex: si,
          stepCount: u.steps.length,
          title: s.title,
          key: key(u.id, s.id)
        });
      });
    });
    return out;
  }

  function locate(flat, k) {
    for (var i = 0; i < flat.length; i++) if (flat[i].key === k) return i;
    return -1;
  }

  function nextOf(flat, k) {
    var i = locate(flat, k);
    return i >= 0 && i + 1 < flat.length ? flat[i + 1] : null;
  }

  function prevOf(flat, k) {
    var i = locate(flat, k);
    return i > 0 ? flat[i - 1] : null;
  }

  /* done is an array of step keys; unknown keys are ignored so a stale
     localStorage entry can never inflate the number. */
  function progress(flat, done) {
    var set = {}, byUnit = {}, total = flat.length, count = 0;
    for (var d = 0; d < (done || []).length; d++) set[done[d]] = true;
    for (var i = 0; i < flat.length; i++) {
      var u = flat[i].unitId;
      if (!byUnit[u]) byUnit[u] = { done: 0, total: 0 };
      byUnit[u].total++;
      if (set[flat[i].key]) { byUnit[u].done++; count++; }
    }
    return {
      done: count,
      total: total,
      pct: total ? Math.round((count / total) * 100) : 0,
      byUnit: byUnit
    };
  }

  function firstUndone(flat, done) {
    var set = {};
    for (var d = 0; d < (done || []).length; d++) set[done[d]] = true;
    for (var i = 0; i < flat.length; i++) if (!set[flat[i].key]) return flat[i];
    return null;
  }

  function unitForPage(course, page) {
    for (var i = 0; i < (course.units || []).length; i++) {
      if (course.units[i].page === page) return { unit: course.units[i], index: i };
    }
    return null;
  }

  function stepAt(flat, page, anchor) {
    for (var i = 0; i < flat.length; i++) {
      if (flat[i].page === page && flat[i].stepId === anchor) return flat[i];
    }
    return null;
  }

  var STORE = "afg.course.v1";

  function readStore(store) {
    try {
      var raw = (store || window.localStorage).getItem(STORE);
      var v = raw ? JSON.parse(raw) : null;
      return {
        done: v && Array.isArray(v.done) ? v.done : [],
        last: v && typeof v.last === "string" ? v.last : ""
      };
    } catch (e) {
      return { done: [], last: "" };
    }
  }

  function writeStore(store, state) {
    try { (store || window.localStorage).setItem(STORE, JSON.stringify(state)); } catch (e) { /* private mode */ }
  }

  function markDone(state, k) {
    if (state.done.indexOf(k) < 0) state.done.push(k);
    state.last = k;
    return state;
  }

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  /* ---- DOM ----------------------------------------------------------------- */

  function hrefFor(entry, root) {
    return (root || "") + entry.page + "#" + entry.stepId;
  }

  var I_CLOCK = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.2" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M8 4.5V8l2.5 1.7" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>';
  var I_STEPS = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 4h10M3 8h10M3 12h6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>';
  var I_UNIT = '<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="2.4" y="2.4" width="11.2" height="11.2" rx="2" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M2.4 6.4h11.2" stroke="currentColor" stroke-width="1.3"/></svg>';

  function badge(icon, text) {
    return '<span class="badge">' + icon + "<span>" + esc(text) + "</span></span>";
  }

  function mountPage(course, root) {
    var body = document.body;
    var here = body.getAttribute("data-page") || "";
    var found = unitForPage(course, here);
    if (!found) return null;
    var flat = flatten(course);
    var unit = found.unit;
    var state = readStore();
    var unitIdx = 0;
    for (var u = 0; u < course.units.length; u++) if (course.units[u].id === unit.id) unitIdx = u;

    document.body.classList.add("has-course");

    var main = document.querySelector("main") || document.body;
    var crumbs = main.querySelector(".crumbs");
    var lede = main.querySelector(".lede") || main.querySelector("h1");

    /* breadcrumb: Course / Unit / Lesson */
    if (crumbs) {
      crumbs.innerHTML = '<a href="' + root + 'index.html#the-course">Course</a><span class="sep">/</span>' +
        '<span class="crumb-unit">' + esc(unit.label) + "</span><span class=\"sep\">/</span>" +
        "<span>Lesson " + (unitIdx + 1) + "</span>";
    }

    /* meta badges: how long, how many steps, where in the course */
    if (lede) {
      var meta = document.createElement("div");
      meta.className = "lesson-meta";
      meta.innerHTML = badge(I_CLOCK, (unit.minutes || 6) + " min read") +
        badge(I_STEPS, unit.steps.length + (unit.steps.length === 1 ? " step" : " steps"));
      lede.insertAdjacentElement("afterend", meta);
    }

    /* the step timeline */
    var band = document.createElement("section");
    band.className = "steps-band";
    band.setAttribute("aria-label", "Steps in this lesson");
    band.innerHTML = '<div class="steps-head"><span class="eyebrow">In this lesson</span>' +
      '<span class="steps-count">' + esc(unit.title) + "</span></div>" +
      '<ol class="steps-list" id="steps-list"></ol>';
    var anchorAfter = main.querySelector(".lesson-meta") || lede || main.firstChild;
    anchorAfter.insertAdjacentElement("afterend", band);

    /* the right-hand panel: position, what you learn, prev/next */
    var learn = "";
    if (unit.learn && unit.learn.length) {
      learn = '<div class="panel-learn"><div class="eyebrow">You\'ll learn</div><ul>';
      for (var li = 0; li < unit.learn.length; li++) learn += "<li>" + esc(unit.learn[li]) + "</li>";
      learn += "</ul></div>";
    }
    var panel = document.createElement("aside");
    panel.className = "lesson-panel";
    panel.setAttribute("aria-label", "Lesson controls");
    panel.innerHTML = '<div class="panel-kicker"><span class="eyebrow">Now</span><span class="panel-pos" id="panel-pos"></span></div>' +
      '<h3 class="panel-title" id="panel-title"></h3>' + learn +
      '<div class="panel-nav"><button class="btn ghost" type="button" id="course-prev">← Back</button>' +
      '<button class="btn solid" type="button" id="course-next-btn">Next →</button></div>' +
      '<p class="panel-hint"><kbd>←</kbd><kbd>→</kbd> move between steps</p>';
    band.insertAdjacentElement("afterend", panel);

    var steps = unit.steps;
    var activeIdx = 0;

    function currentKey() { return key(unit.id, steps[activeIdx].id); }

    function renderList() {
      var list = document.getElementById("steps-list");
      var html = "";
      for (var i = 0; i < steps.length; i++) {
        var cls = "step" + (i === activeIdx ? " is-active" : "") +
          (state.done.indexOf(key(unit.id, steps[i].id)) >= 0 ? " is-done" : "");
        html += '<li><a class="' + cls + '" href="#' + steps[i].id + '" data-idx="' + i + '">' +
          '<span class="step-dot">' + (i + 1) + "</span>" +
          '<span class="step-label">' + esc(steps[i].title) + "</span></a></li>";
      }
      list.innerHTML = html;
    }

    function renderPanel() {
      document.getElementById("panel-pos").textContent = "Step " + (activeIdx + 1) + " / " + steps.length;
      document.getElementById("panel-title").textContent = steps[activeIdx].title;

      var next = nextOf(flat, currentKey());
      var prev = prevOf(flat, currentKey());
      var nb = document.getElementById("course-next-btn");
      var pb = document.getElementById("course-prev");

      pb.disabled = !prev;
      if (!next) {
        nb.textContent = "Finish the course";
      } else {
        var label = next.unitId === unit.id ? next.title : next.unitLabel;
        nb.textContent = "Next: " + label + " →";
      }

    }

    function go(entry) {
      if (!entry) return;
      location.href = hrefFor(entry, root);
    }

    function syncSide() {
      document.dispatchEvent(new CustomEvent("afg:step", { detail: { key: currentKey() } }));
    }

    function setActive(i) {
      if (i === activeIdx) return;
      activeIdx = i;
      renderList();
      renderPanel();
      syncSide();
    }

    var locked = !!location.hash; /* a deep link owns the active step until the page settles */

    function spy() {
      if (locked) return;
      var best = 0;
      for (var i = 0; i < steps.length; i++) {
        var el = document.getElementById(steps[i].id);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= 130) best = i;
      }
      setActive(best);
    }

    document.getElementById("course-next-btn").addEventListener("click", function () {
      markDone(state, currentKey());
      writeStore(null, state);
      go(nextOf(flat, currentKey()));
    });
    document.getElementById("course-prev").addEventListener("click", function () {
      go(prevOf(flat, currentKey()));
    });

    document.addEventListener("keydown", function (e) {
      var t = (e.target.tagName || "").toUpperCase();
      if (t === "INPUT" || t === "TEXTAREA" || t === "SELECT" || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "ArrowRight") {
        var n = nextOf(flat, currentKey());
        if (n) { e.preventDefault(); document.getElementById("course-next-btn").click(); }
      } else if (e.key === "ArrowLeft") {
        var pv = prevOf(flat, currentKey());
        if (pv) { e.preventDefault(); go(pv); }
      }
    });

    renderList();
    renderPanel();
    if (location.hash) {
      var h = location.hash.slice(1);
      for (var i2 = 0; i2 < steps.length; i2++) if (steps[i2].id === h) activeIdx = i2;
      renderList(); renderPanel();
    }
    window.addEventListener("scroll", spy, { passive: true });
    syncSide();
    if (locked) {
      var unlock = function () { locked = false; spy(); };
      window.addEventListener("scrollend", unlock, { once: true });
      setTimeout(unlock, 900);
    } else {
      spy();
    }
    return { state: state, unit: unit };
  }

  function readParts() {
    try { return JSON.parse(localStorage.getItem("afg.parts") || "{}") || {}; }
    catch (e) { return {}; }
  }
  function saveParts(o) {
    try { localStorage.setItem("afg.parts", JSON.stringify(o)); } catch (e) { /* private mode */ }
  }

  function mountSyllabus(course) {
    var host = document.getElementById("course-outline");
    if (!host) return null;
    var flat = flatten(course);
    var state = readStore();
    var p = progress(flat, state.done);
    var resume = firstUndone(flat, state.done);

    var html = "";
    if (resume) {
      html += '<div class="course-resume">' +
        '<a class="course-cta" href="' + esc(resume.page) + "#" + esc(resume.stepId) + '">' +
        '<span class="course-cta-k">Continue · ' + esc(resume.unitLabel) + "</span>" +
        '<span class="course-cta-t">' + esc(resume.title) + "</span></a>" +
        '<span class="course-cta-meta">' + p.done + " of " + p.total + " steps done · " + p.pct + "%" +
        '<span class="course-cta-bar"><i style="width:' + p.pct + '%"></i></span></span>' +
        "</div>";
    } else {
      html += '<div class="course-resume"><span class="small muted">Course complete — ' +
        p.total + " of " + p.total + ' steps. <a href="lessons/07-recap.html#the-whole-picture">Re-read the recap</a>.</span></div>';
    }

    var lastPart = null, groupOpen = false, collapsed = readParts();
    for (var i = 0; i < course.units.length; i++) {
      var u = course.units[i], up = p.byUnit[u.id] || { done: 0, total: u.steps.length };
      if (u.part && u.part !== lastPart) {
        if (groupOpen) html += "</div></div></div>";
        lastPart = u.part;
        var shut = !!collapsed[u.part];
        html += '<div class="outline-group' + (shut ? " is-collapsed" : "") + '" data-part="' + esc(u.part) + '">' +
          '<button class="outline-part" type="button" aria-expanded="' + (shut ? "false" : "true") + '">' +
          "<span>" + (u.part === "I" ? "Part I · The fundamentals" : "Part II · The AWS guide") + "</span>" +
          '<svg class="outline-part__chev" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>' +
          '</button><div class="outline-group__body"><div class="outline-group__clip">';
        groupOpen = true;
      }
      var pct = up.total ? Math.round((up.done / up.total) * 100) : 0;
      var done = up.done === up.total && up.total > 0;
      html += '<section class="unit-card' + (done ? " is-done" : "") + '">' +
        '<div class="unit-top">' +
        '<span class="unit-n">' + (i < 9 ? "0" : "") + (i + 1) + "</span>" +
        '<div class="unit-id"><a class="unit-title" href="' + esc(u.page) + '">' + esc(u.title) + "</a>" +
        '<div class="unit-meta"><span>' + up.total + (up.total === 1 ? " step" : " steps") + "</span><span>" +
        (u.minutes || 6) + " min</span><span>" + (done ? "done" : up.done + "/" + up.total) + "</span></div></div>" +
        (pct > 0
          ? '<span class="unit-ring" style="--p:' + pct + '"><b>' + pct + '%</b></span>'
          : '<span class="unit-start">Start <b>→</b></span>') +
        "</div>" +
        '<p class="unit-sum">' + esc(u.summary || "") + "</p>";
      if (u.learn && u.learn.length) {
        html += '<ul class="unit-learn">';
        for (var l = 0; l < u.learn.length; l++) html += "<li>" + esc(u.learn[l]) + "</li>";
        html += "</ul>";
      }
      html += "</section>";
    }
    if (groupOpen) html += "</div></div></div>";
    host.innerHTML = html;
    var parts = host.querySelectorAll(".outline-part");
    for (var q = 0; q < parts.length; q++) {
      parts[q].addEventListener("click", function () {
        var group = this.parentNode;
        var sh = group.classList.toggle("is-collapsed");
        this.setAttribute("aria-expanded", sh ? "false" : "true");
        var st = readParts();
        st[group.getAttribute("data-part")] = sh;
        saveParts(st);
      });
    }
    return p;
  }

  if (typeof document !== "undefined") {
    document.addEventListener("DOMContentLoaded", function () {
      if (!root.COURSE) return;
      var rootAttr = document.body.getAttribute("data-root") || "";
      if (document.getElementById("course-outline")) mountSyllabus(root.COURSE);
      else if (document.body.getAttribute("data-page")) mountPage(root.COURSE, rootAttr);
    });
  }

  return {
    key: key,
    parseKey: parseKey,
    flatten: flatten,
    locate: locate,
    nextOf: nextOf,
    prevOf: prevOf,
    progress: progress,
    firstUndone: firstUndone,
    unitForPage: unitForPage,
    stepAt: stepAt,
    markDone: markDone,
    readStore: readStore,
    writeStore: writeStore,
    mountPage: mountPage,
    mountSyllabus: mountSyllabus,
    STORE: STORE
  };
});
