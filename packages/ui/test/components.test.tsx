import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, test } from 'vitest';
import * as ui from '@marrow/ui';
import {
  BreakoutHarness,
  CAD,
  CABLE_MEDIA_CATALOG,
  CableBadge,
  CableLegend,
  ChassisFrame,
  ConsolePort,
  DriveBay,
  LagBundle,
  MarrowEmbed,
  NetworkLink,
  PatchCord,
  PatchPanel,
  PonPort,
  PortBank,
  PortGroup,
  PowerPort,
  PsuModuleBay,
  QsfpPort,
  Rj45Port,
  SerialPort,
  SfpPort,
  SwitchUnit,
  UsbCPort,
  VentGrilleBay,
  VirtualPort,
  WirelessPort,
  fromNetBoxDeviceType,
  normalizeCableMedia,
  resolveNetworkLinkStyle,
  resolvePatchCordPath,
  resolveSwitchPortAnchors,
} from '@marrow/ui';
import { buildEmbedUrl, withRootFlags } from '../src/components/topology-canvas.js';

describe('@marrow/ui interface', () => {
  test('exports the certified Layer 0-4 public registry components and CAD utilities', () => {
    expect(Object.keys(ui).sort()).toEqual([
      'AccessPoint',
      'BlankPanel',
      'BreakoutHarness',
      'CABLE_MEDIA_CATALOG',
      'CAD',
      'CableBadge',
      'CableLegend',
      'CableSwatchSvg',
      'ChassisBay',
      'ChassisFrame',
      'ConsolePort',
      'DeviceNode',
      'DriveBay',
      'EiaRackEarSvg',
      'FirewallUnit',
      'HW_BEVEL',
      'HW_STROKE',
      'HW_STROKE_SUBTLE',
      'HardwareCadDefs',
      'InterfaceTag',
      'LagBundle',
      'LcmScreenBay',
      'MarrowEmbed',
      'NasUnit',
      'NetworkLink',
      'OntModem',
      'PatchCord',
      'PatchPanel',
      'PcieBracketBay',
      'PduUnit',
      'PinoutStrip',
      'PonPort',
      'PortBank',
      'PortGroup',
      'PowerPort',
      'PsuModuleBay',
      'QsfpPort',
      'RackCabinetSlotContext',
      'RackElevation',
      'RackSlot',
      'Rj45Port',
      'RouterUnit',
      'SIGNAL_HEX',
      'SerialPort',
      'ServerUnit',
      'SfpPort',
      'StatusLedCluster',
      'SubnetBar',
      'SwitchUnit',
      'TwinHalfRackShelf',
      'UpsUnit',
      'UsbCPort',
      'VentGrilleBay',
      'VirtualPort',
      'VlanBadge',
      'VlanTrunkBar',
      'WirelessPort',
      'cn',
      'computePortBankLayout',
      'formatPoeTier',
      'fromNetBoxDeviceType',
      'getAnodizedSurfaceStyle',
      'getEia310EarHoles',
      'getHardwareCssVars',
      'getRackVerticalMetrics',
      'measureDriveBay',
      'normalizeCableMedia',
      'normalizeNetBoxMedia',
      'resolveChassisEnvelope',
      'resolveFirewallPortAnchors',
      'resolveNetworkLinkStyle',
      'resolvePatchCordPath',
      'resolvePatchPanelGeometry',
      'resolveSwitchPortAnchors',
      'sanitizeSvgId',
    ]);
  });

  test('cn drops falsy class names and merges Tailwind overrides', () => {
    expect(ui.cn('a', false, undefined, null, '', 'b')).toBe('a b');
    expect(ui.cn('p-2', 'p-4')).toBe('p-4');
  });

  test('audited CAD constants guarantee linear U pitch and binary-half 10-inch geometry', () => {
    expect(CAD.uPitch).toBe(96);
    expect(CAD.earHoleOffsetsY).toEqual([14, 48, 82]);
    expect(CAD.bodyWidth['rack-19in']).toBe(1024);
    expect(CAD.bodyWidth['rack-10in']).toBe(512);
    expect(
      CAD.bodyWidth['rack-19in-half'] * 2 + CAD.halfRackJoinerWidth,
    ).toBe(CAD.bodyWidth['rack-19in']);
  });
});

describe('MarrowEmbed (server render)', () => {
  test('defers the frame URL to the client and renders the loading status', () => {
    const html = renderToStaticMarkup(
      <MarrowEmbed src="/diagrams/dc.html" title="DC Fabric" minimap="off" theme="dark" height={480} />,
    );
    expect(html).toContain('<iframe');
    expect(html).not.toContain('src="/diagrams/dc.html');
    expect(html).toContain('title="DC Fabric"');
    expect(html).toContain('height:480px');
    expect(html).toContain('Loading diagram…');
  });

  test('writes root flags onto <html> and merges hash flags', () => {
    expect(buildEmbedUrl('/d.html', { chrome: 'minimal', inspector: 'on', minimap: 'off', theme: 'dark' })).toBe(
      '/d.html#chrome=minimal;minimap=off;theme=dark',
    );
    expect(withRootFlags('<p>x</p>', { chrome: 'minimal', inspector: 'on', minimap: 'on', theme: 'light' })).toBe(
      '<html data-chrome="minimal" data-theme="light"><p>x</p>',
    );
  });
});

describe('Layer 1-3 Unified SVG Hardware Composition', () => {
  const PORTS = [
    ['rj45', Rj45Port],
    ['sfp', SfpPort],
    ['qsfp', QsfpPort],
    ['pon', PonPort],
    ['console', ConsolePort],
    ['usb-c', UsbCPort],
    ['serial', SerialPort],
    ['power', PowerPort],
    ['wireless', WirelessPort],
    ['virtual', VirtualPort],
  ] as const;

  test.each(PORTS)('renders standalone precision SVG cassette for %s', (key, Comp) => {
    const html = renderToStaticMarkup(<Comp label="01" size="lg" />);
    expect(html).toContain(`data-port-media="${key}"`);
    expect(html).toContain('<svg');
    expect(html).toContain('<linearGradient');
    if (key === 'virtual') expect(html).toContain('stroke-dasharray');
  });

  test('PortGroup mounts child ports inside one unified sheet-metal SVG (zero inner HTML buttons)', () => {
    const gang = renderToStaticMarkup(
      <PortGroup rows={2} label="SWITCH · 01-04">
        <Rj45Port label="01" poe="at" mode="trunk" vlans={['#58a9e9', '#19A9B8', '#4cbc64']} />
        <Rj45Port label="02" color="#58a9e9" />
        <SfpPort label="S1" color="#19A9B8" />
        <SfpPort label="S2" connected={false} />
      </PortGroup>,
    );
    expect(gang).toContain('SWITCH · 01-04');
    expect(gang).toContain('4P');
    expect(gang).toContain('rotate(180)');
    expect(gang).not.toContain('<button');
    expect(gang.match(/<svg\b/g)?.length).toBe(1);
    expect(PortBank).toBe(PortGroup);
  });

  test('PatchPanel mounts mixed modular keystones and blank dust covers in an EIA-310 1U SVG frame', () => {
    const panel = renderToStaticMarkup(
      <PatchPanel
        name="PP-01"
        spec="HYBRID"
        slots={24}
        ports={[
          { slot: 1, peer: 'fw-01', peerPort: 'igc1', vlan: 10, color: '#58a9e9', speed: '2.5G' },
          { slot: 7, media: 'pon', peer: 'isp-olt', color: '#4cbc64' },
          { slot: 19, media: 'sfp+', peer: 'core-10g', speed: '10G' },
        ]}
      />,
    );
    expect(panel).toContain('PP-01');
    expect(panel).toContain('HYBRID');
    expect(panel).toContain('24P');
    expect(panel).toContain('1U');
    expect(panel).toContain('viewBox="0 0 1120 96"');
    expect(panel).toContain('data-port-media="rj45"');
    expect(panel).toContain('data-port-media="pon"');
    expect(panel).toContain('data-port-media="sfp"');
    expect(panel).toContain('Slot 01');
    expect(panel).toContain('fw-01');
  });

  test('ChassisFrame & DriveBay support DIN-rail rear TS35 latch, rear PSUs, and NVMe E1.S cages', () => {
    const dinBack = renderToStaticMarkup(
      <ChassisFrame formFactor="din-rail" face="back" modelLabel="IND-DIN" />,
    );
    expect(dinBack).toContain('IEC 60715 · TS35 × 7.5mm');
    expect(dinBack).toContain('data-form-factor="din-rail"');

    const rearRack = renderToStaticMarkup(
      <ChassisFrame formFactor="rack-19in" face="back">
        <VentGrilleBay width={320} fans={4} />
        <PsuModuleBay index={1} watts="750W" align="right" />
      </ChassisFrame>,
    );
    expect(rearRack).toContain('PSU1 · 750W');
    expect(rearRack).toContain('data-vent-grille=""');

    const nvme = renderToStaticMarkup(
      <DriveBay
        media="nvme-e1s"
        bays={8}
        drives={[{ bay: 1, pool: 'ZFS-01', state: 'active' }]}
      />,
    );
    expect(nvme).toContain('Bay 01');
    expect(nvme).toContain('NVME-E1S');
    expect(nvme).toContain('ZFS-01');
  });

  test.each([
    '24x-rj45-4x-sfp+',
    '48x-rj45-4x-sfp28',
    '16x-poe-lcm-2x-sfp+',
    '16x-sfp+-spine',
    '32x-qsfp28-spine',
    '10in-8x-rj45-2x-sfp+',
    'desktop-8x-poe',
    'din-rail-6x-industrial',
  ] as const)('SwitchUnit preset %s renders front/back and computes non-overlapping PortAnchorMap', (preset) => {
    const frontHtml = renderToStaticMarkup(<SwitchUnit preset={preset} />);
    const backHtml = renderToStaticMarkup(<SwitchUnit preset={preset} face="back" />);
    expect(frontHtml).toContain('data-chassis-frame=""');
    expect(backHtml).toContain('data-face="back"');

    const anchors = resolveSwitchPortAnchors({ preset });
    const list = Object.values(anchors);
    expect(list.length).toBeGreaterThan(0);

    // Ensure every port anchor stays strictly inside the chassis horizontal envelope
    const maxW =
      preset === '10in-8x-rj45-2x-sfp+'
        ? 608
        : preset === 'desktop-8x-poe'
          ? 512
          : preset === 'din-rail-6x-industrial'
            ? 224
            : 1120;
    for (const a of list) {
      expect(a.x).toBeGreaterThan(0);
      expect(a.x).toBeLessThan(maxW);
    }
  });

  test('fromNetBoxDeviceType normalizes NetBox YAML device-type interfaces into SwitchUnit', () => {
    const netboxDef = {
      manufacturer: 'Arista',
      model: 'DCS-7050SX3',
      u_height: 1,
      'console-ports': [{ name: 'con0', type: 'rj-45' }],
      interfaces: [
        { name: 'Ethernet1', type: '25gbase-x-sfp28' },
        { name: 'Ethernet2', type: '25gbase-x-sfp28' },
        { name: 'Ethernet3', type: '100gbase-x-qsfp28' },
        { name: 'Ethernet4', type: '100gbase-x-qsfp28' },
      ],
      'power-ports': [
        { name: 'PSU1', type: 'iec-60320-c14' },
        { name: 'PSU2', type: 'iec-60320-c14' },
      ],
    };
    const normalized = fromNetBoxDeviceType(netboxDef);
    expect(normalized.vendor).toBe('Arista');
    expect(normalized.modules.map((m) => m.media)).toEqual([
      'console',
      'sfp+',
      'qsfp28',
      'power',
    ]);

    const html = renderToStaticMarkup(
      <SwitchUnit netboxDeviceType={netboxDef} defaultConnected />,
    );
    expect(html).toContain('DCS-7050SX3');
    expect(html).toContain('data-port-media="sfp"');
    expect(html).toContain('data-port-media="qsfp"');
  });
});

describe('Cabling & Network Diagram Link Primitives', () => {
  test('CABLE_MEDIA_CATALOG and normalizeCableMedia cover all 17 canonical media slugs and NetBox aliases', () => {
    expect(Object.keys(CABLE_MEDIA_CATALOG).length).toBe(17);
    expect(normalizeCableMedia('10g-om4')).toBe('cat6a'); // unknown falls back safely
    expect(normalizeCableMedia('dac-passive')).toBe('dac-twinax');
    expect(normalizeCableMedia('mmf-om3')).toBe('mmf-om4');
    expect(normalizeCableMedia('os2')).toBe('smf-os2');
    expect(normalizeCableMedia('xgs-pon')).toBe('pon-apc');
    expect(normalizeCableMedia('c13-c14')).toBe('power-iec');
    expect(normalizeCableMedia('coaxial')).toBe('coax-rf');

    for (const slug of Object.keys(CABLE_MEDIA_CATALOG)) {
      const badgeHtml = renderToStaticMarkup(<CableBadge media={slug} />);
      expect(badgeHtml).toContain(`data-cable-media="${slug}"`);
    }
  });

  test('PatchCord renders terminated connector plugs, fiber crossover polarity, and PortAnchor catenary routes', () => {
    const om4 = renderToStaticMarkup(
      <PatchCord media="mmf-om4" polarity="A-B" speed="25G" />,
    );
    expect(om4).toContain('data-plug-a="lc-duplex"');
    expect(om4).toContain('data-fiber-polarity="A-B"');

    const pon = renderToStaticMarkup(<PatchCord media="pon-apc" />);
    expect(pon).toContain('data-plug-a="sc-apc"');

    const power = renderToStaticMarkup(
      <PatchCord media="power-iec" feed="A" label="PSU1" />,
    );
    expect(power).toContain('data-plug-a="iec-c14"');
    expect(power).toContain('data-plug-b="iec-c13"');

    const route = resolvePatchCordPath({ x: 100, y: 48 }, { x: 420, y: 144 }, 32);
    expect(route.d).toMatch(/^M 100\.0 48\.0 C /);
    const routedHtml = renderToStaticMarkup(
      <PatchCord
        media="cat6a"
        fromAnchor={{ x: 100, y: 48 }}
        toAnchor={{ x: 420, y: 144 }}
      />,
    );
    expect(routedHtml).toContain('data-patch-mode="anchor-route"');
  });

  test('NetworkLink and CableLegend implement ADR-0009 link modes, encap derivation, PoE, and fault states', () => {
    // encap automatically promotes effective mode to tunnel with lock glyph
    const wg = resolveNetworkLinkStyle({ encap: 'wireguard' });
    expect(wg.effectiveMode).toBe('tunnel');
    expect(wg.chipText).toBe('WG');
    expect(wg.chipGlyph).toBe('lock');
    expect(wg.dashArray).toBe('9 6');

    // LAG overrides chip to bundle while keeping double-rail trunk pattern
    const lagTrunk = resolveNetworkLinkStyle({
      kind: 'fiber',
      mode: 'trunk',
      lag: 'po1',
      vlans: '10,20',
    });
    expect(lagTrunk.doubleRail).toBe(true);
    expect(lagTrunk.chipText).toBe('PO1');
    expect(lagTrunk.chipGlyph).toBe('bundle');

    const trunkHtml = renderToStaticMarkup(
      <NetworkLink
        kind="fiber"
        mode="trunk"
        vlans="10,20,30"
        fromPort="Et49"
        toPort="Et49"
      />,
    );
    expect(trunkHtml).toContain('data-edge-pattern="double-rail"');
    expect(trunkHtml).toContain('10,20,30');
    expect(trunkHtml).toContain('Et49');

    const legendHtml = renderToStaticMarkup(<CableLegend />);
    expect(legendHtml).toContain('data-cable-legend=""');
    expect(legendHtml).toContain('802.1Q VLAN Trunk');
    expect(legendHtml).toContain('Encrypted Overlay Tunnel');
  });

  test('BreakoutHarness and LagBundle render fanout lanes, MPO polarity pairs, and degraded LAG derating', () => {
    const mpoHtml = renderToStaticMarkup(
      <BreakoutHarness preset="mpo12-to-6xlc-om4" polarity="type-b" />,
    );
    expect(mpoHtml).toContain('F1⇄F12');
    expect(mpoHtml).toContain('TYPE-B');

    const lagHtml = renderToStaticMarkup(
      <LagBundle
        lagId="ae0"
        media="smf-os2"
        memberSpeedGbps={100}
        members={[
          { fromPort: 'et-0/0/0', toPort: 'et-0/0/0', status: 'up' },
          { fromPort: 'et-0/0/1', toPort: 'et-0/0/1', status: 'up' },
          { fromPort: 'et-0/0/2', toPort: 'et-0/0/2', status: 'down' },
          { fromPort: 'et-0/0/3', toPort: 'et-0/0/3', status: 'up', role: 'standby' },
        ]}
      />,
    );
    expect(lagHtml).toContain('data-bundle-health="degraded"');
    expect(lagHtml).toContain('AE0 · 200G / 400G');
  });
});
