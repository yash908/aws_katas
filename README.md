# AWS Field Guide — how AWS actually works, from the wire up

An offline, eight-page course on the AWS network and container stack, written against the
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

| # | Page | What it covers |
|---|---|---|
| — | [`index.html`](index.html) | The four jobs, the running example, lesson index |
| 1 | [`foundations.html`](foundations.html) | Region/AZ/VPC/subnet, CIDR maths, reserved IPs, Fargate vs EC2+Spot |
| 2 | [`routing.html`](routing.html) | Route tables, IGW vs NAT, peering vs Transit Gateway, SGs vs NACLs |
| 3 | [`dns.html`](dns.html) | Public/private zones, alias records, routing policies, Cloud Map |
| 4 | [`containers.html`](containers.html) | ECR, ECS, capacity providers, the two IAM roles, CloudWatch |
| 5 | [`terraform.html`](terraform.html) | `deployment/ecs/*.tf` read line by line, values genericised |
| 6 | [`simulator.html`](simulator.html) | Break a layer, watch where the packet stops |
| — | [`recap.html`](recap.html) | Mental model, decision tree, five quiz questions |

Reference pages, for looking things up rather than reading in order:

| Page | Use it when |
|---|---|
| [`diagnostics.html`](diagnostics.html) | something is broken — 13 real error strings mapped to the layer that owns them |
| [`secrets.html`](secrets.html) | config, secrets, rotation, KMS, "it died before logging anything" |
| [`deploy.html`](deploy.html) | a deploy or a scale-out will not settle |
| [`data.html`](data.html) | RDS / EFS / broker / cache connectivity |
| [`variables.html`](variables.html) | an `envrc` value is doing something you did not expect |

32 multiple-choice questions across nine pages, each with a written explanation.

## Repo layout

```
index.html  foundations.html  routing.html  dns.html  containers.html
terraform.html  simulator.html  recap.html
diagnostics.html  secrets.html  deploy.html  data.html  variables.html
assets/
  style.css        single stylesheet: dark theme, flowcharts, error cards, print
  nav.js           nav, quiz engine, offline search
  search-data.js   generated corpus (window.AFG_SEARCH) — do not edit by hand
  cidr.js          CIDR calculator
  sim.js           12-control packet-path simulator
tools/
  check.py                 links, heading ids, quiz answer indices, nav coverage
  build_search_index.py    regenerates assets/search-data.js + index.json
AGENTS.md     orientation for coding agents working in this repo
index.json    machine-readable map: pages, headings, quizzes, Terraform refs
```

## Editing

Every page is hand-written HTML — no generator, no templates, no framework. That is deliberate:
the site has to keep working from `file://` with no toolchain. If you add a lesson, copy the
header/footer from a neighbour and add the page to the `PAGES` array in `assets/nav.js`.

Heading `id`s exist on every `h1`–`h3`, so sections are directly linkable
(`routing.html#the-classic-nacl-mistake`). After editing, regenerate the search corpus and run the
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
