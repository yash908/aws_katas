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

20 multiple-choice questions across five pages, each with a written explanation.

## Repo layout

```
index.html  foundations.html  routing.html  dns.html
containers.html  terraform.html  simulator.html  recap.html
assets/
  style.css   single stylesheet, dark theme
  nav.js      builds the header nav, wires the quiz cards
  cidr.js     CIDR calculator
  sim.js      12-control packet-path simulator
AGENTS.md     orientation for coding agents working in this repo
index.json    machine-readable map: pages, headings, quizzes, Terraform refs
```

## Editing

Every page is hand-written HTML — no generator, no templates, no framework. That is deliberate:
the site has to keep working from `file://` with no toolchain. If you add a lesson, copy the
header/footer from a neighbour and add the page to the `PAGES` array in `assets/nav.js`.

Heading `id`s exist on every `h1`–`h3`, so sections are directly linkable
(`routing.html#the-classic-nacl-mistake`).

## Scope

Values are genericised: account IDs, VPC IDs and subnet IDs are placeholders. Nothing here is
affiliated with Amazon Web Services.
