# AGENTS.md

Orientation for a coding agent (or a human) editing this repo. Read this before changing
anything; the constraints below are load-bearing, not style preferences.

## What this is

A static, offline teaching site: eight hand-written HTML pages plus three vanilla-JS helpers.
It explains AWS networking and containers — VPC, subnets, CIDR, route tables, NAT, peering,
security groups vs NACLs, Route 53, Cloud Map, ECR, ECS, CloudWatch, and the two ECS IAM roles —
then re-reads the real `eldia-axis/deployment/ecs/` Terraform line by line. Values are genericised.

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
- **Vanilla JS only.** Three IIFEs in `assets/`. No jQuery, no build-time transforms.
- **Dark theme via CSS custom properties.** All colours come from `:root` in `assets/style.css`
  (`--bg`, `--panel`, `--ink`, `--muted`, `--line`, `--accent`, `--accent-2`, `--ok`, `--warn`,
  `--bad`). Never hard-code a hex in markup.
- **Pages are hand-edited one by one.** There is no generator. If you find yourself wanting one,
  stop: the ability to open a single `.html` file and change a sentence is the feature.

## Contracts

| Contract | Where | Rule |
|---|---|---|
| Nav | `assets/nav.js` → `PAGES` | A new page must be added here or it is unreachable. Labels are short (Start, Foundations, Routing, Route 53, ECS & ECR, Terraform, Simulator, Recap). |
| Quiz | any `.quiz[data-answer="<index>"]` with `.opts > button` children and a `.explain` | `data-answer` is a **0-based** index into the buttons. `nav.js` latches `data-done="1"` on first click — one attempt per card. |
| Calculator | `assets/cidr.js` | Expects the input/output element IDs used by `foundations.html`. |
| Simulator | `assets/sim.js` | `CONTROLS` order is the trace order; the first disabled control wins. Add a preset for every new failure mode you teach. |
| Headings | every page | Every `h1`–`h3` carries a slug `id` so sections are linkable. Keep them stable; other pages and `index.json` point at them. |
| Footer | every page | `Values genericized; not affiliated with Amazon Web Services.` |
| Search | `assets/search-data.js` → `window.AFG_SEARCH` | **Generated.** Never hand-edit: run `python3 tools/build_search_index.py`. The corpus must be a JS file, not JSON — `fetch()` of JSON is blocked under `file://`. |
| Chart | inline `<svg class="fc">` | Use the `.box` / `.box-ok` / `.box-bad` / `.box-warn` / `.box-hi`, `.t` / `.s` / `.m`, `.edge` / `.edge-bad` / `.edge-dash`, `.lbl` classes. Every SVG needs `role="img"` and an `aria-label` that states the claim, not the shapes. |

## Page map

| File | Role | Terraform it quotes |
|---|---|---|
| `index.html` | start page: four jobs, running example, lesson tiles | — |
| `foundations.html` | Lesson 1 — region/AZ/VPC/subnet, CIDR calculator, reserved IPs, Fargate vs EC2+Spot | — |
| `routing.html` | Lesson 2 — route tables, IGW/NAT, peering vs TGW, SG vs NACL | — |
| `dns.html` | Lesson 3 — public/private zones, aliases, policies, ECS Service Discovery | — (quotes `envrc.uat` namespace var) |
| `containers.html` | Lesson 4 — ECR, ECS, capacity providers, two IAM roles, CloudWatch | `ecr.tf`, `ecs_task_definition.tf` |
| `terraform.html` | Lesson 5 — annotated `deployment/ecs/*.tf`, 9 sections | `backend.tf`, `variables.tf`, `envrc.uat`, `vpc.tf`, `sg.tf`, `ecr.tf`, `ecs_cluster.tf`, `ecs_service.tf`, `ecs_task_definition.tf`, `alb.tf` |
| `simulator.html` | Lesson 6 — 12-control packet-path simulator | — |
| `recap.html` | mental model, decision tree, 5-question final | — |
| `diagnostics.html` | reference — 13 error strings → layer → ordered checks, decision ladder, OS↔AWS table | — |
| `secrets.html` | reference — `environment` vs `secrets`, resolution path, rotation, KMS | task-def `secrets` shape |
| `deploy.html` | reference — task lifecycle, the two percentages, circuit breaker, the two autoscalers | `deployment_configuration` |
| `data.html` | reference — RDS subnet groups, EFS mount targets, brokers, cache | `sg.tf` data-tier groups |
| `variables.html` | reference — `TF_VAR_*` → resource, list-order contract, booleans as strings | `envrc.uat`, `variables.tf` |

## Verification before you commit

```bash
for f in assets/*.js; do node --check "$f"; done           # JS parses
python3 tools/build_search_index.py                        # regenerate corpus + index.json
python3 tools/check.py                                     # links, ids, quiz indices, nav coverage
```

`tools/check.py` exits non-zero on a broken relative `href`/`src`, a duplicate heading `id`, a
`data-answer` index that is out of range, a nav entry that does not exist, or — the one that rots
silently — a `search-data.js` / `index.json` that no longer matches the pages. Run it; do not eyeball
links.

## Content index (where a term is explained)

| Term | Page |
|---|---|
| Alias record | `dns.html#alias-records` |
| Availability Zone | `foundations.html#region-availability-zone-vpc-subnet` |
| Capacity provider (EC2 + Spot, Fargate) | `containers.html#compute-this-deployment-is-ec2-spot-not-fargate`, `terraform.html#6-the-ecs-cluster-and-capacity-providers` |
| CIDR / prefix / usable hosts | `foundations.html#reading-a-cidr-block`, `assets/cidr.js` |
| Cloud Map / Service Discovery | `dns.html#ecs-service-discovery-the-private-zone-you-get-for-free` |
| CloudWatch logs, metrics, alarms | `containers.html#cloudwatch-seeing-what-happened`, `terraform.html#9-cloudwatch-alarms-and-notifications` |
| ECR images, tag mutability | `containers.html#ecr-storing-the-image`, `terraform.html#5-ecr-one-repository-per-service` |
| ECS clusters, services, task definitions | `containers.html#ecs-running-the-image`, `terraform.html#6-the-ecs-cluster-and-capacity-providers` |
| ECS Exec | `terraform.html#7-the-ecs-service-placement-networking-rolling-deploys` |
| Elastic IP / NAT EIP | `foundations.html#private-ip-public-ip-elastic-ip-nat-eip` |
| IAM execution role vs task role | `containers.html#the-two-iam-roles` |
| Internet gateway vs NAT gateway | `routing.html#internet-gateway-vs-nat-gateway` |
| Network ACL | `routing.html#security-groups-vs-network-acls` |
| Private vs public subnet | `foundations.html#region-availability-zone-vpc-subnet` |
| Reserved addresses | `foundations.html#why-ip-addressing-is-the-foundation` |
| Route table / longest prefix | `routing.html#route-tables` |
| Route 53 hosted zones, routing policies | `dns.html` |
| Security group | `routing.html#security-groups-vs-network-acls`, `terraform.html#4-security-groups-the-firewall-rules` |
| Terraform backend / state | `terraform.html#1-provider-and-backend-where-the-state-lives` |
| Transit Gateway vs peering | `routing.html#vpc-peering-vs-transit-gateway` |
| VPC peering (overlap, transitivity) | `foundations.html#why-overlapping-cidrs-break-connectivity`, `terraform.html#3-vpc-peering-is-present-but-switched-off` |
| 503 / target health | `containers.html#ecs-running-the-image`, `simulator.html`, `recap.html#worked-example-running-tasks-but-users-see-503` |
| Error strings verbatim | `diagnostics.html#the-errors-verbatim` |
| `environment` vs `secrets`, rotation | `secrets.html#two-kinds-of-configuration`, `secrets.html#rotation-and-why-it-does-not-reach-a-running-task` |
| Circuit breaker, deploy percentages | `deploy.html#the-two-percentages`, `deploy.html#the-circuit-breaker` |
| RDS subnet group, EFS mount target, NFS | `data.html#rds`, `data.html#efs` |
| List order as a contract | `variables.html#order-is-a-contract` |

## Known gaps (deliberate, tracked)

No `LICENSE` — the owner has not chosen one. Two workflows: `check.yml` (static checks on every push)
and `pages.yml` (the same checks, then deploy to GitHub Pages). Content is
hard-coded HTML, so a lesson edit is a per-file edit by design. `index.json` is generated by hand
from the pages; regenerate it when headings change.
