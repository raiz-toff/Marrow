import { describe, expect, test } from 'vitest';
import { createRedactor, redactTopology } from '@marrow/model';
import { layoutTopology } from '@marrow/layout';
import { lintScene } from '@marrow/lint';
import { linkPresentation, resolveScene } from '@marrow/visual';
import { validateSource } from '../src/validate.js';

describe('Automated VLAN color engine, physical semantics & redaction', () => {
  test('auto-colors access links from networks:, resolves homelab profile subtitles & tags, and passes L1 geometry lint', async () => {
    const yaml = `
marrow: 2
name: Homelab Test
profile: homelab
networks:
  - { id: mgmt, vlan: 10, name: Management, cidr: 10.10.10.0/24, color: "#38bdf8" }
  - { id: apps, vlan: 30, name: Apps, cidr: 10.10.30.0/24, color: "#34d399" }
zones:
  - { id: rack, name: Rack, cidr: 10.10.0.0/16 }
devices:
  - id: sw
    name: Core Switch
    icon: cisco/switches/layer-3-switch
    tier: core
    zone: rack
    mgmt_ip: 10.10.10.1
  - id: pve
    name: Proxmox Node
    icon: cisco/servers/server
    tier: distribution
    zone: rack
    mgmt_ip: 10.10.10.11
    subtitle: 10.10.10.11
    tags: [Immich, Jellyfin, HAOS, Vaultwarden]
  - id: ap
    name: Wi-Fi 7 AP
    icon: cisco/wireless/wireless-access-point
    tier: access
    zone: rack
    mgmt_ip: 10.10.10.50
  - id: ups
    name: Rack UPS
    icon: cisco/servers/server
    tier: endpoint
    zone: rack
links:
  - { from: sw:Gi0/1, to: pve:eno1, mode: access, vlans: "30", speed: 10G }
  - { from: sw:Gi0/2, to: ap:eth0, mode: access, vlans: "10", poe: bt }
  - { from: pve:psu0, to: ups:out1, kind: power }
`;
    const res = validateSource(yaml);
    expect(res.valid).toBe(true);
    expect(res.diagnostics).toEqual([]);
    const topo = res.topology!;

    // Explicit subtitle renders on canvas
    expect(topo.devices.find((d) => d.id === 'pve')?.subtitle).toBe('10.10.10.11');
    // Access links auto-inherit VLAN color & network ID
    expect(topo.links[0]?.network).toBe('apps');
    expect(topo.links[0]?.color).toBe('#34d399');
    expect(topo.links[1]?.color).toBe('#38bdf8');
    expect(topo.links[1]?.poe).toBe('bt');

    // PoE++ and UPS power chips
    expect(linkPresentation(topo.links[1]!)).toMatchObject({ chip: 'v10 · PoE++', glyph: 'bolt' });
    expect(linkPresentation(topo.links[2]!)).toMatchObject({ chip: 'UPS', glyph: 'bolt' });

    // Layout & L1 geometry lint remain 100% overlap-free with subtitle + tags
    const scene = await layoutTopology(topo);
    expect(lintScene(scene).clean).toBe(true);
    const visual = resolveScene(scene);
    const appsEdge = visual.edges.find((e) => e.id === topo.links[0]!.id)!;
    expect(appsEdge.stroke.color).toBe('#34d399');
    const pvePaint = visual.nodes.find((n) => n.id === 'pve')!;
    expect(pvePaint.subtitle?.text).toBe('10.10.10.11');
    expect(pvePaint.tags?.map((t) => t.text)).toEqual(['Immich', 'Jellyfin', 'HAOS', '+1']);
  });

  test('emits MRW-W107 on duplicate non-HA IPs and MRW-W108 on undeclared VLANs', () => {
    const yaml = `
marrow: 2
name: Lint Warnings
networks:
  - { id: mgmt, vlan: 10, name: Mgmt }
devices:
  - { id: a, icon: cisco/routers/router, mgmt_ip: 10.0.0.1 }
  - { id: b, icon: cisco/routers/router, mgmt_ip: 10.0.0.1 }
  - { id: ha1, icon: cisco/routers/router, mgmt_ip: 10.0.0.9, ha_pair_with: ha2 }
  - { id: ha2, icon: cisco/routers/router, mgmt_ip: 10.0.0.9, ha_pair_with: ha1 }
links:
  - { from: a, to: b, mode: access, vlans: "99" }
  - { from: ha1, to: ha2 }
`;
    const res = validateSource(yaml);
    expect(res.valid).toBe(true);
    const codes = res.diagnostics.map((d) => d.code);
    expect(codes).toContain('MRW-W107');
    expect(codes).toContain('MRW-W108');
    // Only 1 duplicate IP warning (a vs b), NOT ha1 vs ha2
    expect(res.diagnostics.filter((d) => d.code === 'MRW-W107')).toHaveLength(1);
  });

  test('redacts public IPs, personal domains, Wi-Fi SSIDs, MACs, and serials while preserving RFC1918 & Tailscale', () => {
    const r = createRedactor(['Neupane-Home-6G']);
    expect(r.text('10.10.20.10 and 100.88.1.5 and 192.168.1.1')).toBe('10.10.20.10 and 100.88.1.5 and 192.168.1.1');
    expect(r.text('WAN 74.12.88.194/29 -> plex.myfamilylab.org & auth.myfamilylab.org')).toBe(
      'WAN 203.0.113.1/29 -> plex.redacted.com & auth.redacted.com',
    );
    expect(r.text('gw.home.arpa and core.lan and SSID Neupane-Home-6G')).toBe(
      'gw.home.arpa and core.lan and SSID Redacted-WiFi',
    );
    expect(r.field('Serial Number', 'FOC2419012A')).toBe('REDACTED');

    const parsed = validateSource(`
marrow: 2
name: "Lab at home.mysecret.net"
devices:
  - id: gw
    name: Edge Gateway
    icon: cisco/routers/router
    mgmt_ip: 82.44.19.10
    custom_fields:
      Serial: FOC998877
      FQDN: router.mysecret.net
  - id: ap
    name: AP
    icon: cisco/wireless/wireless-access-point
    mgmt_ip: 10.10.10.50
links:
  - { from: gw, to: ap, kind: wireless, ssid: "SecretFamilyWiFi" }
`);
    const redacted = redactTopology(parsed.topology!);
    expect(redacted.name).toBe('Lab at home.redacted.com');
    expect(redacted.devices[0]!.mgmtIp).toBe('203.0.113.1');
    expect(redacted.devices[0]!.customFields?.['Serial']).toBe('REDACTED');
    expect(redacted.devices[0]!.customFields?.['FQDN']).toBe('router.redacted.com');
    expect(redacted.devices[1]!.mgmtIp).toBe('10.10.10.50');
    expect(redacted.links[0]!.ssid).toBe('Redacted-WiFi');
  });
});
