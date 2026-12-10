# AWS Field Guide — how AWS actually works, from the wire up

A twenty-four-page, offline course in two parts. Part I builds the network and Linux foundations —
the wire, DNS, packets and NAT, TCP, TLS, HTTP, Linux, queues, debugging — from incidents that
actually happened. Part II puts AWS names on those ideas, written against the `eldia-axis` deployment
so every concept lands on a real file. No build step, no dependencies, no network calls — open
`index.html` and it works.

**Start here → [`index.html`](index.html)**

```bash
open index.html                      # macOS, straight from disk
# or
python3 -m http.server 8765          # http://localhost:8765
```

## Hosted copy

The live site is served by GitHub Pages' legacy builder from the `main` branch at `/`:

```
https://yash908.github.io/aws_katas/
```

`.github/workflows/pages.yml` is kept as a fallback but is disabled; the legacy builder deploys on
every push without running the checks. Run `make check` and `make test` before pushing.

## The course

Eighteen units in two parts — nine fundamentals, then nine AWS — 104 steps, one idea per step.
`assets/course-data.js` holds the order; [`index.html`](index.html) renders it with per-unit progress,
and every lesson page carries a unit bar and a sticky **Next** button that marks the step done.
The suggested pace (per-unit minutes in the manifest) totals about four and a half hours; the prose
itself is roughly two hours of reading, and the rest is running the commands.

Read it in order, or jump — the reference pages are deliberately outside the path.

| Unit | Page | What it covers |
|---|---|---|
| 1 | [`fund-01-wire`](lessons/fund-01-wire.html) | One request with no cloud nouns; the path, once |
| 2 | [`fund-02-dns`](lessons/fund-02-dns.html) | Root → TLD → authoritative, recursion, TTL, records, private zones |
| 3 | [`fund-03-packets`](lessons/fund-03-packets.html) | Five-tuple, routing, the four addresses, NAT gateway as an object, SG vs NACL, MTU |
| 4 | [`fund-04-tcp`](lessons/fund-04-tcp.html) | Handshake, retransmits, TIME_WAIT, pools, backlogs, curl layers |
| 5 | [`fund-05-tls`](lessons/fund-05-tls.html) | What TLS promises, SNI, chains, rotation, four failures |
| 6 | [`fund-06-http`](lessons/fund-06-http.html) | 499/502/503/504, timeout budgets, retries, ALB vs NLB, WAF |
| 7 | [`fund-07-linux`](lessons/fund-07-linux.html) | Threads, cgroup throttling, arenas, OOM, file descriptors, inodes |
| 8 | [`fund-08-queues`](lessons/fund-08-queues.html) | Little's law, pool starvation, GC pauses, autoscaling lag, percentiles |
| 9 | [`fund-09-debug`](lessons/fund-09-debug.html) | The method, symptom→check table, four threads, the three-line postmortem |
| 10 | [`00-from-scratch`](lessons/00-from-scratch.html) | Two machines, a name, a socket, a handshake — no AWS nouns yet |
| 11 | [`01-foundations`](lessons/01-foundations.html) | Region/AZ/VPC/subnet, CIDR maths, reserved IPs, Fargate vs EC2+Spot |
| 12 | [`02-routing`](lessons/02-routing.html) | Route tables, IGW vs NAT, peering vs Transit Gateway, SGs vs NACLs |
| 13 | [`03-dns`](lessons/03-dns.html) | Public/private zones, alias records, routing policies, Cloud Map |
| 14 | [`04-containers`](lessons/04-containers.html) | ECR, ECS, capacity providers, the two IAM roles, CloudWatch |
| 15 | [`05-terraform`](lessons/05-terraform.html) | `deployment/ecs/*.tf` read line by line, values genericised |
| 16 | [`06-simulator`](lessons/06-simulator.html) | Trace browser and VPC-to-VPC requests, then break discovery, routing, subnets, or a dependency |
| 17 | [`08-estate`](lessons/08-estate.html) | Lambda in a VPC, endpoints vs PrivateLink, CloudFront, NLB |
| 18 | [`07-recap`](lessons/07-recap.html) | Mental model, decision tree, final quiz |

Reference pages, for looking things up rather than reading in order:

| Page | Use it when |
|---|---|
| [`reference/diagnostics`](reference/diagnostics.html) | something is broken — 13 real error strings mapped to the layer that owns them |
| [`reference/secrets`](reference/secrets.html) | config, secrets, rotation, KMS, "it died before logging anything" |
| [`reference/deploy`](reference/deploy.html) | a deploy or a scale-out will not settle |
| [`reference/data`](reference/data.html) | RDS / EFS / broker / cache connectivity |
| [`reference/variables`](reference/variables.html) | an `envrc` value is doing something you did not expect |

54 multiple-choice questions across twenty pages, each with a written explanation.

## Look and feel

Paper-and-ink theme: warm paper, JetBrains Mono throughout (vendored in `assets/fonts/`, OFL 1.1, so
the page still works offline), thin ink rules, and a hard offset shadow on anything pressable. Colour
carries meaning only — green allowed, orange caution, rose blocked. A dark palette ships with it:
the toggle lives in the top bar, the choice is remembered, and the OS preference is the default.
Wide screens get a three-column deck: the course tree, the lesson, and a sticky panel with where you are,
what you'll learn, and Back / Next — the arrow keys do the same.

## Repo layout

```
index.html                 start page — the only page that must stay at the root
lessons/
  fund-01-wire.html … fund-09-debug.html   Part I: the fundamentals
  00-from-scratch.html     sockets, DNS, handshakes, before any AWS noun
  01-foundations.html      VPCs, subnets, CIDR, reserved IPs
  02-routing.html          route tables, IGW/NAT, peering, SG vs NACL
  03-dns.html              Route 53, hosted zones, Cloud Map
  04-containers.html       ECR, ECS, capacity providers, IAM roles
  05-terraform.html        deployment/ecs/*.tf annotated
  06-simulator.html        browser and VPC-to-VPC request playground
  08-estate.html           Lambda in a VPC, endpoints, CloudFront, NLB
  07-recap.html            decision tree and final quiz
reference/
  diagnostics.html         error strings → layer → ordered checks
  secrets.html             runtime config, rotation, KMS
  deploy.html              percentages, circuit breaker, autoscaling
  data.html                RDS, EFS, brokers, cache
  variables.html           envrc → resources
assets/
  style.css                single stylesheet: dark theme, flowcharts, error cards, print
  nav.js                   nav, quiz engine, offline search
  search-data.js           generated corpus (window.AFG_SEARCH) — do not edit by hand
  cidr.js                  CIDR calculator
  sim.js                   browser request path, subnet failover, and incident simulator
  vpc-sim.js               Cloud Map, VPC routing, peering, Transit Gateway, and return-path simulator
tools/
  check.py                 links, heading ids, quiz indices, nav coverage, generated files
  build_search_index.py    regenerates assets/search-data.js + index.json
AGENTS.md                  orientation for coding agents working in this repo
index.json                 machine-readable map: pages, headings, quizzes, Terraform refs
```

Each page carries `data-page` (its own root-relative path) and `data-root` (`""` or `"../"`), so
`assets/nav.js` can build correct links from any depth without knowing the directory layout.

## Editing

Every page is hand-written HTML — no generator, no templates, no framework. That is deliberate:
the site has to keep working from `file://` with no toolchain. If you add a lesson, copy the
header/footer from a neighbour, set `data-page` and `data-root` on `<body>`, add the page to the
`PAGES` array in `assets/nav.js` (paths there are always root-relative), and add the unit to
`assets/course-data.js`.

Heading `id`s exist on every `h1`–`h3`, so sections are directly linkable
(`lessons/02-routing.html#the-classic-nacl-mistake`). After editing, regenerate the search corpus and run the
checker:

```bash
python3 tools/build_search_index.py   # search-data.js + index.json
python3 tools/check.py                # links, ids, quiz indices, nav coverage
```

## Keyboard

`⌘K` or `/` opens search over every section and every error string; `↑`/`↓` and `Enter` navigate.
Quiz answers can be retried, and progress per page is kept in `localStorage`.

## Scope

Values are genericised: account IDs, VPC IDs and subnet IDs are placeholders. Nothing here is
affiliated with Amazon Web Services.
