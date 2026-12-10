# AGENTS.md

Orientation for a coding agent (or a human) editing this repo. Read this before changing
anything; the constraints below are load-bearing, not style preferences.

## What this is

A static, offline teaching site: twenty-four hand-written HTML pages plus vanilla-JS helpers.
Part I teaches the network and Linux underneath — DNS, packets and NAT, TCP, TLS, HTTP,
processes, queues, debugging — from real incidents. Part II puts AWS names on them: VPC, subnets,
CIDR, route tables, NAT, peering, security groups vs NACLs, Route 53, Cloud Map, ECR, ECS,
CloudWatch, Lambda in a VPC, endpoints/PrivateLink, CloudFront and NLB, then re-reads the real
`eldia-axis/deployment/ecs/` Terraform line by line. Values are genericised.

## Run it

```bash
open index.html          # macOS
python3 -m http.server 8765   # any OS; http://localhost:8765
```

There is no build, no package manager, no test runner, no framework.

## Hard constraints

- **`file://` must keep working.** No bundler, no `type="module"`, no `fetch()` for page content,
  no CDN links, no web fonts. Pure relative paths from the repo root.
- **No external requests.** `assets/nav.js` says "No external requests" and means it. Everything
  the page needs ships in the repo.
- **Vanilla JS only.** Helpers in `assets/` use IIFEs and plain DOM APIs. No jQuery, no build-time transforms.
- **Dark theme via CSS custom properties.** All colours come from `:root` in `assets/style.css`
  (`--bg`, `--panel`, `--ink`, `--muted`, `--line`, `--accent`, `--accent-2`, `--ok`, `--warn`,
  `--bad`). Never hard-code a hex in markup.
- **Pages are hand-edited one by one.** There is no generator. If you find yourself wanting one,
  stop: the ability to open a single `.html` file and change a sentence is the feature.

## Contracts

| Contract | Where | Rule |
|---|---|---|
| Nav | `assets/nav.js` → `PAGES` | A new page must be added here or it is unreachable. Labels are short (Start, The wire, DNS, Packets, TCP, TLS, HTTP, Linux, Queues, Debugging, Foundations, Routing, Route 53, ECS & ECR, Terraform, Playground, The rest, Recap, plus the reference pages). |
| Quiz | any `.quiz[data-answer="<index>"]` with `.opts > button` children and a `.explain` | `data-answer` is a **0-based** index into the buttons. `nav.js` latches `data-done="1"` on first click — one attempt per card. |
| Calculator | `assets/cidr.js` | Expects the input/output element IDs used by `lessons/01-foundations.html`. |
| Playground | `assets/sim.js`, `assets/vpc-sim.js` | Presets cover every injectable failure. A failed AZ leaves the ALB using healthy targets in the remaining zones. The VPC lab keeps Cloud Map DNS, peering or Transit Gateway routes, security groups, ACLs, service health, and the return path as separate checks. |
| Headings | every page | Every `h1`–`h3` carries a slug `id` so sections are linkable. Keep them stable; other pages and `index.json` point at them. |
| Footer | every page | `Values genericized; not affiliated with Amazon Web Services.` |
| Search | `assets/search-data.js` → `window.AFG_SEARCH` | **Generated.** Never hand-edit: run `python3 tools/build_search_index.py`. The corpus must be a JS file, not JSON — `fetch()` of JSON is blocked under `file://`. |
| Chart | inline `<svg class="fc">` | Use the `.box` / `.box-ok` / `.box-bad` / `.box-warn` / `.box-hi`, `.t` / `.s` / `.m`, `.edge` / `.edge-bad` / `.edge-dash`, `.lbl` classes. Every SVG needs `role="img"` and an `aria-label` that states the claim, not the shapes. |
| Chrome | every page | `<script src="assets/theme.js">` in `<head>` (sets `data-theme` before paint); at the end of `<body>`: `course-data.js` → `nav.js` → `course.js`. |
| Shell | `assets/nav.js` | Renders the top bar into `#site-nav` and appends `aside#side-nav` as a **sibling** of `<header>` — inside it, the fixed 58px header clips the sidebar to nothing. The tree is built from `window.COURSE`, so the manifest must exist first. |
| Lesson furniture | `assets/course.js` | Breadcrumb, meta badges, the "In this lesson" timeline, and the right panel (position, You'll learn, Back/Next, arrow keys). Only for pages listed in the manifest. |
| Theme | `assets/style.css` | Light is default; dark is `html[data-theme="dark"]` over the same tokens. Never hard-code a colour in a page. Breakpoints: 1400 / 1180 / 640. |

## Page map

| File | Role | Terraform it quotes |
|---|---|---|
| `index.html` | start page: four jobs, running example, lesson + reference tiles | — |
| `lessons/fund-01-wire.html` … `fund-09-debug.html` | Units 1–9 — the wire, DNS, packets/NAT, TCP, TLS, HTTP, Linux, queues, debugging; 48 steps, 19 quizzes | — |
| `lessons/00-from-scratch.html` | Unit 10 — sockets, DNS, handshakes, before any AWS noun; 8 steps, 3 quizzes | — |
| `lessons/01-foundations.html` | Unit 11 — region/AZ/VPC/subnet, CIDR calculator, reserved IPs, Fargate vs EC2+Spot | — |
| `lessons/02-routing.html` | Unit 12 — route tables, IGW/NAT, peering vs TGW, SG vs NACL | — |
| `lessons/03-dns.html` | Unit 13 — public/private zones, aliases, policies, ECS Service Discovery | — (quotes `envrc.uat` namespace var) |
| `lessons/04-containers.html` | Unit 14 — ECR, ECS, capacity providers, two IAM roles, CloudWatch | `ecr.tf`, `ecs_task_definition.tf` |
| `lessons/05-terraform.html` | Unit 15 — annotated `deployment/ecs/*.tf`, 9 sections | `backend.tf`, `variables.tf`, `envrc.uat`, `vpc.tf`, `sg.tf`, `ecr.tf`, `ecs_cluster.tf`, `ecs_service.tf`, `ecs_task_definition.tf`, `alb.tf` |
| `lessons/06-simulator.html` | Unit 16 — browser request path, AZ failover, Cloud Map, VPC peering vs Transit Gateway, ACLs, security groups, and service failures | — |
| `lessons/08-estate.html` | Unit 17 — Lambda in a VPC, endpoints/PrivateLink, CloudFront, NLB | — |
| `lessons/07-recap.html` | Unit 18 — mental model, decision tree, 5-question final | — |
| `reference/diagnostics.html` | reference — 13 error strings → layer → ordered checks, decision ladder, OS↔AWS table | — |
| `reference/secrets.html` | reference — `environment` vs `secrets`, resolution path, rotation, KMS | task-def `secrets` shape |
| `reference/deploy.html` | reference — task lifecycle, the two percentages, circuit breaker, the two autoscalers | `deployment_configuration` |
| `reference/data.html` | reference — RDS subnet groups, EFS mount targets, brokers, cache | `sg.tf` data-tier groups |
| `reference/variables.html` | reference — `TF_VAR_*` → resource, list-order contract, booleans as strings | `envrc.uat`, `variables.tf` |

### Layout contract

Only `index.html` lives at the repository root (GitHub Pages needs it there). Everything else is one
level down, in `lessons/` or `reference/`.

- Every `<body>` carries `data-page="<root-relative path>"` and `data-root=""` or `data-root="../"`.
- Hrefs in `assets/nav.js` `PAGES` / `MORE` are **always root-relative** (`lessons/02-routing.html`),
  never bare filenames; the script prefixes `ROOT` at render time.
- The search corpus stores root-relative `p` values too, and the panel prefixes `ROOT` before linking.
- A new page in a deeper directory would need `data-root="../../"` and nothing else in the JS.

### Course contract

The learning order is data, not markup: `assets/course-data.js` is strict JSON with 18 units in two parts
(part I fundamentals 1–9, part II the AWS guide 10–18), each
`{id, label, title, page, minutes, summary, learn[], steps[{id,title}]}`.

- A unit's `steps` must equal the `h2` ids on its page, **in order**. `tools/check.py` rule 7 fails otherwise.
- Every unit page must be in `assets/nav.js` `PAGES` (rule 5 covers the reverse direction).
- Progress lives in `localStorage` under `afg.course.v1` as `{done:[unit#step], last:"unit#step"}`.
- To add a step: add the `h2` to the page, add the same id to the manifest, run `make check`.
- The engine mounts itself: `.course-bar`, `.course-rail` and `.course-next` are created by
  `course.js`, never written by hand in a page. Adding a page needs only the two `course*.js` tags.

## Verification before you commit

```bash
for f in assets/*.js; do node --check "$f"; done           # JS parses
python3 tools/build_search_index.py                        # regenerate corpus + index.json
python3 tools/check.py                                     # links (recursive), ids, quizzes, nav, generated files
```

`tools/check.py` exits non-zero on a broken relative `href`/`src`, a duplicate heading `id`, a
`data-answer` index that is out of range, a nav entry that does not exist, or — the one that rots
silently — a `search-data.js` / `index.json` that no longer matches the pages. Run it; do not eyeball
links.

## Content index (where a term is explained)

| Term | Page |
|---|---|
| Alias record | `lessons/03-dns.html#alias-records` |
| Availability Zone | `lessons/01-foundations.html#region-availability-zone-vpc-subnet` |
| Capacity provider (EC2 + Spot, Fargate) | `lessons/04-containers.html#compute-this-deployment-is-ec2-spot-not-fargate`, `lessons/05-terraform.html#6-the-ecs-cluster-and-capacity-providers` |
| CIDR / prefix / usable hosts | `lessons/01-foundations.html#reading-a-cidr-block`, `assets/cidr.js` |
| Cloud Map / Service Discovery | `lessons/03-dns.html#ecs-service-discovery-the-private-zone-you-get-for-free` |
| CloudWatch logs, metrics, alarms | `lessons/04-containers.html#cloudwatch-seeing-what-happened`, `lessons/05-terraform.html#9-cloudwatch-alarms-and-notifications` |
| ECR images, tag mutability | `lessons/04-containers.html#ecr-storing-the-image`, `lessons/05-terraform.html#5-ecr-one-repository-per-service` |
| ECS clusters, services, task definitions | `lessons/04-containers.html#ecs-running-the-image`, `lessons/05-terraform.html#6-the-ecs-cluster-and-capacity-providers` |
| ECS Exec | `lessons/05-terraform.html#7-the-ecs-service-placement-networking-rolling-deploys` |
| Elastic IP / NAT EIP | `lessons/01-foundations.html#private-ip-public-ip-elastic-ip-nat-eip` |
| IAM execution role vs task role | `lessons/04-containers.html#the-two-iam-roles` |
| Internet gateway vs NAT gateway | `lessons/02-routing.html#internet-gateway-vs-nat-gateway` |
| Network ACL | `lessons/02-routing.html#security-groups-vs-network-acls` |
| Private vs public subnet | `lessons/01-foundations.html#region-availability-zone-vpc-subnet` |
| Reserved addresses | `lessons/01-foundations.html#why-ip-addressing-is-the-foundation` |
| Route table / longest prefix | `lessons/02-routing.html#route-tables` |
| Route 53 hosted zones, routing policies | `lessons/03-dns.html` |
| Security group | `lessons/02-routing.html#security-groups-vs-network-acls`, `lessons/05-terraform.html#4-security-groups-the-firewall-rules` |
| Service discovery and VPC-to-VPC reachability | `lessons/06-simulator.html#private-vpc-to-vpc-calls` |
| Terraform backend / state | `lessons/05-terraform.html#1-provider-and-backend-where-the-state-lives` |
| Transit Gateway vs peering | `lessons/02-routing.html#vpc-peering-vs-transit-gateway` |
| VPC peering (overlap, transitivity) | `lessons/01-foundations.html#why-overlapping-cidrs-break-connectivity`, `lessons/05-terraform.html#3-vpc-peering-is-present-but-switched-off` |
| 503 / target health | `lessons/04-containers.html#ecs-running-the-image`, `lessons/06-simulator.html`, `lessons/07-recap.html#worked-example-running-tasks-but-users-see-503` |
| Error strings verbatim | `reference/diagnostics.html#the-errors-verbatim` |
| `environment` vs `secrets`, rotation | `reference/secrets.html#two-kinds-of-configuration`, `reference/secrets.html#rotation-and-why-it-does-not-reach-a-running-task` |
| Circuit breaker, deploy percentages | `reference/deploy.html#the-two-percentages`, `reference/deploy.html#the-circuit-breaker` |
| RDS subnet group, EFS mount target, NFS | `reference/data.html#rds`, `reference/data.html#efs` |
| List order as a contract | `reference/variables.html#order-is-a-contract` |

## Known gaps (deliberate, tracked)

No `LICENSE` — the owner has not chosen one. Two workflows: `check.yml` (static checks on every push)
and `pages.yml` (the same checks, then deploy to GitHub Pages). Content is
hard-coded HTML, so a lesson edit is a per-file edit by design. `index.json` is generated by hand
from the pages; regenerate it when headings change.
