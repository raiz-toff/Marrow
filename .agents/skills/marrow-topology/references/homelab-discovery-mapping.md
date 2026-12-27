# Automated Homelab, Proxmox, Docker & Use-Case Mapping Guide

Marrow is **100% automated** — users never drag boxes or route cables by hand. When a user provides Proxmox CLI output, `docker-compose.yml`, RouterOS/OPNsense configs, Tailscale status, or asks for a network diagram, pick the right **Use-Case Profile** and map every layer deterministically.

---

## 1. Pick the Right Use-Case Profile (`profile:`)

Align the diagram's visual density, subtitles, tags, and cable coloring with the target audience:

| Use Case | `profile:` | Visual Primitives to Include |
| :--- | :--- | :--- |
| **Homelab / Self-Hosted Rack** | `profile: homelab` | Declare `networks:` with VLAN colors + CIDRs; set `mgmt_ip:` (auto-rendered as an on-canvas subtitle); add `tags:` (3–4 key workloads/specs per server); mark `poe: at\|bt`, `kind: power` (UPS), and `kind: wireless` + `ssid:`. |
| **CCNA / Routing / WAN Lab** | `profile: wan-lab` | Port chips show automatically (`ports=on`); put router Loopback or subnet on `mgmt_ip:` / `subtitle:`; use `mode: routed` (`protocol: ospf\|ebgp`), `mode: tunnel` (`encap: gre\|ipsec\|wireguard`), and explicit `:fa0/0` / `:Gi0/1` port suffixes. |
| **Enterprise Campus / DC** | `profile: campus` | Keep tiles clean (avoid `tags:` on 40+ switches); use `networks:` for VLAN segmentation, `ha_pair_with:` for core/firewall pairs, `lag:` + `lacp: active` for port-channels, and `mode: trunk` (`vlans`, `native_vlan`). |
| **Cloud / Hybrid Architecture** | `profile: cloud` | Use vendor icon packs (`aws/*`, `azure/*`, `gcp/current/*`, `k8s/*`); group VPCs/VNets/Subnets as `zones:` with `cidr:` (`10.20.0.0/16`); connect on-prem to cloud via `mode: tunnel` (`encap: ipsec\|wireguard`) or `mode: peering` (`protocol: ebgp`). |

---

## 2. Proxmox VE (`pvesh`, `pct list`, `qm list`, `/etc/network/interfaces`)

- **Hypervisor Nodes**: Create one device per physical Proxmox node (`icon: homelab/brands/proxmox`, `tier: distribution`, `ha_pair_with:` for 2-node clusters).
- **Consolidate Guests Smartly**:
  - Do **not** create 40 separate nodes for 40 tiny LXC containers — summarize hosted containers on the host or on role-grouped service nodes using `tags: [Immich, Jellyfin, Vaultwarden, +18]` and list full CT/VM tables inside `sections:` (`Hosted Guests`).
  - Give major infrastructure VMs (OPNsense/pfSense router VM, TrueNAS VM, Home Assistant OS, dedicated GPU AI VM, K3s cluster) their own `Device` node connected to the bridge/switch VLAN.
- **Linux Bridges & VLAN-Aware Trunks (`vmbr0`)**:
  - `bridge-vlan-aware yes` with `bridge-vids 10 20 30` → `mode: trunk, vlans: "10,20,30"`.

---

## 3. Docker Compose (`compose.yaml` / `docker ps`)

- **Reverse Proxy / Ingress** (`traefik`, `caddy`, `nginx-proxy-manager`, `cloudflared`):
  - Place at `tier: distribution` (`icon: homelab/brands/traefik`, `homelab/brands/caddy`, `homelab/brands/nginx`, or `homelab/brands/cloudflare`).
- **Application Stacks**:
  - Group tightly coupled microservices (e.g., `immich-server` + `immich-ml` + `postgres` + `redis`) into one curated logical node (`name: Immich Photo Stack`, `tags: [Immich, pgvector, Redis]`) and document internal containers inside `sections:` so the main canvas stays scannable in 2 seconds.

---

## 4. Firewalls, Switches, PoE, Wi-Fi & UPS Power

- **VLAN Table (`networks:`)**:
  - Extract VLAN interfaces (`vlan10`, `opt1`, `/interface vlan`) into top-level `networks:`:
    ```yaml
    networks:
      - { id: mgmt, vlan: 10, name: Management, cidr: 10.10.10.0/24, color: "#38bdf8" }
      - { id: apps, vlan: 30, name: Self-Hosted, cidr: 10.10.30.0/24, color: "#34d399" }
      - { id: cam,  vlan: 50, name: No-WAN NVR, cidr: 10.10.50.0/24, color: "#fb7185" }
    ```
  - Any `mode: access` link with `vlans: "30"` (or explicit `network: apps`) automatically inherits `#34d399` and binds to the interactive sidebar VLAN spotlight + PNG/SVG blueprint VLAN card.
- **PoE Endpoints** (APs, Cameras, Zigbee PoE coordinators, PiKVM):
  - Add `poe: af` (`PoE`), `poe: at` (`PoE+`), or `poe: bt` (`PoE++`) on the switch-to-device link.
- **Wireless Links**:
  - Use `kind: wireless` and `ssid: "MyHome-5G"` (automatically scrubbed when exported with `--redact` or **Redact private details**).
- **UPS / PDU Power & Out-of-Band Console**:
  - UPS power runs (`NUT` / `APC` / `CyberPower`): `kind: power`.
  - KVM / Serial / IPMI / PiKVM connections: `kind: console`.

---

## 5. Safe Public Sharing (`--redact`)

When the user plans to post their diagram to Reddit (`r/homelab`, `r/selfhosted`), GitHub, or a public blog:
- Run `marrow build net.yaml --single --redact -o net-redacted.html` or `marrow snapshot net.yaml --redact -o net-redacted.png` (or toggle **Redact private details** in the diagram's **Export → Export image…** dialog).
- RFC1918 (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`) and Tailscale (`100.64.0.0/10`) lab subnets remain readable while real public WAN IPs (`203.0.113.x`), personal domains (`*.redacted.com`), Wi-Fi SSIDs, MAC addresses, and serial numbers are deterministically scrubbed.
