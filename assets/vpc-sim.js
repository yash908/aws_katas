/* Private VPC-to-VPC request playground.
   Discovery and reachability are separate failures. Cloud Map and Route 53 provide the name
   answer. VPC routes, the selected transport, security groups, the service, and the return route
   must each succeed before the caller receives a response. */
(function () {
  "use strict";

  var DEFAULTS = {
    namespace: true,
    record: true,
    routeA: true,
    connection: true,
    distinct: true,
    routeB: true,
    sg: true,
    nacls: true,
    target: true,
    database: true,
    transport: "peering"
  };

  var PRESETS = {
    healthy: {},
    tgw: { transport: "tgw" },
    namespace: { namespace: false },
    record: { record: false },
    "caller-route": { routeA: false },
    "return-route": { routeB: false },
    overlap: { distinct: false },
    connection: { connection: false },
    sg: { sg: false },
    nacl: { nacls: false },
    target: { target: false },
    database: { database: false }
  };

  var RANDOM_FAULTS = [
    { namespace: false },
    { record: false },
    { routeA: false },
    { routeB: false },
    { distinct: false },
    { connection: false },
    { sg: false },
    { nacls: false },
    { target: false },
    { database: false }
  ];

  var state = {};
  var runId = 0;

  function byId(id) {
    return document.getElementById(id);
  }

  function resetState() {
    for (var key in DEFAULTS) {
      if (Object.prototype.hasOwnProperty.call(DEFAULTS, key)) state[key] = DEFAULTS[key];
    }
  }

  function applyScenario(scenario) {
    resetState();
    for (var key in scenario) {
      if (Object.prototype.hasOwnProperty.call(scenario, key)) state[key] = scenario[key];
    }
  }

  function transportLabel() {
    return state.transport === "tgw" ? "Transit Gateway" : "VPC peering";
  }

  function syncControls() {
    var inputs = document.querySelectorAll("input[data-pv-control]");
    for (var i = 0; i < inputs.length; i++) {
      var key = inputs[i].getAttribute("data-pv-control");
      inputs[i].checked = !!state[key];
    }
  }

  function updateTransportView() {
    var tgw = state.transport === "tgw";
    var routeALabel = byId("pv-route-a-label");
    var routeBLabel = byId("pv-route-b-label");
    var transportName = byId("pv-transport-name");
    var transportNote = byId("pv-transport-note");
    var readout = byId("pv-transport-readout");
    var buttons = document.querySelectorAll("[data-pv-transport]");

    if (routeALabel) routeALabel.textContent = tgw ? "10.20.0.0/16 → TGW attachment" : "10.20.0.0/16 → peering";
    if (routeBLabel) routeBLabel.textContent = tgw ? "10.10.0.0/16 → TGW attachment" : "10.10.0.0/16 → peering";
    if (transportName) transportName.textContent = transportLabel();
    if (transportNote) transportNote.textContent = tgw ? "hub routes · transitive" : "direct · non-transitive";
    if (readout) readout.textContent = transportLabel();
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].classList.toggle("is-on", buttons[i].getAttribute("data-pv-transport") === state.transport);
    }
  }

  function clearRunClasses() {
    var nodes = document.querySelectorAll(".pv-map .is-current, .pv-map .is-ok, .pv-map .is-blocked");
    for (var i = 0; i < nodes.length; i++) nodes[i].classList.remove("is-current", "is-ok", "is-blocked");
  }

  function updateMapState() {
    var checks = {
      "pv-namespace": state.namespace,
      "pv-record": state.record,
      "pv-route-a": state.routeA,
      "pv-route-b": state.routeB,
      "pv-nacl": state.nacls,
      "pv-sg": state.sg,
      "pv-target": state.target,
      "pv-database": state.database
    };
    for (var id in checks) {
      if (Object.prototype.hasOwnProperty.call(checks, id)) {
        var node = byId(id);
        if (node) node.classList.toggle("is-failed", !checks[id]);
      }
    }

    var transport = byId("pv-transport");
    if (transport) transport.classList.toggle("is-failed", !state.connection || !state.distinct);
    var cidr = byId("pv-cidr-state");
    if (cidr) {
      cidr.textContent = state.distinct ? "CIDRs distinct" : "CIDR overlap";
      cidr.className = "pv-cidr" + (state.distinct ? "" : " is-bad");
    }

    var dns = byId("pv-dns-readout");
    if (dns) dns.textContent = state.namespace && state.record ? "10.20.5.10" : "none";
    updateTransportView();
  }

  function check(command, description) {
    return { command: command, description: description };
  }

  function buildOutcome() {
    if (!state.namespace) {
      return {
        status: "NXDOMAIN", code: "No DNS answer", layer: "Cloud Map namespace",
        verdict: "The private Cloud Map namespace is not usable from VPC A, so the caller never receives the service address.",
        path: ["pv-caller", "pv-namespace"], blocked: "pv-namespace",
        next: check("aws servicediscovery get-namespace --id <namespace-id>", "Check the namespace type and private DNS association for the caller VPC."),
        steps: [
          { kind: "fail", text: "VPC A could not use the Cloud Map private namespace." }
        ]
      };
    }

    if (!state.record) {
      return {
        status: "NXDOMAIN", code: "No DNS answer", layer: "Route 53 service record",
        verdict: "The namespace is associated, but orders.internal has no registered service instance, so DNS returns no address.",
        path: ["pv-caller", "pv-namespace", "pv-record"], blocked: "pv-record",
        next: check("aws servicediscovery list-instances --service-id <service-id>", "Confirm the ECS service is registered and an instance has a private address."),
        steps: [
          { kind: "pass", text: "Cloud Map accepted the lookup from VPC A." },
          { kind: "fail", text: "orders.internal had no private service instance to return." }
        ]
      };
    }

    if (!state.distinct) {
      return {
        status: "timeout", code: "Cannot choose a destination", layer: "CIDR overlap",
        verdict: "The name returned an address, but VPC A and VPC B use the same private address range. A router cannot know which VPC owns the destination.",
        path: ["pv-caller", "pv-namespace", "pv-record", "pv-route-a", "pv-transport"], blocked: "pv-transport",
        next: check("aws ec2 describe-vpcs --vpc-ids <vpc-a> <vpc-b>", "Compare the VPC and subnet CIDRs. Peering and Transit Gateway cannot disambiguate overlapping prefixes."),
        steps: [
          { kind: "pass", text: "orders.internal returned a private address." },
          { kind: "fail", text: "Both VPCs contain the destination range, so the route is ambiguous." }
        ]
      };
    }

    if (!state.routeA) {
      return {
        status: "timeout", code: "No route from VPC A", layer: "Caller route table",
        verdict: "The service address is known and the transport exists, but VPC A has no route for 10.20.0.0/16. Traffic has nowhere to go.",
        path: ["pv-caller", "pv-namespace", "pv-record", "pv-route-a"], blocked: "pv-route-a",
        next: check("aws ec2 describe-route-tables --filters Name=vpc-id,Values=<vpc-a>", "Confirm the service CIDR points to the peering connection or Transit Gateway attachment."),
        steps: [
          { kind: "pass", text: "orders.internal returned 10.20.5.10." },
          { kind: "fail", text: "VPC A had no route for the service CIDR." }
        ]
      };
    }

    if (!state.connection) {
      return {
        status: "timeout", code: "Private transport unavailable", layer: transportLabel(),
        verdict: "Discovery and the caller route succeeded, but the selected VPC-to-VPC transport is not active. The packet has no private network on which to leave VPC A.",
        path: ["pv-caller", "pv-namespace", "pv-record", "pv-route-a", "pv-transport"], blocked: "pv-transport",
        next: check(state.transport === "tgw" ? "aws ec2 describe-transit-gateway-attachments" : "aws ec2 describe-vpc-peering-connections", "Check the transport state first, then its route-table associations."),
        steps: [
          { kind: "pass", text: "orders.internal returned 10.20.5.10." },
          { kind: "pass", text: "VPC A had a route toward the service CIDR." },
          { kind: "fail", text: "The " + transportLabel() + " connection or path was not active." }
        ]
      };
    }

    if (!state.nacls) {
      return {
        status: "timeout", code: "Connection blocked", layer: "Subnet network ACLs",
        verdict: "The route and security group were correct, but a stateless network ACL dropped either the request port or its return traffic in one of the subnets.",
        path: ["pv-caller", "pv-namespace", "pv-record", "pv-route-a", "pv-transport", "pv-nacl"], blocked: "pv-nacl",
        next: check("aws ec2 describe-network-acls --filters Name=association.subnet-id,Values=<subnet>", "Allow the service port inbound and ephemeral response ports outbound in both directions of the call."),
        steps: [
          { kind: "pass", text: "Discovery and the private route carried traffic into VPC B." },
          { kind: "fail", text: "A subnet network ACL dropped the request or its stateless return packet." }
        ]
      };
    }

    if (!state.sg) {
      return {
        status: "timeout", code: "Connection blocked", layer: "Service security group",
        verdict: "The name, ACLs, and private route worked. The service security group did not allow TCP 8080 from the caller, so the connection timed out.",
        path: ["pv-caller", "pv-namespace", "pv-record", "pv-route-a", "pv-transport", "pv-nacl", "pv-sg"], blocked: "pv-sg",
        next: check("aws ec2 describe-security-groups --group-ids <service-sg>", "Check the port, protocol, and allowed source CIDR or security-group reference."),
        steps: [
          { kind: "pass", text: "Discovery returned the service address." },
          { kind: "pass", text: "VPC A and " + transportLabel() + " carried the packet into VPC B." },
          { kind: "fail", text: "The service security group dropped TCP 8080." }
        ]
      };
    }

    if (!state.target) {
      return {
        status: "REFUSED", code: "Service not listening", layer: "Orders service task",
        verdict: "The private path and security rule worked, but no healthy service instance accepted port 8080.",
        path: ["pv-caller", "pv-namespace", "pv-record", "pv-route-a", "pv-transport", "pv-nacl", "pv-sg", "pv-target"], blocked: "pv-target",
        next: check("aws ecs describe-services --cluster <cluster> --services orders", "Check running and healthy task count, the container port, and the application bind address."),
        steps: [
          { kind: "pass", text: "The service address and private route worked." },
          { kind: "pass", text: "The destination security group allowed TCP 8080." },
          { kind: "fail", text: "No healthy orders task accepted the connection." }
        ]
      };
    }

    if (!state.database) {
      return {
        status: "500", code: "500 from remote service", layer: "Orders database",
        verdict: "The VPC-to-VPC call reached a healthy orders task. That task then failed while querying its database and returned an application error.",
        path: ["pv-caller", "pv-namespace", "pv-record", "pv-route-a", "pv-transport", "pv-nacl", "pv-sg", "pv-target", "pv-database"], blocked: "pv-database",
        next: check("aws logs tail /ecs/orders --since 10m", "Read the service error, then check database reachability, credentials, connection saturation, and recent queries."),
        steps: [
          { kind: "pass", text: "Discovery and the private VPC path worked." },
          { kind: "pass", text: "The orders task accepted the call on port 8080." },
          { kind: "fail", text: "The task could not complete its database call and returned HTTP 500." }
        ]
      };
    }

    if (!state.routeB) {
      return {
        status: "timeout", code: "Response route missing", layer: "Return route in VPC B",
        verdict: "The request reached the service and the database answered, but VPC B had no route back to the caller CIDR. The caller saw a timeout.",
        path: ["pv-caller", "pv-namespace", "pv-record", "pv-route-a", "pv-transport", "pv-nacl", "pv-sg", "pv-target", "pv-database", "pv-route-b"], blocked: "pv-route-b",
        next: check("aws ec2 describe-route-tables --filters Name=vpc-id,Values=<vpc-b>", "Confirm VPC B routes the caller CIDR to the same peering connection or Transit Gateway attachment."),
        steps: [
          { kind: "pass", text: "Discovery and the forward private path worked." },
          { kind: "pass", text: "The orders service completed its database query." },
          { kind: "fail", text: "VPC B could not route the response back to VPC A." }
        ]
      };
    }

    return {
      status: "200 OK", code: "Private call succeeded", layer: "none",
      verdict: "Cloud Map returned the private service address, both VPCs routed through " + transportLabel() + ", the security group allowed TCP 8080, the service and database completed the call, and the response returned.",
      path: ["pv-caller", "pv-namespace", "pv-record", "pv-route-a", "pv-transport", "pv-nacl", "pv-sg", "pv-target", "pv-database", "pv-route-b", "pv-caller"], blocked: "",
      next: check("aws ecs describe-services --cluster <cluster> --services orders", "No action required. Monitor service errors and route health if latency rises."),
      steps: [
        { kind: "pass", text: "Cloud Map and Route 53 returned the private service address." },
        { kind: "pass", text: "VPC A routed through " + transportLabel() + " to VPC B." },
        { kind: "pass", text: "The service security group allowed TCP 8080." },
        { kind: "pass", text: "The orders task and its database completed the request." },
        { kind: "pass", text: "VPC B routed the response back to the caller." }
      ]
    };
  }

  function renderResult(outcome) {
    var pill = byId("pv-status");
    var code = byId("pv-code");
    var verdict = byId("pv-verdict");
    var summary = byId("pv-run-summary");
    var failure = byId("pv-first-failure");
    var next = byId("pv-next-check");
    var success = outcome.status === "200 OK";

    if (pill) {
      pill.textContent = outcome.status;
      pill.className = "pill " + (success ? "ok" : "bad");
    }
    if (code) {
      code.textContent = outcome.code;
      code.className = "pg-result-code " + (success ? "is-ok" : "is-bad");
    }
    if (verdict) verdict.textContent = outcome.verdict;
    if (summary) summary.textContent = transportLabel() + " · " + outcome.status;
    if (failure) failure.textContent = outcome.layer;
    if (next) next.innerHTML = "<code>" + escapeHtml(outcome.next.command) + "</code><br>" + escapeHtml(outcome.next.description);
  }

  function renderTimeline(outcome) {
    var log = byId("pv-log");
    if (!log) return;
    var html = "";
    for (var i = 0; i < outcome.steps.length; i++) {
      var step = outcome.steps[i];
      var symbol = step.kind === "pass" ? "✓" : "✕";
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
          var current = document.querySelectorAll(".pv-map .is-current");
          for (var c = 0; c < current.length; c++) current[c].classList.remove("is-current");
          var element = byId(elementId);
          if (!element) return;
          element.classList.add("is-current");
          if (outcome.blocked && index === elementIds.length - 1) element.classList.add("is-blocked");
          else element.classList.add("is-ok");
        }, index * 250);
      })(elementIds[i], i);
    }
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>\"]/g, function (character) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[character];
    });
  }

  function runCall() {
    runId += 1;
    clearRunClasses();
    updateMapState();
    var outcome = buildOutcome();
    renderResult(outcome);
    renderTimeline(outcome);
    animatePath(outcome, runId);
  }

  function markChanged() {
    runId += 1;
    clearRunClasses();
    updateMapState();
    var pill = byId("pv-status");
    var code = byId("pv-code");
    var verdict = byId("pv-verdict");
    var summary = byId("pv-run-summary");
    var failure = byId("pv-first-failure");
    var next = byId("pv-next-check");
    var log = byId("pv-log");
    if (pill) { pill.textContent = "changed"; pill.className = "pill warn"; }
    if (code) { code.textContent = "Ready to test"; code.className = "pg-result-code is-warn"; }
    if (verdict) verdict.textContent = "The private-call architecture changed. Run a call to test discovery and reachability.";
    if (summary) summary.textContent = transportLabel() + " · ready to test";
    if (failure) failure.textContent = "pending";
    if (next) next.textContent = "Run a call to produce evidence for this configuration.";
    if (log) log.innerHTML = '<li class="is-idle">No private hops recorded for this configuration.</li>';
  }

  function applyPreset(name) {
    if (!Object.prototype.hasOwnProperty.call(PRESETS, name)) return;
    applyScenario(PRESETS[name]);
    syncControls();
    runCall();
  }

  function wire() {
    var controls = document.querySelectorAll("input[data-pv-control]");
    for (var i = 0; i < controls.length; i++) {
      controls[i].addEventListener("change", function () {
        state[this.getAttribute("data-pv-control")] = this.checked;
        markChanged();
      });
    }

    var presets = document.querySelectorAll("[data-pv-preset]");
    for (var p = 0; p < presets.length; p++) {
      presets[p].addEventListener("click", function () { applyPreset(this.getAttribute("data-pv-preset")); });
    }

    var transports = document.querySelectorAll("[data-pv-transport]");
    for (var t = 0; t < transports.length; t++) {
      transports[t].addEventListener("click", function () {
        state.transport = this.getAttribute("data-pv-transport");
        updateTransportView();
        runCall();
      });
    }

    var run = byId("pv-run");
    if (run) run.addEventListener("click", runCall);

    var reset = byId("pv-reset");
    if (reset) reset.addEventListener("click", function () {
      applyScenario({});
      syncControls();
      runCall();
    });

    var random = byId("pv-random");
    if (random) random.addEventListener("click", function () {
      applyScenario(RANDOM_FAULTS[Math.floor(Math.random() * RANDOM_FAULTS.length)]);
      syncControls();
      runCall();
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    resetState();
    syncControls();
    updateMapState();
    wire();
    window.setTimeout(runCall, 220);
  });
})();
