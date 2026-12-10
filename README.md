# AWS Field Guide — how AWS actually works, from the wire up

An offline course on the AWS network and container stack, written against the
`eldia-axis` deployment so every idea lands on a real file. No build step, no dependencies,
no network calls — open `index.html` and it works.

**Start here → [`index.html`](index.html)**

```bash
open index.html                      # macOS, straight from disk
# or
python3 -m http.server 8765          # http://localhost:8765
```

## Hosted copy

`.github/workflows/pages.yml` publishes the site to GitHub Pages on every push to `main`, after the
same checks CI runs. One-time setup in the repository: **Settings → Pages → Build and deployment →
Source: GitHub Actions**.

```
https://<owner>.github.io/aws_katas/
```

Every link in the pages is relative, so the sub-path works without any rewriting. The published
artifact contains only the `.html` pages, `assets/` and `index.json` — not `tools/`, not this README.

Two things to know before enabling it: on a **private** repository, Pages requires a plan that allows
it, and turning Pages on **publishes the content publicly** regardless of the repository's visibility.

## What's inside

## Look and feel

Paper-and-ink theme: warm paper, JetBrains Mono throughout (vendored in `assets/fonts/`, OFL 1.1, so
the page still works offline), thin ink rules, and a hard offset shadow on anything pressable. Colour
carries meaning only — green allowed, orange caution, rose blocked. A dark palette ships with it:
the toggle lives in the top bar, the choice is remembered, and the OS preference is the default.
Wide screens get a three-column deck: the course tree, the lesson, and a sticky panel with where you are,
what you'll learn, and Back / Next — the arrow keys do the same.

## The course

Seventeen units in two parts — nine fundamentals, then eight AWS — 99 steps, one idea per step. `assets/course-data.js` holds the order; the syllabus at
[`index.html`](index.html) renders it with per-unit progress, and every lesson page carries a
"Unit n of 8 · Step k of m" bar and a sticky **Next** button that marks the step done.

Read it in order, or jump — the reference pages are deliberately outside the path.


| # | Page | What it covers |
|---|---|---|
| — | [`index.html`](index.html) | The four jobs, the running example, lesson index |
| 0 | [`00-from-scratch`](lessons/00-from-scratch.html) | Two machines, a name, a socket, a handshake — no AWS nouns yet |
| 1 | [`01-foundations`](lessons/01-foundations.html) | Region/AZ/VPC/subnet, CIDR maths, reserved IPs, Fargate vs EC2+Spot |
| 2 | [`02-routing`](lessons/02-routing.html) | Route tables, IGW vs NAT, peering vs Transit Gateway, SGs vs NACLs |
| 3 | [`03-dns`](lessons/03-dns.html) | Public/private zones, alias records, routing policies, Cloud Map |
| 4 | [`04-containers`](lessons/04-containers.html) | ECR, ECS, capacity providers, the two IAM roles, CloudWatch |
| 5 | [`05-terraform`](lessons/05-terraform.html) | `deployment/ecs/*.tf` read line by line, values genericised |
| 6 | [`06-simulator`](lessons/06-simulator.html) | Trace browser and VPC-to-VPC requests, fail a zone or dependency, and diagnose it |
| — | [`07-recap`](lessons/07-recap.html) | Mental model, decision tree, five quiz questions |

Reference pages, for looking things up rather than reading in order:

| Page | Use it when |
|---|---|
| [`reference/diagnostics`](reference/diagnostics.html) | something is broken — 13 real error strings mapped to the layer that owns them |
| [`reference/secrets`](reference/secrets.html) | config, secrets, rotation, KMS, "it died before logging anything" |
| [`reference/deploy`](reference/deploy.html) | a deploy or a scale-out will not settle |
| [`reference/data`](reference/data.html) | RDS / EFS / broker / cache connectivity |
| [`reference/variables`](reference/variables.html) | an `envrc` value is doing something you did not expect |

54 multiple-choice questions across 20 pages, each with a written explanation.

## Repo layout

```
index.html                 start page — the only page that must stay at the root
lessons/
  00-from-scratch.html     sockets, DNS, handshakes, before any AWS noun
  01-foundations.html      VPCs, subnets, CIDR, reserved IPs
  02-routing.html          route tables, IGW/NAT, peering, SG vs NACL
  03-dns.html              Route 53, hosted zones, Cloud Map
  04-containers.html       ECR, ECS, capacity providers, IAM roles
  05-terraform.html        deployment/ecs/*.tf annotated
  06-simulator.html        interactive request and failure playground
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
  vpc-sim.js               Cloud Map, peering, Transit Gateway, and return-path simulator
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
header/footer from a neighbour, set `data-page` and `data-root` on `<body>`, and add the page to the
`PAGES` array in `assets/nav.js` (paths there are always root-relative).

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
