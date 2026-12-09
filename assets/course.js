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

  function mountPage(course, root) {
    var body = document.body;
    var here = body.getAttribute("data-page") || "";
    var found = unitForPage(course, here);
    if (!found) return null;
    var flat = flatten(course);
    var unit = found.unit;
    var state = readStore();
    var host = document.getElementById("course-bar");
    if (!host) {
      host = document.createElement("div");
      host.id = "course-bar";
      host.className = "course-bar";
      var main = document.querySelector("main") || document.body;
      main.insertBefore(host, main.firstChild);
    }
    document.body.classList.add("has-course");

    if (!document.getElementById("course-rail")) {
      var railEl = document.createElement("nav");
      railEl.id = "course-rail";
      railEl.className = "course-rail";
      railEl.setAttribute("aria-label", "Steps in this unit");
      host.insertAdjacentElement("afterend", railEl);
    }
    if (!document.getElementById("course-next")) {
      var nextEl = document.createElement("div");
      nextEl.id = "course-next";
      nextEl.className = "course-next";
      document.body.appendChild(nextEl);
    }

    // "You'll learn" belongs to the unit, not the page: one source of truth.
    if (unit.learn && unit.learn.length && !document.querySelector(".course-learn")) {
      var firstH2 = document.querySelector("main h2");
      if (firstH2) {
        var ul = document.createElement("ul");
        ul.className = "course-learn";
        var items = "";
        for (var q2 = 0; q2 < unit.learn.length; q2++) items += "<li>" + esc(unit.learn[q2]) + "</li>";
        ul.innerHTML = items;
        firstH2.insertAdjacentElement("beforebegin", ul);
      }
    }

    var steps = unit.steps;
    var activeIdx = 0;

    function currentKey() { return key(unit.id, steps[activeIdx].id); }

    function renderBar() {
      var p = progress(flat, state.done);
      var html = '<a class="course-up" href="' + (root || "") + 'index.html#the-course">Syllabus</a>' +
        '<span class="course-unit">' + esc(unit.label) + "</span>" +
        '<span class="course-pos">Step ' + (activeIdx + 1) + " of " + steps.length + "</span>" +
        '<span class="course-progress">' + p.done + " / " + p.total + " done</span>";
      host.innerHTML = html;
      host.setAttribute("aria-label", "Course position");
    }

    function renderRail() {
      var rail = document.getElementById("course-rail");
      if (!rail) return;
      var html = "";
      for (var i = 0; i < steps.length; i++) {
        html += '<a class="course-step' + (i === activeIdx ? " is-active" : "") +
          (state.done.indexOf(key(unit.id, steps[i].id)) >= 0 ? " is-done" : "") +
          '" href="#' + steps[i].id + '" data-idx="' + i + '">' +
          '<span class="course-step-n">' + (i + 1) + "</span>" +
          esc(steps[i].title) + "</a>";
      }
      rail.innerHTML = html;
    }

    function renderNext() {
      var next = nextOf(flat, currentKey());
      var bar = document.getElementById("course-next");
      if (!bar) return;
      if (!next) {
        bar.innerHTML = '<span class="course-next-label">End of the course</span>' +
          '<a class="btn" href="' + (root || "") + 'index.html#the-course">Back to the syllabus</a>';
        return;
      }
      var label = next.unitId === unit.id ? next.title : next.unitLabel + " · " + next.title;
      bar.innerHTML = '<button class="btn" id="course-next-btn">Next: ' + esc(label) + " →</button>" +
        '<span class="course-next-hint small muted">marks this step done</span>';
      document.getElementById("course-next-btn").addEventListener("click", function () {
        markDone(state, currentKey());
        writeStore(null, state);
        location.href = hrefFor(next, root);
      });
    }

    function setActive(i) {
      if (i === activeIdx) return;
      activeIdx = i;
      renderBar();
      renderRail();
      renderNext();
    }

    function spy() {
      var best = 0;
      for (var i = 0; i < steps.length; i++) {
        var el = document.getElementById(steps[i].id);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= 140) best = i;
      }
      setActive(best);
    }

    renderBar();
    renderRail();
    renderNext();
    if (location.hash) {
      var h = location.hash.slice(1);
      for (var i = 0; i < steps.length; i++) if (steps[i].id === h) activeIdx = i;
      renderBar(); renderRail(); renderNext();
    }
    window.addEventListener("scroll", spy, { passive: true });
    spy();
    return { state: state, unit: unit };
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

    for (var i = 0; i < course.units.length; i++) {
      var u = course.units[i], up = p.byUnit[u.id] || { done: 0, total: u.steps.length };
      html += '<section class="course-unit-card">' +
        '<header><span class="course-unit-n">' + (i + 1) + "</span>" +
        '<a class="course-unit-title" href="' + esc(u.page) + '">' + esc(u.title) + "</a>" +
        '<span class="course-unit-meta small muted">' + up.total + " steps · " + (u.minutes || 6) + " min</span></header>" +
        '<p class="course-unit-sum">' + esc(u.summary || "") + "</p>";
      if (u.learn && u.learn.length) {
        html += '<ul class="course-unit-learn small">';
        for (var l = 0; l < u.learn.length; l++) html += "<li>" + esc(u.learn[l]) + "</li>";
        html += "</ul>";
      }
      html += '<div class="course-unit-bar" role="img" aria-label="' + up.done + " of " + up.total +
        ' steps done"><span style="width:' + (up.total ? Math.round((up.done / up.total) * 100) : 0) +
        '%"></span></div></section>';
    }
    host.innerHTML = html;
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
