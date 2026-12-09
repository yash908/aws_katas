/* The course manifest: what to read, in what order, one step at a time.
   Strict JSON — tools/check.py rule 7 compares every unit's steps to the
   h2 ids on its page, so the map cannot drift from the site. */
window.COURSE = {
  "version": 1,
  "units": [
    {
      "id": "scratch",
      "label": "Unit 1 · Before AWS",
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
      ]
    },
    {
      "id": "vpc",
      "label": "Unit 2 · The network",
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
      ]
    },
    {
      "id": "packets",
      "label": "Unit 3 · Packets",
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
      ]
    },
    {
      "id": "names",
      "label": "Unit 4 · Names",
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
      ]
    },
    {
      "id": "compute",
      "label": "Unit 5 · Compute",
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
      ]
    },
    {
      "id": "terraform",
      "label": "Unit 6 · The Terraform",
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
      ]
    },
    {
      "id": "lab",
      "label": "Unit 7 · Lab",
      "title": "Break it on purpose",
      "page": "lessons/06-simulator.html",
      "minutes": 6,
      "summary": "Twelve controls, one packet. Turn one off and watch which layer stops it — the fastest way to make the four jobs instinctive.",
      "learn": [
        "the layer order to check when something times out",
        "how a 503 differs from a timeout differs from refused",
        "what each broken control actually breaks"
      ],
      "steps": [
        {
          "id": "the-layer-order-to-check",
          "title": "The layer order to check"
        }
      ]
    },
    {
      "id": "debrief",
      "label": "Unit 8 · Debrief",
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
      ]
    }
  ]
};
