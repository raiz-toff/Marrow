<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/public/wordmark-dark.svg">
  <img src="docs/public/wordmark.svg" alt="Marrow" width="285" height="45">
</picture>

**Zero drag-and-drop. 100% automated.** Marrow is a declarative TypeScript & Node.js compiler (`marrow-cli`, distinct from Python's `marrow` framework) that turns network topology YAML, Cisco configs, Proxmox clusters, or Docker stacks into self-contained, interactive, offline HTML, SVG, and Retina PNG network diagrams.

[![CI](https://github.com/raiz-toff/Marrow/actions/workflows/ci.yml/badge.svg)](https://github.com/raiz-toff/Marrow/actions/workflows/ci.yml) · **License:** [MIT](LICENSE) · **npm:** [`marrow-cli`](https://www.npmjs.com/package/marrow-cli)

**[Full Documentation](https://marrowdiagram.vercel.app)** · **[Live Showcase](https://marrowdiagram.vercel.app/docs/showcase)** · **[Community Gallery](https://marrowdiagram.vercel.app/docs/showcase/community)** · **[Quickstart](https://marrowdiagram.vercel.app/docs/getting-started/quickstart)** · **[38 shadcn/ui Components](https://marrowdiagram.vercel.app/docs/ui)**

<!-- Exported from docs/demos/tiered.yaml with the diagram's own Export → Export SVG, once per theme. -->
<p align="center">
  <a href="https://marrowdiagram.vercel.app/demo/tiered.html">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/public/readme/tiered-dark.svg">
      <img src="docs/public/readme/tiered-light.svg" alt="An enterprise campus backbone compiled by Marrow: an HA firewall pair, two core switches in a port-channel, access stacks on VLAN trunks and an IPsec tunnel to AWS" width="720">
    </picture>
  </a>
  <br>
  <sub>Compiled from <a href="docs/demos/tiered.yaml">tiered.yaml</a>. Click to open the interactive diagram.</sub>
</p>

---

## Why this exists

> *"I got tired of spending hours dragging boxes and fixing bent lines by hand every time I built a new network lab. There are plenty of manual diagramming canvases, and plenty of AI tools that output messy flowcharts, but nothing where I could hand an agent my configs and get a diagram I actually wanted to read.*
>
> *So I built Marrow. You declare the topology (or hand your agent the configs), the compiler computes the layout and cable routing, and it outputs one offline `.html` file carrying every interface, VLAN, hardware port, and config snippet inside it—zero servers or accounts required."*

---

## What makes Marrow different

* **100% Automated Compiler (Zero Drag-and-Drop)**: Declare what devices *are* (`tier: core`, `zone: compute`, `ha_pair_with: pve-02`) and how they connect; Marrow computes hierarchical placement, zone packing, and collision-free orthogonal/radial routing automatically with zero coordinates in YAML.
* **Automated VLAN Color Engine & Spotlight**: Declare `networks:` once (`vlan`, `name`, `cidr`, `color`) to color-code cables, filter VLANs in the sidebar, stamp a `NETWORKS & VLANS` swatch table onto exported blueprints, and catch duplicate IPs (`MRW-W107`) or undeclared VLANs (`MRW-W108`).
* **Homelab & Enterprise Semantics**: 802.1Q double-rail trunks (`10,20,30`), LACP bundles, IPsec / WireGuard / GRE / VXLAN tunnels, `PoE` / `PoE+` / `PoE++` badges (`poe: at|bt`), UPS power runs, serial console lines, Wi-Fi SSIDs, and use-case profiles (`homelab | wan-lab | campus | cloud`).
* **Safe-to-Share Privacy Redaction (`--redact`)**: Scrub public WAN IPs, real domains (`*.redacted.com`), Wi-Fi SSIDs, MAC addresses, and serial numbers on SVG, `1×/2×/3×` Retina PNG, or HTML export while preserving lab structure.
* **Self-Contained Offline HTML**: Icons (Cisco, Homelab/Self-Hosted, AWS, Azure, GCP, K8s, Affinity), styles, and runtime ship inside one `.html` file with zero external network requests.
* **Interactive Hardware & Wiring Inspector**: Click any device for a multi-row port-to-peer hardware diagram (`switch`, `patch-panel`, `firewall`, `router`, `server`, `nas`, `pdu`, `ups`, `access-point`, `ont`), or click any cable for a `PatchCord` / `LagBundle` view with 2-device split comparison.
* **38 `shadcn/ui` Hardware & Topology Components**: Install `<MarrowEmbed />`, `<SwitchUnit />`, `<PatchPanel />`, `<RackElevation />`, `<FirewallUnit />`, `<PatchCord />`, `<LagBundle />`, `<VlanBadge />`, `<DeviceNode />`, and `<CableBadge />` via `npx shadcn@latest add`.
* **Agent-Native Golden Loop**: Structured `--json` diagnostics with line/column numbers, `did-you-mean` hints, L1 geometry overlap checks, and installable AI coding skills (`Claude Code`, `Cursor`, `Antigravity`, `Windsurf`).

---

## Quick start

### Option A: Install CLI & AI Agent Skills

```bash
npm i -g marrow-cli
npx skills add raiz-toff/Marrow              # Install Marrow topology & UI skills for your AI agent

marrow validate net.yaml                     # Verify syntax, IPs/VLANs & layout geometry
marrow build net.yaml                        # Compile to a self-contained net.html
marrow build net.yaml --single --redact      # Compile a Reddit-safe redacted HTML diagram
marrow serve input/                          # Live preview with instant hot-reloading
marrow snapshot net.yaml --redact -o out.png # High-res redacted PNG export
marrow share net.yaml --public               # Publish live link to the Community Showcase
marrow icons search proxmox switch firewall  # Search 2,900+ verified vendor & homelab icons
```

### Option B: Clone & run from source (Node.js ≥ 24)

```bash
git clone https://github.com/raiz-toff/Marrow.git
cd Marrow
npm run setup                                # Install deps, compile toolchain, fetch icon packs
npm run validate -- fixtures/valid/small-office.yaml
npm run build -- fixtures/valid/small-office.yaml
```

---

## React & `shadcn/ui` Component Registry

Install interactive topology embeds and precision vector SVG hardware primitives straight from Marrow's `shadcn/ui` registry (`registry.json`):

```bash
npx shadcn@latest add https://marrowdiagram.vercel.app/r/topology-canvas.json
npx shadcn@latest add https://marrowdiagram.vercel.app/r/cable-badge.json
npx shadcn@latest add https://marrowdiagram.vercel.app/r/switch-unit.json
npx shadcn@latest add https://marrowdiagram.vercel.app/r/patch-panel.json
npx shadcn@latest add https://marrowdiagram.vercel.app/r/rack-elevation.json
npx shadcn@latest add https://marrowdiagram.vercel.app/r/patch-cord.json
npx shadcn@latest add https://marrowdiagram.vercel.app/r/vlan-badge.json
npx shadcn@latest add https://marrowdiagram.vercel.app/r/device-node.json
```

```tsx
import { MarrowEmbed } from "@/components/marrow/topology-canvas";
import { CableBadge } from "@/components/marrow/cable-badge";

export function CampusTopology() {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <CableBadge media="dac-twinax" speed="100G" status="up" />
        <CableBadge media="smf-os2" speed="25G" status="up" />
      </div>
      <MarrowEmbed src="/diagrams/campus.html" title="Campus Core Architecture" chrome="minimal" height="600px" />
    </div>
  );
}
```

Explore all **38 components** with live previews at **[marrowdiagram.vercel.app/docs/ui](https://marrowdiagram.vercel.app/docs/ui)**.

---

## A minimal topology

```yaml
marrow: 2
name: Small Office
theme: dark
density: standard                   # compact | standard | spacious

zones:
  - id: office
    name: Office LAN
    accent: "#3b82f6"

devices:
  - id: core-sw
    name: Core Switch
    icon: cisco/switches/layer-3-switch
    tier: core
    zone: office
    status: up
    mgmt_ip: 192.0.2.1
    custom_fields:
      Model: Catalyst 9300

  - id: acc-sw
    name: Access Switch
    icon: cisco/switches/workgroup-switch
    tier: access
    zone: office

  - id: srv-01
    name: File Server
    icon: cisco/servers/server
    tier: endpoint
    zone: office

links:
  - from: core-sw:Te1/0/1
    to: acc-sw:Te1/0/48
    mode: trunk
    vlans: "10,20,30"
    speed: 10G
    kind: fiber

  - from: acc-sw:Gi1/0/1
    to: srv-01:eth0
    mode: access
    vlans: "10"
    speed: 1G
```

---

## Command reference

| Command | Purpose |
| :--- | :--- |
| `npm run dev` / `npm run dev:lan` | Live hot-reloading preview server (`127.0.0.1:5200` or `0.0.0.0:5200`) |
| `npm run validate -- <file...>` | Schema, reference & geometry-lint check (exit code `0` required) |
| `npm run build -- <file> [-o OUT]` | Compile standalone HTML or multi-page site above ~150 devices |
| `npm run snapshot -- <file> [-o OUT.png]` | Headless visual verification & 2x Retina PNG export |
| `npm run icons search <query...>` | Batch search verified icon catalog (Cisco, Homelab, AWS, Azure, GCP, K8s) |
| `npm run icons fetch [pack...]` | Fetch vendor icon packs (`aws`, `azure`, `gcp`) under vendor terms |
| `npm test` | Run full Vitest unit, contract & layout suite |
| `npm run compile` | Rebuild TypeScript packages, runtime bundle & `shadcn` registry |

---

## Verified icon catalog & Documentation

Marrow bundles **cisco** (Apache-2.0), **homelab** (MIT/Apache-2.0), **affinity** (MIT), **k8s** (CC-BY-4.0), and **generic** (MIT) in the repository; **aws**, **azure**, and **gcp** are fetched on demand via `npm run marrow -- icons fetch --yes` (see [icon-packs/LICENSES.md](icon-packs/LICENSES.md)).

* **[Quickstart](https://marrowdiagram.vercel.app/docs/getting-started/quickstart)** · **[Authoring Guide](https://marrowdiagram.vercel.app/docs/guides/authoring)** · **[Zones & Tiers](https://marrowdiagram.vercel.app/docs/guides/zones-and-tiers)** · **[Embedding & Kiosk Modes](https://marrowdiagram.vercel.app/docs/guides/embedding)** · **[UI Component Registry](https://marrowdiagram.vercel.app/docs/ui)** · **[Agent Golden Loop](https://marrowdiagram.vercel.app/docs/agents/golden-loop)** · **[Architecture Decisions](https://marrowdiagram.vercel.app/docs/decisions/overview)**

## License

[MIT](LICENSE) © Rajkumar Neupane. Icon packs are licensed by their respective vendors — see [icon-packs/LICENSES.md](icon-packs/LICENSES.md).
