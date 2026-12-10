/* The course manifest: what to read, in what order, one step at a time.
   Strict JSON — tools/check.py rule 7 compares every unit's steps to the
   h2 ids on its page, so the map cannot drift from the site. */
window.COURSE = {
  "version": 1,
  "units": [
    {
      "id": "wire",
      "label": "Unit 1 · The wire",
      "title": "The wire underneath",
      "page": "lessons/fund-01-wire.html",
      "minutes": 12,
      "summary": "Six things must be true for one request. This unit draws the whole path once — resolver, packets, TCP, TLS, HTTP, process — before any of it gets an AWS name.",
      "learn": [
        "the six questions every request asks",
        "the entire path in one diagram",
        "why evidence beats naming a layer"
      ],
      "part": "I",
      "steps": [
        {
          "id": "the-request",
          "title": "One request, no cloud"
        },
        {
          "id": "the-path",
          "title": "The path, once"
        },
        {
          "id": "how-this-reads",
          "title": "How this part reads"
        }
      ]
    },
    {
      "id": "dns-deep",
      "label": "Unit 2 · DNS",
      "title": "DNS from the root down",
      "page": "lessons/fund-02-dns.html",
      "minutes": 20,
      "summary": "The delegation tree from root to TLD to authoritative nameserver, what a resolver caches and for how long, and why a TTL decides how fast a failover actually happens.",
      "learn": [
        "recursion vs iteration, and who caches what",
        "record types that matter in practice",
        "private zones, split-horizon, and the weighted policy that pinned traffic"
      ],
      "part": "I",
      "steps": [
        {
          "id": "the-question",
          "title": "A name is a question, not a thing"
        },
        {
          "id": "root-tld-authoritative",
          "title": "Root, TLD, authoritative: the delegation chain"
        },
        {
          "id": "recursion-and-ttl",
          "title": "Recursion, caching, and the TTL that decides your failover"
        },
        {
          "id": "records-that-matter",
          "title": "The six records you will actually meet"
        },
        {
          "id": "private-zones-and-split-horizon",
          "title": "Private zones, Cloud Map, and split-horizon DNS"
        },
        {
          "id": "case-the-policy-that-pinned-traffic",
          "title": "Case: the policy that pinned traffic to one box"
        }
      ]
    },
    {
      "id": "packets-deep",
      "label": "Unit 3 · Packets",
      "title": "Packets, paths and NAT",
      "page": "lessons/fund-03-packets.html",
      "minutes": 20,
      "summary": "Five numbers identify a conversation; subnets and routes decide where it goes; NAT rewrites it; firewalls allow or drop it. Includes what a packet capture can and cannot prove.",
      "learn": [
        "reading a five-tuple and an ephemeral port",
        "SNAT, DNAT and why allowlists are egress facts",
        "stateful vs stateless filtering, and MTU black holes"
      ],
      "part": "I",
      "steps": [
        {
          "id": "five-tuple",
          "title": "Five numbers identify a connection"
        },
        {
          "id": "how-a-host-decides",
          "title": "How a host decides where to send"
        },
        {
          "id": "nat-and-ports",
          "title": "NAT: one public address, many conversations"
        },
        {
          "id": "stateful-and-stateless",
          "title": "Stateful and stateless firewalls"
        },
        {
          "id": "mtu-and-black-holes",
          "title": "MTU, fragmentation and the silent black hole"
        },
        {
          "id": "what-a-capture-shows",
          "title": "What a packet capture can and cannot tell you"
        }
      ]
    },
    {
      "id": "tcp",
      "label": "Unit 4 · TCP",
      "title": "TCP, the part that bites",
      "page": "lessons/fund-04-tcp.html",
      "minutes": 20,
      "summary": "Handshake, retransmits that lie, TIME-WAIT and port exhaustion, keep-alive and pools, listen backlogs. The unit the connection-timeout incident was written from.",
      "learn": [
        "why retransmits are not proof of a bad network",
        "how a client per request exhausts ports",
        "three commands that split a request into layers"
      ],
      "part": "I",
      "steps": [
        {
          "id": "three-packets",
          "title": "Three packets before a byte of data"
        },
        {
          "id": "when-retransmits-lie",
          "title": "When retransmits lie"
        },
        {
          "id": "time-wait-and-ports",
          "title": "TIME_WAIT, CLOSE_WAIT and running out of ports"
        },
        {
          "id": "keep-alive-and-pools",
          "title": "Keep-alive and connection pools"
        },
        {
          "id": "backlog-and-accept-queue",
          "title": "Backlogs and accept queues"
        },
        {
          "id": "three-commands",
          "title": "One command, three layers"
        }
      ]
    },
    {
      "id": "tls",
      "label": "Unit 5 · TLS",
      "title": "TLS without the mystique",
      "page": "lessons/fund-05-tls.html",
      "minutes": 16,
      "summary": "Three promises, one handshake, and four failures you will actually meet: expired, wrong name, incomplete chain, no shared protocol. Plus the one command that shows all of them.",
      "learn": [
        "what SNI does and why IP-only clients break",
        "chain of trust and why fresh containers fail",
        "reading openssl s_client output"
      ],
      "part": "I",
      "steps": [
        {
          "id": "what-tls-promises",
          "title": "What TLS actually promises"
        },
        {
          "id": "the-handshake-and-sni",
          "title": "The handshake, SNI, and the part everyone forgets"
        },
        {
          "id": "chain-of-trust",
          "title": "Chain of trust, expiry and rotation"
        },
        {
          "id": "four-failures",
          "title": "Four TLS failures and what they mean"
        },
        {
          "id": "inspecting-a-handshake",
          "title": "Inspecting a handshake"
        }
      ]
    },
    {
      "id": "http",
      "label": "Unit 6 · HTTP",
      "title": "HTTP at the edge",
      "page": "lessons/fund-06-http.html",
      "minutes": 20,
      "summary": "Status codes and who writes them, timeout budgets that disagree, retries that multiply, load balancers and health checks, and the WAF/IP-allowlist work that dominates our channels.",
      "learn": [
        "499/502/503/504 and which component authored each",
        "connect vs read vs idle timeouts",
        "why the same NAT address appears in every allowlist"
      ],
      "part": "I",
      "steps": [
        {
          "id": "the-request",
          "title": "The request, and the parts a proxy rewrites"
        },
        {
          "id": "who-blames-whom",
          "title": "499, 502, 503, 504: who is blaming whom"
        },
        {
          "id": "timeouts-are-a-budget",
          "title": "Timeouts are a budget, not a switch"
        },
        {
          "id": "retries-multiply",
          "title": "Retries turn a blip into an outage"
        },
        {
          "id": "balancers-and-health-checks",
          "title": "ALB, NLB, health checks and the path through nginx"
        },
        {
          "id": "waf-and-allowlists",
          "title": "WAF, rate limits and the IP allowlist economy"
        }
      ]
    },
    {
      "id": "linux",
      "label": "Unit 7 · Linux",
      "title": "The Linux under the service",
      "page": "lessons/fund-07-linux.html",
      "minutes": 20,
      "summary": "Processes and threads, load average and cgroup throttling, RSS and the OOM killer, file descriptors as sockets, inodes and deleted-open files — one screen per symptom.",
      "learn": [
        "what load average and CPU steal actually mean",
        "why memory grows with uptime",
        "the descriptor limit behind worker_connections"
      ],
      "part": "I",
      "steps": [
        {
          "id": "process-and-thread",
          "title": "Processes, threads and what the kernel schedules"
        },
        {
          "id": "cpu-and-throttling",
          "title": "CPU: load average, quotas and throttling"
        },
        {
          "id": "memory-and-the-oom-killer",
          "title": "RSS, page cache, arenas and the OOM killer"
        },
        {
          "id": "file-descriptors",
          "title": "Everything is a file descriptor"
        },
        {
          "id": "disk-and-inodes",
          "title": "Disk, inodes and the full-disk bug"
        },
        {
          "id": "one-screen-per-symptom",
          "title": "One screen per symptom"
        }
      ]
    },
    {
      "id": "queues",
      "label": "Unit 8 · Queues",
      "title": "Queues, latency and load",
      "page": "lessons/fund-08-queues.html",
      "minutes": 16,
      "summary": "Little's law and the knee, pool starvation, garbage-collection pauses, autoscaling lag, and why p99 is the only latency number that describes your worst users.",
      "learn": [
        "why latency explodes near saturation",
        "bulkheads vs bigger queues",
        "what to scale on instead of CPU"
      ],
      "part": "I",
      "steps": [
        {
          "id": "littles-law",
          "title": "Little's law and the knee of the curve"
        },
        {
          "id": "pools-starve",
          "title": "Pools starve quietly"
        },
        {
          "id": "the-pauses-you-cannot-see",
          "title": "The pauses you cannot see"
        },
        {
          "id": "autoscaling-lags",
          "title": "Autoscaling lags the thing it is scaling"
        },
        {
          "id": "percentiles",
          "title": "p99 is the user you have not met"
        }
      ]
    },
    {
      "id": "debug",
      "label": "Unit 9 · Debugging",
      "title": "Debugging a stranger's incident",
      "page": "lessons/fund-09-debug.html",
      "minutes": 18,
      "summary": "The method — path, layer, cheapest evidence, bisect, write down the negatives — then three worked incidents and a four-thread capstone to practise on.",
      "learn": [
        "a symptom-to-first-check table you can keep",
        "three incidents, three different layers",
        "the three-line postmortem"
      ],
      "part": "I",
      "steps": [
        {
          "id": "the-method",
          "title": "The method: path, layer, evidence"
        },
        {
          "id": "symptom-to-check",
          "title": "Symptom to first check"
        },
        {
          "id": "three-incidents",
          "title": "Three incidents, three layers"
        },
        {
          "id": "the-three-line-postmortem",
          "title": "The three-line postmortem"
        },
        {
          "id": "capstone",
          "title": "Capstone: four threads, your call"
        }
      ]
    },
    {
      "id": "scratch",
      "label": "Unit 10 · Before AWS",
      "title": "Before AWS: one request between two machines",
      "page": "lessons/00-from-scratch.html",
      "minutes": 9,
      "summary": "No VPC, no load balancer, no cloud. Just two programs and a wire — the six things that happen on every request, and the OS calls behind each one.",
      "learn": [
        "what a request is at the socket level",
        "why names exist and how a resolver works",
        "which of the six steps a firewall can break"
      ],
      "steps": [
        {
          "id": "two-machines",
          "title": "Two programs, one message"
        },
        {
          "id": "the-name",
          "title": "Names are for people, addresses are for packets"
        },
        {
          "id": "the-socket",
          "title": "A socket is an address, a port, and a promise"
        },
        {
          "id": "the-handshake",
          "title": "TCP, TLS, and where the milliseconds go"
        },
        {
          "id": "the-program",
          "title": "The server is a loop"
        },
        {
          "id": "the-database",
          "title": "The request needs something to remember"
        },
        {
          "id": "the-map",
          "title": "Every one of these has an AWS name"
        },
        {
          "id": "check-yourself",
          "title": "Check yourself"
        }
      ],
      "part": "II"
    },
    {
      "id": "vpc",
      "label": "Unit 11 · The network",
      "title": "VPCs, subnets, and where IP addresses come from",
      "page": "lessons/01-foundations.html",
      "minutes": 12,
      "summary": "Regions and Availability Zones are failure domains before they are anything else. A VPC is an address range you own; subnets carve it up and decide which route table applies.",
      "learn": [
        "what a region and an AZ actually are",
        "how a /16 becomes /24 subnets and why 5 addresses vanish",
        "how a task gets an IP, and why Fargate vs EC2 changes the answer"
      ],
      "steps": [
        {
          "id": "region-availability-zone-vpc-subnet",
          "title": "Region, Availability Zone, VPC, subnet"
        },
        {
          "id": "why-ip-addressing-is-the-foundation",
          "title": "Why IP addressing is the foundation"
        },
        {
          "id": "how-a-resource-gets-an-ip-address",
          "title": "How a resource gets an IP address"
        },
        {
          "id": "fargate-vs-ec2-spot-for-ecs-tasks",
          "title": "Fargate vs EC2+Spot for ECS tasks"
        },
        {
          "id": "why-overlapping-cidrs-break-connectivity",
          "title": "Why overlapping CIDRs break connectivity"
        },
        {
          "id": "check-yourself",
          "title": "Check yourself"
        }
      ],
      "part": "II"
    },
    {
      "id": "packets",
      "label": "Unit 12 · Packets",
      "title": "Routing and security: how a packet moves and what stops it",
      "page": "lessons/02-routing.html",
      "minutes": 10,
      "summary": "A route table answers where; a security group and a NACL answer whether. Reachability needs all three to agree, and each fails with a different symptom.",
      "learn": [
        "longest-prefix match, IGW, NAT, peering, Transit Gateway",
        "stateful security groups vs stateless NACLs",
        "why 'allowed' still times out"
      ],
      "steps": [
        {
          "id": "route-tables",
          "title": "Route tables"
        },
        {
          "id": "security-groups-vs-network-acls",
          "title": "Security groups vs network ACLs"
        },
        {
          "id": "putting-it-together-reachability-needs-all-three",
          "title": "Putting it together: reachability needs all three"
        },
        {
          "id": "check-yourself",
          "title": "Check yourself"
        }
      ],
      "part": "II"
    },
    {
      "id": "names",
      "label": "Unit 13 · Names",
      "title": "Route 53: turning names into addresses",
      "page": "lessons/03-dns.html",
      "minutes": 10,
      "summary": "Resolving is not arriving. A name can resolve perfectly and still have nowhere to go, which is why DNS failures and routing failures look different in practice.",
      "learn": [
        "public vs private hosted zones",
        "alias records and how they differ from CNAMEs",
        "Cloud Map, and the TTL trap after a cutover"
      ],
      "steps": [
        {
          "id": "dns-in-one-sentence",
          "title": "DNS in one sentence"
        },
        {
          "id": "hosted-zones-public-and-private",
          "title": "Hosted zones: public and private"
        },
        {
          "id": "alias-records",
          "title": "Alias records"
        },
        {
          "id": "routing-policies-briefly",
          "title": "Routing policies, briefly"
        },
        {
          "id": "ecs-service-discovery-the-private-zone-you-get-for-free",
          "title": "ECS Service Discovery: the private zone you get for free"
        },
        {
          "id": "check-yourself",
          "title": "Check yourself"
        }
      ],
      "part": "II"
    },
    {
      "id": "compute",
      "label": "Unit 14 · Compute",
      "title": "ECR, ECS, and CloudWatch: store it, run it, watch it",
      "page": "lessons/04-containers.html",
      "minutes": 12,
      "summary": "An image, a task definition, a service, and two different IAM roles. Most 'the task will not start' incidents are one of those four.",
      "learn": [
        "what the execution role does that the task role does not",
        "why a task can be RUNNING and unreachable",
        "the startup sequence and its failure order"
      ],
      "steps": [
        {
          "id": "the-pieces",
          "title": "The pieces"
        },
        {
          "id": "ecr-storing-the-image",
          "title": "ECR: storing the image"
        },
        {
          "id": "ecs-running-the-image",
          "title": "ECS: running the image"
        },
        {
          "id": "the-two-iam-roles",
          "title": "The two IAM roles"
        },
        {
          "id": "cloudwatch-seeing-what-happened",
          "title": "CloudWatch: seeing what happened"
        },
        {
          "id": "startup-sequence-end-to-end",
          "title": "Startup sequence, end to end"
        },
        {
          "id": "check-yourself",
          "title": "Check yourself"
        }
      ],
      "part": "II"
    },
    {
      "id": "terraform",
      "label": "Unit 15 · The Terraform",
      "title": "Your Terraform, read line by line",
      "page": "lessons/05-terraform.html",
      "minutes": 18,
      "summary": "The same concepts, in the actual files. Ten blocks, each annotated, each tied back to the diagram it implements.",
      "learn": [
        "where the state lives and why the VPC is external",
        "what each security group rule is really protecting",
        "the rolling deploy and circuit breaker settings"
      ],
      "steps": [
        {
          "id": "1-provider-and-backend-where-the-state-lives",
          "title": "1. Provider and backend: where the state lives"
        },
        {
          "id": "2-network-inputs-the-vpc-is-external",
          "title": "2. Network inputs: the VPC is external"
        },
        {
          "id": "3-vpc-peering-is-present-but-switched-off",
          "title": "3. VPC peering is present but switched off"
        },
        {
          "id": "4-security-groups-the-firewall-rules",
          "title": "4. Security groups: the firewall rules"
        },
        {
          "id": "5-ecr-one-repository-per-service",
          "title": "5. ECR: one repository per service"
        },
        {
          "id": "6-the-ecs-cluster-and-capacity-providers",
          "title": "6. The ECS cluster and capacity providers"
        },
        {
          "id": "7-the-ecs-service-placement-networking-rolling-deploys",
          "title": "7. The ECS service: placement, networking, rolling deploys"
        },
        {
          "id": "8-the-task-definition-image-roles-health-logs",
          "title": "8. The task definition: image, roles, health, logs"
        },
        {
          "id": "9-cloudwatch-alarms-and-notifications",
          "title": "9. CloudWatch alarms and notifications"
        },
        {
          "id": "check-yourself",
          "title": "Check yourself"
        }
      ],
      "part": "II"
    },
    {
      "id": "lab",
      "label": "Unit 16 · Playground",
      "title": "Trace requests and recreate incidents",
      "page": "lessons/06-simulator.html",
      "minutes": 12,
      "summary": "Trace browser traffic through an ALB and private subnets, then follow a private call from VPC A to VPC B through Cloud Map, Route 53, peering or Transit Gateway, and service discovery.",
      "learn": [
        "where Route 53, the VPC, the load balancer, subnets, and RDS belong",
        "why one unavailable AZ should not take down a multi-AZ service",
        "how discovery, VPC-to-VPC routing, security, and return paths fail separately"
      ],
      "steps": [
        {
          "id": "request-path",
          "title": "A page load is a sequence, not one hop"
        },
        {
          "id": "break-it-on-purpose",
          "title": "Break it like production"
        },
        {
          "id": "private-vpc-to-vpc-calls",
          "title": "Private VPC-to-VPC calls: discovery is not connectivity"
        },
        {
          "id": "the-layer-order-to-check",
          "title": "The layer order to check"
        }
      ],
      "part": "II"
    },
    {
      "id": "estate",
      "label": "Unit 17 · The rest",
      "title": "The rest of the estate",
      "page": "lessons/08-estate.html",
      "minutes": 18,
      "part": "II",
      "summary": "Lambda in a VPC, interface and gateway endpoints, CloudFront as DNS + TLS + cache, and why an NLB keeps the IP that an ALB does not. Four things that appear in almost every real thread.",
      "learn": [
        "why a VPC Lambda has no route to the internet",
        "endpoints vs PrivateLink vs NAT",
        "what a CDN actually keys on, and what an NLB preserves"
      ],
      "steps": [
        {
          "id": "lambda-in-a-vpc",
          "title": "Lambda in a VPC: the timeout with no error"
        },
        {
          "id": "private-link-and-endpoints",
          "title": "Endpoints and PrivateLink: not going through the NAT at all"
        },
        {
          "id": "cloudfront-at-the-edge",
          "title": "CloudFront: a DNS and TLS layer with a cache in front"
        },
        {
          "id": "nlb-versus-alb",
          "title": "NLB: when the IP address is the contract"
        },
        {
          "id": "choosing-the-right-path",
          "title": "Choosing the right path"
        }
      ]
    },
    {
      "id": "debrief",
      "label": "Unit 18 · Debrief",
      "title": "The whole picture, and how to debug it",
      "page": "lessons/07-recap.html",
      "minutes": 10,
      "summary": "One model, one decision tree, and five questions that tell you whether it stuck.",
      "learn": [
        "the four jobs in one sentence each",
        "the decision tree to run against a real incident",
        "where to go next"
      ],
      "steps": [
        {
          "id": "the-mental-model-one-more-time",
          "title": "The mental model, one more time"
        },
        {
          "id": "the-running-example-end-to-end",
          "title": "The running example, end to end"
        },
        {
          "id": "troubleshooting-decision-tree",
          "title": "Troubleshooting decision tree"
        },
        {
          "id": "worked-example-running-tasks-but-users-see-503",
          "title": "Worked example: running tasks, but users see 503"
        },
        {
          "id": "final-self-check",
          "title": "Final self-check"
        },
        {
          "id": "where-to-go-next",
          "title": "Where to go next"
        }
      ],
      "part": "II"
    }
  ]
}
