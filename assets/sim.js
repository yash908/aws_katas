/* Interactive request-path playground.
   The model deliberately keeps infrastructure boundaries separate: Route 53 is outside the
   VPC, the ALB has nodes in public subnets, tasks live in private application subnets, and RDS
   represents the private data tier. A failed AZ is removed from the healthy target set. */
(function () {
  "use strict";

  var ZONES = ["a", "b", "c"];
  var DEFAULTS = {
    dns: true,
    route: true,
    listener: true,
    albSg: true,
    health: true,
    taskSg: true,
    database: true,
    zoneA: true,
    zoneB: true,
    zoneC: true
  };

  var PRESETS = {
    healthy: {},
    "zone-a": { zoneA: false },
    "single-az": { zoneA: false, zoneB: false },
    "all-zones": { zoneA: false, zoneB: false, zoneC: false },
    health: { health: false },
    "task-sg": { taskSg: false },
    listener: { listener: false },
    "alb-sg": { albSg: false },
    database: { database: false },
    dns: { dns: false },
    route: { route: false }
  };

  var RANDOM_FAULTS = [
    { dns: false },
    { route: false },
    { listener: false },
    { albSg: false },
    { health: false },
    { taskSg: false },
    { database: false },
    { zoneA: false },
    { zoneA: false, zoneB: false },
    { zoneA: false, zoneB: false, zoneC: false }
  ];

  var state = {};
  var runId = 0;
  var requestCount = 12;

  function byId(id) {
    return document.getElementById(id);
  }

  function resetState() {
    for (var key in DEFAULTS) {
      if (Object.prototype.hasOwnProperty.call(DEFAULTS, key)) state[key] = DEFAULTS[key];
    }
  }

  function applyFaults(faults) {
    resetState();
    for (var key in faults) {
      if (Object.prototype.hasOwnProperty.call(faults, key)) state[key] = faults[key];
    }
  }

  function activeZones() {
    var values = [];
    for (var i = 0; i < ZONES.length; i++) {
      if (state["zone" + ZONES[i].toUpperCase()]) values.push(ZONES[i]);
    }
    return values;
  }

  function healthyTargetCount() {
    if (!state.health || !state.taskSg) return 0;
    return activeZones().length * 2;
  }

  function syncControls() {
    var inputs = document.querySelectorAll("input[data-control]");
    for (var i = 0; i < inputs.length; i++) {
      var key = inputs[i].getAttribute("data-control");
      inputs[i].checked = !!state[key];
    }
  }

  function clearRunClasses() {
    var nodes = document.querySelectorAll(".pg-node, .pg-zone, .pg-zone-chip, .pg-task");
    for (var i = 0; i < nodes.length; i++) {
      nodes[i].classList.remove("is-current", "is-ok", "is-blocked");
    }
    for (var z = 0; z < ZONES.length; z++) {
      var zone = byId("pg-app-" + ZONES[z]);
      if (zone) zone.classList.remove("is-failed", "is-unhealthy", "is-degraded");
    }
  }

  function updateArchitecture() {
    var zones = activeZones();
    var healthPasses = state.health && state.taskSg;
    var onlyOneZone = zones.length === 1;

    for (var i = 0; i < ZONES.length; i++) {
      var zone = ZONES[i];
      var available = !!state["zone" + zone.toUpperCase()];
      var card = byId("pg-app-" + zone);
      var publicChip = document.querySelector('[data-public-zone="' + zone + '"]');
      var status = card && card.querySelector(".pg-zone-status");
      var tasks = card ? card.querySelectorAll(".pg-task") : [];

      if (card) {
        card.classList.toggle("is-failed", !available);
        card.classList.toggle("is-unhealthy", available && !healthPasses);
        card.classList.toggle("is-degraded", available && healthPasses && onlyOneZone);
      }
      if (publicChip) publicChip.classList.toggle("is-down", !available);

      for (var t = 0; t < tasks.length; t++) tasks[t].classList.toggle("is-down", !available || !healthPasses);
      if (status) {
        if (!available) status.textContent = "subnet down";
        else if (!healthPasses) status.textContent = "unhealthy";
        else if (onlyOneZone) status.textContent = "2 healthy · no headroom";
        else status.textContent = "2 healthy";
      }
    }

    var targetEl = byId("pg-targets");
    var zoneEl = byId("pg-serving-zones");
    if (targetEl) targetEl.textContent = String(healthyTargetCount());
    if (zoneEl) zoneEl.textContent = zones.length ? zones.map(function (z) { return z.toUpperCase(); }).join(", ") : "none";
  }

  function blankDistribution() {
    return { a: 0, b: 0, c: 0 };
  }

  function distribute(count) {
    var output = blankDistribution();
    var zones = activeZones();
    if (!zones.length || !state.health || !state.taskSg) return output;
    for (var i = 0; i < count; i++) output[zones[i % zones.length]] += 1;
    return output;
  }

  function checks(command, description) {
    return { command: command, description: description };
  }

  function buildOutcome(count) {
    var zones = activeZones();
    var targets = healthyTargetCount();
    var distribution = blankDistribution();

    if (!state.dns) {
      return {
        kind: "dns", http: "No HTTP response", status: "ERR_NAME_NOT_RESOLVED",
        verdict: "Route 53 returned no usable address, so the browser never attempted a connection to the ALB.",
        layer: "DNS / Route 53", distribution: distribution,
        path: ["pg-browser", "pg-dns"], blocked: "pg-dns",
        next: checks("dig app.example.com +short", "Confirm the public name, hosted zone, and record value."),
        steps: [
          { kind: "pass", text: "Browser opened https://app.example.com" },
          { kind: "fail", text: "Route 53 returned NXDOMAIN or no address, so TCP could not start." }
        ]
      };
    }

    if (!state.route) {
      return {
        kind: "route", http: "Connection timed out", status: "timeout",
        verdict: "The browser had an address, but the public subnet route or Internet Gateway attachment did not carry the request to the ALB.",
        layer: "Public routing", distribution: distribution,
        path: ["pg-browser", "pg-dns", "pg-igw"], blocked: "pg-igw",
        next: checks("aws ec2 describe-route-tables --filters Name=association.subnet-id,Values=<public-subnet>", "Check that 0.0.0.0/0 targets the attached Internet Gateway."),
        steps: [
          { kind: "pass", text: "Route 53 returned the ALB address." },
          { kind: "fail", text: "The request timed out on the public path before the ALB answered." }
        ]
      };
    }

    if (!state.listener) {
      return {
        kind: "listener", http: "Connection refused or timed out", status: "no listener",
        verdict: "The packet reached the ALB, but nothing accepted the requested address and port combination.",
        layer: "ALB listener", distribution: distribution,
        path: ["pg-browser", "pg-dns", "pg-igw", "pg-alb"], blocked: "pg-alb",
        next: checks("aws elbv2 describe-listeners --load-balancer-arn <alb-arn>", "Confirm the listener exists on port 443 and has an active rule."),
        steps: [
          { kind: "pass", text: "Route 53 returned the ALB address and the public route worked." },
          { kind: "fail", text: "The ALB had no HTTPS listener for the requested port." }
        ]
      };
    }

    if (!state.albSg) {
      return {
        kind: "alb-sg", http: "Connection timed out", status: "timeout",
        verdict: "The ALB existed and had a listener, but its security group did not allow inbound traffic on port 443.",
        layer: "ALB security group", distribution: distribution,
        path: ["pg-browser", "pg-dns", "pg-igw", "pg-alb"], blocked: "pg-alb",
        next: checks("aws ec2 describe-security-groups --group-ids <alb-sg>", "Check inbound TCP 443 and the rule source."),
        steps: [
          { kind: "pass", text: "The address resolved and the packet reached the ALB network interface." },
          { kind: "fail", text: "The ALB security group silently dropped TCP 443." }
        ]
      };
    }

    if (!targets) {
      return {
        kind: "targets", http: "503 Service Temporarily Unavailable", status: "503",
        verdict: "DNS, routing, TLS, and the listener worked. The target group had zero healthy targets, so the ALB authored the 503.",
        layer: zones.length ? "Target health / security group" : "Availability Zones / targets",
        distribution: distribution,
        path: ["pg-browser", "pg-dns", "pg-igw", "pg-alb", "pg-app-a"], blocked: "pg-app-a",
        next: checks("aws elbv2 describe-target-health --target-group-arn <target-group-arn>", "Look for failed health reasons, then compare the target port and path with the task."),
        steps: [
          { kind: "pass", text: "The request reached an ALB HTTPS listener." },
          { kind: "pass", text: "The public path and edge security group allowed the request." },
          { kind: "fail", text: zones.length ? "Every target was removed by failed health checks." : "All three Availability Zones were removed from the target set." }
        ]
      };
    }

    distribution = distribute(count);

    if (!state.database) {
      return {
        kind: "database", http: "500 Internal Server Error", status: "500",
        verdict: "The ALB found a healthy task and forwarded the request. The task could not complete its database work and returned an application error.",
        layer: "Application / database", distribution: distribution,
        path: ["pg-browser", "pg-dns", "pg-igw", "pg-alb", "pg-app", "pg-rds"], blocked: "pg-rds",
        next: checks("aws logs tail /ecs/<service> --since 10m", "Read the application error, then verify database reachability, credentials, saturation, and recent schema or query changes."),
        steps: [
          { kind: "pass", text: "The request reached a healthy ALB target." },
          { kind: "pass", text: "The ECS task accepted the request." },
          { kind: "fail", text: "The database call failed and the task returned HTTP 500." }
        ]
      };
    }

    return {
      kind: "success", http: "200 OK", status: zones.length === 1 ? "degraded" : "200",
      verdict: zones.length === 1
        ? "The page loaded, but only one Availability Zone is serving targets. The service has no AZ headroom."
        : "DNS resolved, the public path worked, the ALB selected a healthy task, the database answered, and the page response returned to the browser.",
      layer: zones.length === 1 ? "Resilience warning" : "none",
      distribution: distribution,
      path: ["pg-browser", "pg-dns", "pg-igw", "pg-alb", "pg-app", "pg-rds", "pg-browser"], blocked: "",
      next: zones.length === 1
        ? checks("aws ecs describe-services --cluster <cluster> --services <service>", "Restore healthy tasks in another Availability Zone before the next failure consumes the service.")
        : checks("aws elbv2 describe-target-health --target-group-arn <target-group-arn>", "No action required. Check for unhealthy targets if latency or error rate rises."),
      steps: [
        { kind: "pass", text: "Route 53 returned the ALB address." },
        { kind: "pass", text: "The public route and ALB HTTPS listener accepted the request." },
        { kind: "pass", text: healthyTargetCount() + " healthy targets were available across " + zones.length + " Availability Zone" + (zones.length === 1 ? "." : "s.") },
        { kind: "pass", text: "An ECS target handled the request and reached the database." },
        zones.length === 1
          ? { kind: "warn", text: "The response returned, but only one Availability Zone remains." }
          : { kind: "pass", text: "The response returned to the browser." }
      ]
    };
  }

  function setResult(outcome, count) {
    var pill = byId("pg-status-pill");
    var http = byId("pg-http");
    var verdict = byId("pg-verdict");
    var summary = byId("pg-run-summary");
    var failure = byId("pg-first-failure");
    var next = byId("pg-next-check");

    if (pill) {
      pill.textContent = outcome.status;
      pill.className = "pill " + (outcome.kind === "success" ? (outcome.status === "degraded" ? "warn" : "ok") : "bad");
    }
    if (http) {
      http.textContent = outcome.http;
      http.className = "pg-result-code " + (outcome.kind === "success" ? (outcome.status === "degraded" ? "is-warn" : "is-ok") : "is-bad");
    }
    if (verdict) verdict.textContent = outcome.verdict;
    if (summary) summary.textContent = count + " request" + (count === 1 ? "" : "s") + " · " + healthyTargetCount() + " healthy targets";
    if (failure) failure.textContent = outcome.layer;
    if (next) next.innerHTML = "<code>" + escapeHtml(outcome.next.command) + "</code><br>" + escapeHtml(outcome.next.description);
  }

  function setDistribution(distribution) {
    var total = distribution.a + distribution.b + distribution.c;
    for (var i = 0; i < ZONES.length; i++) {
      var zone = ZONES[i];
      var amount = distribution[zone];
      var percentage = total ? Math.round((amount / total) * 100) : 0;
      var bar = byId("pg-bar-" + zone);
      var number = byId("pg-count-" + zone);
      var label = document.querySelector('[data-load-zone="' + zone + '"]');
      if (bar) bar.style.width = percentage + "%";
      if (number) number.textContent = String(amount);
      if (label) label.textContent = amount + (amount === 1 ? " request" : " requests");
    }
  }

  function renderTimeline(outcome) {
    var log = byId("pg-log");
    if (!log) return;
    var html = "";
    for (var i = 0; i < outcome.steps.length; i++) {
      var step = outcome.steps[i];
      var symbol = step.kind === "pass" ? "✓" : (step.kind === "warn" ? "!" : "✕");
      html += '<li class="is-' + step.kind + '"><span aria-hidden="true">' + symbol + "</span>" + escapeHtml(step.text) + "</li>";
    }
    log.innerHTML = html;
  }

  function animatePath(outcome, id) {
    var elementIds = outcome.path.slice();
    for (var i = 0; i < elementIds.length; i++) {
      (function (elementId, index) {
        window.setTimeout(function () {
          if (id !== runId) return;
          var previous = document.querySelectorAll(".pg-map .is-current");
          for (var p = 0; p < previous.length; p++) previous[p].classList.remove("is-current");
          var elements = [];
          if (elementId === "pg-app") {
            var zones = document.querySelectorAll(".pg-zone");
            for (var z = 0; z < zones.length; z++) {
              if (!zones[z].classList.contains("is-failed") && !zones[z].classList.contains("is-unhealthy")) elements.push(zones[z]);
            }
          } else {
            var element = byId(elementId);
            if (element) elements.push(element);
          }
          for (var e = 0; e < elements.length; e++) {
            elements[e].classList.add("is-current");
            if (outcome.blocked && index === elementIds.length - 1 && elementId === outcome.blocked) {
              elements[e].classList.add("is-blocked");
            } else {
              elements[e].classList.add("is-ok");
            }
          }
        }, index * 280);
      })(elementIds[i], i);
    }
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>\"]/g, function (character) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[character];
    });
  }

  function runTraffic(count) {
    runId += 1;
    var requests = typeof count === "number" ? count : Number(byId("pg-request-count").value || 12);
    requestCount = Number(byId("pg-request-count").value || requestCount);
    clearRunClasses();
    updateArchitecture();
    var outcome = buildOutcome(requests);
    setResult(outcome, requests);
    setDistribution(outcome.distribution);
    renderTimeline(outcome);
    animatePath(outcome, runId);
  }

  function markConfigurationChanged() {
    runId += 1;
    clearRunClasses();
    updateArchitecture();
    setDistribution(blankDistribution());
    var pill = byId("pg-status-pill");
    var http = byId("pg-http");
    var verdict = byId("pg-verdict");
    var summary = byId("pg-run-summary");
    var failure = byId("pg-first-failure");
    var next = byId("pg-next-check");
    var log = byId("pg-log");
    if (pill) { pill.textContent = "changed"; pill.className = "pill warn"; }
    if (http) { http.textContent = "Ready to test"; http.className = "pg-result-code is-warn"; }
    if (verdict) verdict.textContent = "The architecture changed. Run traffic to see whether the request still completes.";
    if (summary) summary.textContent = "Configuration changed · ready to run";
    if (failure) failure.textContent = "pending";
    if (next) next.textContent = "Run traffic to produce evidence for this configuration.";
    if (log) log.innerHTML = '<li class="is-idle">No hops recorded for this configuration.</li>';
  }

  function applyPreset(name) {
    if (!Object.prototype.hasOwnProperty.call(PRESETS, name)) return;
    applyFaults(PRESETS[name]);
    syncControls();
    runTraffic(requestCount);
  }

  function wireControls() {
    var inputs = document.querySelectorAll("input[data-control]");
    for (var i = 0; i < inputs.length; i++) {
      inputs[i].addEventListener("change", function () {
        state[this.getAttribute("data-control")] = this.checked;
        markConfigurationChanged();
      });
    }

    var presets = document.querySelectorAll("[data-preset]");
    for (var p = 0; p < presets.length; p++) {
      presets[p].addEventListener("click", function () {
        applyPreset(this.getAttribute("data-preset"));
      });
    }

    var range = byId("pg-request-count");
    var output = byId("pg-request-count-value");
    if (range && output) {
      range.addEventListener("input", function () {
        requestCount = Number(this.value);
        output.textContent = requestCount + (requestCount === 1 ? " request" : " requests");
      });
    }

    var run = byId("pg-run");
    if (run) run.addEventListener("click", function () { runTraffic(requestCount); });

    var single = byId("pg-single");
    if (single) single.addEventListener("click", function () { runTraffic(1); });

    var reset = byId("pg-reset");
    if (reset) reset.addEventListener("click", function () {
      applyFaults({});
      syncControls();
      runTraffic(requestCount);
    });

    var random = byId("pg-random");
    if (random) random.addEventListener("click", function () {
      var faultIndex = Math.floor(Math.random() * RANDOM_FAULTS.length);
      applyFaults(RANDOM_FAULTS[faultIndex]);
      syncControls();
      runTraffic(requestCount);
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    resetState();
    syncControls();
    updateArchitecture();
    wireControls();
    window.setTimeout(function () { runTraffic(requestCount); }, 120);
  });
})();
