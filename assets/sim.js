/* Packet-path simulator.
   Each control is a boolean. The trace walks layers in order and stops at the
   first broken one, reporting it in plain language. */
(function () {
  var CONTROLS = [
    { id: "dns",        label: "Route 53 record exists",        hint: "the name api.example.com resolves to the load balancer",        on: true },
    { id: "alb_route",  label: "Load balancer subnet route",    hint: "public subnet has 0.0.0.0/0 to an internet gateway",            on: true },
    { id: "lb_sg",      label: "Load balancer SG allows 443",   hint: "ingress from 0.0.0.0/0 on port 443",                            on: true },
    { id: "task_sg",    label: "Task SG allows app port",       hint: "ingress on the app port from the load balancer",                on: true },
    { id: "task_health",label: "Target is healthy",             hint: "the task's health check is passing",                            on: true },
    { id: "ecr_iam",    label: "Execution role allows ECR pull",hint: "ecr:GetAuthorizationToken, BatchGetImage, GetDownloadUrlForLayer", on: true },
    { id: "ecr_path",   label: "Task can reach ECR",            hint: "NAT gateway or the ECR VPC endpoints",                          on: true },
    { id: "logs",       label: "Logs reach CloudWatch",         hint: "execution role log permissions plus a network path",            on: true },
    { id: "svc_dns",    label: "Private zone resolves service", hint: "orders.internal answers with the private address",              on: true },
    { id: "peer_route", label: "Peering routes on both sides",  hint: "each VPC routes the other's CIDR to the peering connection",    on: true },
    { id: "svc_sg",     label: "Service SG allows the port",    hint: "the destination accepts the app's port",                        on: true },
    { id: "return_path",label: "Return path exists",            hint: "responses can travel back to the caller",                       on: true }
  ];

  var PRESETS = {
    healthy: {},
    dns:      { dns: false },
    timeout:  { alb_route: false },
    pull:     { ecr_path: false },
    "503":    { task_health: false },
    peer:     { peer_route: false },
    return:   { return_path: false }
  };

  var state = {};
  var log = [];

  function init() {
    for (var i = 0; i < CONTROLS.length; i++) state[CONTROLS[i].id] = CONTROLS[i].on;
  }

  function setAll(on) {
    for (var i = 0; i < CONTROLS.length; i++) state[CONTROLS[i].id] = on;
  }

  function buildControls() {
    var host = document.getElementById("controls");
    if (!host) return;
    var html = "";
    for (var i = 0; i < CONTROLS.length; i++) {
      var c = CONTROLS[i];
      html += '<div class="sim-row">' +
        '<span class="label">' + c.label + "<small>" + c.hint + "</small></span>" +
        '<label class="toggle"><input type="checkbox" data-ctrl="' + c.id + '"' +
        (state[c.id] ? " checked" : "") + '><span class="track"></span></label>' +
        "</div>";
    }
    host.innerHTML = html;
    var boxes = host.querySelectorAll("input[data-ctrl]");
    for (var b = 0; b < boxes.length; b++) {
      boxes[b].addEventListener("change", function () {
        state[this.getAttribute("data-ctrl")] = this.checked;
        markIdle();
      });
    }
  }

  function syncControls() {
    var boxes = document.querySelectorAll("input[data-ctrl]");
    for (var b = 0; b < boxes.length; b++) {
      var id = boxes[b].getAttribute("data-ctrl");
      boxes[b].checked = !!state[id];
    }
  }

  function markIdle() {
    var pill = document.getElementById("status-pill");
    if (pill) { pill.textContent = "idle"; pill.className = "pill"; }
    var verdict = document.getElementById("verdict");
    if (verdict) {
      verdict.className = "verdict";
      verdict.innerHTML = '<div class="head">Ready</div><small>Press “Run trace” to send the packet through.</small>';
    }
    var hop = document.getElementById("hop-log");
    if (hop) hop.innerHTML = "";
    resetEdges();
  }

  function resetEdges() {
    var ids = ["e1", "e2", "e3", "e4", "e5", "e6", "e7", "e8"];
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (el) el.classList.remove("broken");
    }
    var nodes = document.querySelectorAll("svg.topology .node-box");
    for (var n = 0; n < nodes.length; n++) nodes[n].classList.remove("fail", "ok", "hot");
    var pkt = document.getElementById("packet");
    if (pkt) { pkt.setAttribute("cx", -20); pkt.setAttribute("cy", -20); }
  }

  /* The ordered decision list. Each entry is evaluated in turn; the first that
     fails ends the trace. */
  function layers() {
    return [
      {
        ok: state.dns, edge: "e1", stop: "n-dns",
        failHead: "Name resolution failed",
        failWhy: "Route 53 has no record for api.example.com, so the client never learns an address. Nothing downstream is even attempted."
      },
      {
        ok: state.alb_route, edge: "e2", stop: "n-alb",
        failHead: "DNS resolved, but the request timed out",
        failWhy: "The name resolved to the load balancer, but the public subnet has no route to an internet gateway. The packet leaves and nothing comes back."
      },
      {
        ok: state.lb_sg, edge: "e2", stop: "n-alb",
        failHead: "Connection refused at the load balancer",
        failWhy: "The load balancer security group does not allow HTTPS on port 443, so the connection is dropped at the edge."
      },
      {
        ok: state.ecr_iam, edge: "e4", stop: "n-ecr",
        failHead: "Task cannot pull its image (permissions)",
        failWhy: "The execution role lacks the ECR permissions, so the image pull is denied and the task never starts."
      },
      {
        ok: state.ecr_path, edge: "e4", stop: "n-ecr",
        failHead: "Task cannot pull its image (network)",
        failWhy: "The role allows the pull, but the private subnet has no NAT gateway or ECR endpoint, so there is no path to ECR. The task stays in PROVISIONING."
      },
      {
        ok: state.task_health, edge: "e3", stop: "n-ecs",
        failHead: "503 from the load balancer",
        failWhy: "The task is running but its health check is failing, so the load balancer has no healthy target and returns 503."
      },
      {
        ok: state.task_sg, edge: "e3", stop: "n-ecs",
        failHead: "Timeout between the load balancer and the task",
        failWhy: "The task security group does not allow the application port, so the load balancer cannot open a connection to the task."
      },
      {
        ok: state.logs, edge: "e5", stop: "n-cw",
        failHead: "Running, but no logs appear",
        failWhy: "The task cannot deliver logs to CloudWatch — either the execution role lacks log permissions or there is no network path. Debugging goes blind."
      },
      {
        ok: state.svc_dns, edge: "e6", stop: "n-peer",
        failHead: "Private service name does not resolve",
        failWhy: "The private hosted zone is not associated with the calling VPC, or the record is missing, so orders.internal cannot be looked up."
      },
      {
        ok: state.peer_route, edge: "e7", stop: "n-peer",
        failHead: "Name resolved, but the service is unreachable",
        failWhy: "orders.internal resolved to a private address, but the peering routes are missing or only one side has one. The packet has no path."
      },
      {
        ok: state.svc_sg, edge: "e7", stop: "n-svc",
        failHead: "Reachable path, blocked at the destination",
        failWhy: "The route exists, but the service's security group does not allow the port, so the connection is dropped at the far end."
      },
      {
        ok: state.return_path, edge: "e8", stop: "n-client",
        failHead: "Request arrives, response never returns",
        failWhy: "The forward path works, but the return path is missing — for example a stateful ACL, or a route back that was never added. The caller times out."
      }
    ];
  }

  function runTrace() {
    resetEdges();
    log = [];
    var steps = layers();
    var verdict = document.getElementById("verdict");
    var pill = document.getElementById("status-pill");
    var hop = document.getElementById("hop-log");
    var pkt = document.getElementById("packet");

    var lastNode = "n-client";
    for (var i = 0; i < steps.length; i++) {
      var s = steps[i];
      if (!s.ok) {
        var edgeEl = document.getElementById(s.edge);
        if (edgeEl) edgeEl.classList.add("broken");
        var stopEl = document.getElementById(s.stop);
        if (stopEl) stopEl.classList.add("fail");
        log.push({ kind: "bad", text: "Stopped at layer " + (i + 1) + ": " + s.failHead });
        break;
      }
      var goodEdge = document.getElementById(s.edge);
      if (goodEdge) goodEdge.classList.add("ok");
      lastNode = s.stop || lastNode;
      log.push({ kind: "ok", text: "Layer " + (i + 1) + " passed" });
    }

    var failed = log.length > 0 && log[log.length - 1].kind === "bad";
    var done = !failed;
    var stopEl = document.getElementById(lastNode);
    if (stopEl) stopEl.classList.add(done ? "ok" : "hot");

    if (pkt) {
      var box = stopEl || document.getElementById("n-client");
      if (box && box.getAttribute) {
        var x = parseFloat(box.getAttribute("x")) + 60;
        var y = parseFloat(box.getAttribute("y")) + 28;
        pkt.setAttribute("cx", x);
        pkt.setAttribute("cy", y);
      }
    }

    if (verdict) {
      if (done) {
        verdict.className = "verdict ok";
        verdict.innerHTML = '<div class="head ok">Request succeeded</div><small>The name resolved, a path existed, the rules allowed it, the target was healthy, and the response came back.</small>';
      } else {
        var last = log[log.length - 1];
        var failedStep = null;
        for (var k = 0; k < steps.length; k++) if (!steps[k].ok) { failedStep = steps[k]; break; }
        verdict.className = "verdict bad";
        verdict.innerHTML = '<div class="head bad">' + last.text + "</div><small>" +
          (failedStep ? failedStep.failWhy : "") + "</small>";
      }
    }

    if (pill) {
      pill.textContent = done ? "delivered" : "stopped";
      pill.className = "pill " + (done ? "ok" : "bad");
    }

    if (hop) {
      var html = "";
      for (var j = 0; j < log.length; j++) {
        html += '<div style="padding:2px 0;color:' + (log[j].kind === "ok" ? "var(--ok)" : "var(--bad)") + '">' +
          (log[j].kind === "ok" ? "✓ " : "✕ ") + log[j].text + "</div>";
      }
      hop.innerHTML = html;
    }
  }

  function applyPreset(name) {
    var p = PRESETS[name];
    if (!p) return;
    setAll(true);
    for (var key in p) if (Object.prototype.hasOwnProperty.call(p, key)) state[key] = p[key];
    syncControls();
    markIdle();
    runTrace();
  }

  document.addEventListener("DOMContentLoaded", function () {
    init();
    buildControls();
    var run = document.getElementById("run-trace");
    if (run) run.addEventListener("click", runTrace);
    var reset = document.getElementById("reset-all");
    if (reset) reset.addEventListener("click", function () {
      setAll(true); syncControls(); markIdle(); runTrace();
    });
    var presets = document.querySelectorAll("[data-preset]");
    for (var i = 0; i < presets.length; i++) {
      presets[i].addEventListener("click", function () {
        applyPreset(this.getAttribute("data-preset"));
      });
    }
  });
})();
