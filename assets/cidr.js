/* CIDR calculator: parse a v4 CIDR block and report range, masks, and usable hosts. */
(function () {
  function toInt(ip) {
    var parts = ip.split(".");
    if (parts.length !== 4) return null;
    var n = 0;
    for (var i = 0; i < 4; i++) {
      var o = Number(parts[i]);
      if (!/^\d+$/.test(parts[i]) || o < 0 || o > 255) return null;
      n = n * 256 + o;
    }
    return n >>> 0;
  }

  function toIp(n) {
    return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join(".");
  }

  function parse(text) {
    var m = String(text).trim().match(/^([0-9.]+)\s*\/\s*(\d{1,2})$/);
    if (!m) return { error: "Enter a value like 10.0.0.0/16" };
    var ipInt = toInt(m[1]);
    var prefix = parseInt(m[2], 10);
    if (ipInt === null) return { error: "That is not a valid IPv4 address." };
    if (prefix < 0 || prefix > 32) return { error: "The prefix must be between 0 and 32." };

    var mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
    var network = (ipInt & mask) >>> 0;
    var broadcast = (network | (~mask >>> 0)) >>> 0;
    var total = Math.pow(2, 32 - prefix);
    var usable = prefix >= 31 ? total : total - 5;

    return {
      normalized: toIp(network) + "/" + prefix,
      network: toIp(network),
      mask: toIp(mask),
      first: toIp(network),
      last: toIp(broadcast),
      broadcast: toIp(broadcast),
      total: total,
      usable: usable,
      prefix: prefix,
      note: prefix >= 31
        ? "AWS reserves the first 4 addresses in every subnet regardless of size."
        : "AWS reserves 5 addresses: network, router, DNS, reserved, and broadcast."
    };
  }

  function fmt(n) { return Number(n).toLocaleString("en-US"); }

  function render(r) {
    var out = document.getElementById("cidr-out");
    if (!out) return;
    if (r.error) {
      out.innerHTML = '<div class="verdict bad"><span class="head bad">Invalid</span> — ' + r.error + "</div>";
      return;
    }
    var rows = [
      ["Normalised block", r.normalized],
      ["Network address", r.network],
      ["Subnet mask", r.mask],
      ["First address", r.first],
      ["Last address", r.last],
      ["Broadcast address", r.broadcast],
      ["Total addresses", fmt(r.total)],
      ["Usable for resources", fmt(r.usable)]
    ];
    var html = '<div class="cidr-out">';
    for (var i = 0; i < rows.length; i++) {
      html += '<div class="kv"><span class="k">' + rows[i][0] + '</span><span class="v">' + rows[i][1] + "</span></div>";
    }
    html += "</div>";
    html += '<div class="callout small" style="margin-top:12px"><p><strong>Reserved:</strong> ' + r.note + "</p></div>";
    out.innerHTML = html;
  }

  function inspect() {
    var input = document.getElementById("cidr-input");
    if (!input) return;
    render(parse(input.value));
  }

  document.addEventListener("DOMContentLoaded", function () {
    var input = document.getElementById("cidr-input");
    var go = document.getElementById("cidr-go");
    if (go) go.addEventListener("click", inspect);
    if (input) {
      input.addEventListener("keydown", function (e) { if (e.key === "Enter") inspect(); });
    }
    var presets = document.querySelectorAll("[data-cidr]");
    for (var i = 0; i < presets.length; i++) {
      presets[i].addEventListener("click", function () {
        if (input) input.value = this.getAttribute("data-cidr");
        inspect();
      });
    }
    inspect();
  });
})();
