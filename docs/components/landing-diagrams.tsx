'use client';

import { useState } from 'react';
import {
  CableBadge,
  PatchCord,
  SwitchUnit,
  VlanBadge,
  type SwitchPortAssignment,
} from '@marrow/ui';

/**
 * Hero Specimen: ISO 128 four-tier orthographic compiler cutaway.
 * - Tier 1 Cut & Focal Signal: 2.2px solid Night Blue (--ds-primary)
 * - Tier 2 Object: 1.2px solid neutral enclosure ink
 * - Tier 3 Phantom & Zone: 0.9px dashed (5 4) muted neutral boundaries
 * - Tier 4 Datum: 0.75px faint --ds-border coordinate grid & rank ticks
 * Strict word ceiling: <= 7 labeled nodes, 1-3 words per label, zero echoed adjectives,
 * zero stock cliches (no clouds, padlocks, shields, or robot mascots), zero URLs/logos.
 */
export function CompilerCutawaySvg({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 600 372"
      role="img"
      aria-labelledby="marrow-cutaway-title marrow-cutaway-desc"
      className={className}
    >
      <title id="marrow-cutaway-title">Declarative YAML to compiled orthogonal topology</title>
      <desc id="marrow-cutaway-desc">
        Left YAML input declaring device tiers, zones, and VLAN trunks feeds into a two-zone compiled topology connecting fw-01, core-sw-01, pve-01, nas-01, and ap-01.
      </desc>

      {/* Tier 4 Datum: 0.75px alignment grid & rank ticks */}
      <g stroke="var(--ds-border)" strokeWidth="0.75">
        <line x1="228" y1="68" x2="584" y2="68" />
        <line x1="228" y1="184" x2="584" y2="184" />
        <line x1="228" y1="304" x2="584" y2="304" />
        <line x1="224" y1="64" x2="224" y2="72" />
        <line x1="224" y1="180" x2="224" y2="188" />
        <line x1="224" y1="300" x2="224" y2="308" />
      </g>

      {/* Left YAML Input Plate (5.76px control radius, 1px neutral border) */}
      <rect
        x="12"
        y="24"
        width="184"
        height="324"
        rx="5.76"
        fill="var(--code-bg)"
        stroke="var(--ds-border)"
        strokeWidth="1"
      />
      <line x1="12" y1="52" x2="196" y2="52" stroke="var(--ds-border)" strokeWidth="0.75" />
      <text
        x="24"
        y="42"
        fontFamily="var(--font-mono)"
        fontSize="10.5"
        fill="var(--ds-card-muted-fg)"
      >
        homelab.yaml
      </text>

      <g fontFamily="var(--font-mono)" fontSize="10.5">
        <text x="24" y="76" fill="var(--code-command)">devices:</text>
        <text x="24" y="95" fill="var(--code-fg)">  - id: fw-01</text>
        <text x="24" y="112" fill="var(--ds-card-muted-fg)">    tier: edge</text>
        <text x="24" y="129" fill="var(--ds-card-muted-fg)">    zone: edge</text>

        <text x="24" y="154" fill="var(--code-fg)">  - id: core-sw-01</text>
        <text x="24" y="171" fill="var(--ds-card-muted-fg)">    tier: core</text>
        <text x="24" y="188" fill="var(--ds-card-muted-fg)">    zone: compute</text>

        <text x="24" y="213" fill="var(--code-fg)">  - id: pve-01</text>
        <text x="24" y="230" fill="var(--ds-card-muted-fg)">    tier: access</text>

        <text x="24" y="260" fill="var(--code-command)">links:</text>
        <text x="24" y="279" fill="var(--code-fg)">  - from: fw-01:Te0/1</text>
        <text x="24" y="296" fill="var(--code-fg)">    to: core-sw-01:SFP+1</text>
        <text x="24" y="313" fill="var(--ds-primary)">    vlans: &quot;10,20&quot;</text>
        <text x="24" y="330" fill="var(--ds-card-muted-fg)">    speed: 10G</text>
      </g>

      {/* Compiler feed coupling trace */}
      <line
        x1="196"
        y1="184"
        x2="236"
        y2="184"
        stroke="var(--ds-primary)"
        strokeWidth="2"
      />
      <circle cx="196" cy="184" r="3" fill="var(--ds-primary)" />

      {/* Tier 3 Phantom & Zone boundaries: 0.9px dashed (5 4), rx 7.2 */}
      <rect
        x="236"
        y="24"
        width="348"
        height="88"
        rx="7.2"
        fill="none"
        stroke="var(--ds-card-muted-fg)"
        strokeOpacity="0.55"
        strokeWidth="0.9"
        strokeDasharray="5 4"
      />
      <text
        x="248"
        y="42"
        fontFamily="var(--font-mono)"
        fontSize="10"
        fill="var(--ds-card-muted-fg)"
      >
        zone: edge
      </text>

      <rect
        x="236"
        y="128"
        width="348"
        height="220"
        rx="7.2"
        fill="none"
        stroke="var(--ds-card-muted-fg)"
        strokeOpacity="0.55"
        strokeWidth="0.9"
        strokeDasharray="5 4"
      />
      <text
        x="248"
        y="146"
        fontFamily="var(--font-mono)"
        fontSize="10"
        fill="var(--ds-card-muted-fg)"
      >
        zone: compute
      </text>

      {/* Passive & standby orthogonal links (1.1px neutral + 0.9px dashed standby) */}
      <path
        d="M 410 206 V 246 H 410 V 282"
        fill="none"
        stroke="var(--ds-card-muted-fg)"
        strokeOpacity="0.7"
        strokeWidth="1.2"
      />
      <path
        d="M 442 206 V 246 H 524 V 282"
        fill="none"
        stroke="var(--ds-card-muted-fg)"
        strokeOpacity="0.65"
        strokeWidth="1"
        strokeDasharray="5 4"
      />

      {/* Tier 1 Cut & Focal Signal: 2.2px Night Blue 802.1Q trunk spine */}
      <line
        x1="408"
        y1="90"
        x2="408"
        y2="162"
        stroke="var(--ds-primary)"
        strokeWidth="2.2"
      />
      <line
        x1="413"
        y1="90"
        x2="413"
        y2="162"
        stroke="var(--ds-primary)"
        strokeWidth="2.2"
      />
      <path
        d="M 378 206 V 246 H 296 V 282"
        fill="none"
        stroke="var(--ds-primary)"
        strokeWidth="2.2"
      />

      {/* Inline Port & VLAN tag chip (4.32px radius) */}
      <rect
        x="422"
        y="114"
        width="104"
        height="20"
        rx="4.32"
        fill="var(--ds-bg)"
        stroke="var(--ds-border)"
        strokeWidth="1"
      />
      <text
        x="474"
        y="128"
        textAnchor="middle"
        fontFamily="var(--font-mono)"
        fontSize="10"
        fill="var(--ds-fg)"
      >
        VLAN 10,20 · 10G
      </text>

      {/* Tier 2 Object: 1.2px solid neutral hardware nodes (5 labeled nodes <= 7 cap) */}
      {/* Node 1: fw-01 */}
      <g transform="translate(346, 46)">
        <rect
          width="128"
          height="44"
          rx="5.76"
          fill="var(--ds-bg)"
          stroke="var(--ds-fg)"
          strokeOpacity="0.72"
          strokeWidth="1.2"
        />
        <circle cx="14" cy="16" r="3" fill="#4cbc64" />
        <text x="24" y="20" fontFamily="var(--font-sans)" fontSize="12" fontWeight="600" fill="var(--ds-fg)">
          fw-01
        </text>
        <text x="24" y="34" fontFamily="var(--font-mono)" fontSize="10" fill="var(--ds-card-muted-fg)">
          Te0/1 · 192.0.2.1
        </text>
      </g>

      {/* Node 2: core-sw-01 */}
      <g transform="translate(336, 162)">
        <rect
          width="148"
          height="44"
          rx="5.76"
          fill="var(--ds-bg)"
          stroke="var(--ds-primary)"
          strokeWidth="1.5"
        />
        <circle cx="14" cy="16" r="3" fill="#4cbc64" />
        <text x="24" y="20" fontFamily="var(--font-sans)" fontSize="12" fontWeight="600" fill="var(--ds-fg)">
          core-sw-01
        </text>
        <text x="24" y="34" fontFamily="var(--font-mono)" fontSize="10" fill="var(--ds-card-muted-fg)">
          SFP+1..4 · LACP
        </text>
      </g>

      {/* Node 3: pve-01 */}
      <g transform="translate(248, 282)">
        <rect
          width="96"
          height="44"
          rx="5.76"
          fill="var(--ds-bg)"
          stroke="var(--ds-fg)"
          strokeOpacity="0.72"
          strokeWidth="1.2"
        />
        <circle cx="13" cy="16" r="3" fill="#4cbc64" />
        <text x="22" y="20" fontFamily="var(--font-sans)" fontSize="11.5" fontWeight="600" fill="var(--ds-fg)">
          pve-01
        </text>
        <text x="22" y="34" fontFamily="var(--font-mono)" fontSize="10" fill="var(--ds-card-muted-fg)">
          ens1f0 · 10G
        </text>
      </g>

      {/* Node 4: nas-01 */}
      <g transform="translate(362, 282)">
        <rect
          width="96"
          height="44"
          rx="5.76"
          fill="var(--ds-bg)"
          stroke="var(--ds-fg)"
          strokeOpacity="0.72"
          strokeWidth="1.2"
        />
        <circle cx="13" cy="16" r="3" fill="#4cbc64" />
        <text x="22" y="20" fontFamily="var(--font-sans)" fontSize="11.5" fontWeight="600" fill="var(--ds-fg)">
          nas-01
        </text>
        <text x="22" y="34" fontFamily="var(--font-mono)" fontSize="10" fill="var(--ds-card-muted-fg)">
          bond0 · VLAN 20
        </text>
      </g>

      {/* Node 5: ap-01 */}
      <g transform="translate(476, 282)">
        <rect
          width="96"
          height="44"
          rx="5.76"
          fill="var(--ds-bg)"
          stroke="var(--ds-fg)"
          strokeOpacity="0.72"
          strokeWidth="1.2"
        />
        <circle cx="13" cy="16" r="3" fill="#4cbc64" />
        <text x="22" y="20" fontFamily="var(--font-sans)" fontSize="11.5" fontWeight="600" fill="var(--ds-fg)">
          ap-01
        </text>
        <text x="22" y="34" fontFamily="var(--font-mono)" fontSize="10" fill="var(--ds-card-muted-fg)">
          Gi0/7 · PoE+
        </text>
      </g>
    </svg>
  );
}

/**
 * Section #declare Specimen: Distinct Spatial Projection — Orthographic Rank-Plane Elevation.
 * Shows how `tier` locks vertical rank planes (`edge`, `core`, `access`, `endpoint`) and
 * `zone` draws spatial boundaries with zero x/y coordinates in YAML.
 */
export function TierZoneElevationSvg({ className }: { className?: string }) {
  const ranks = [
    { tier: 'edge', y: 58 },
    { tier: 'core', y: 148 },
    { tier: 'access', y: 234 },
    { tier: 'endpoint', y: 316 },
  ] as const;

  return (
    <svg
      viewBox="0 0 540 356"
      role="img"
      aria-labelledby="marrow-rank-title marrow-rank-desc"
      className={className}
    >
      <title id="marrow-rank-title">Tier rank planes and zone boundaries</title>
      <desc id="marrow-rank-desc">
        Four horizontal tier datum planes (edge, core, access, endpoint) intersected by two dashed zone containers (Internet Edge and Office LAN) placing six network nodes without coordinates.
      </desc>

      {/* Tier 4 Datum: horizontal rank elevation planes */}
      {ranks.map(({ tier, y }) => (
        <g key={tier}>
          <text
            x="12"
            y={y + 4}
            fontFamily="var(--font-mono)"
            fontSize="10.5"
            fill="var(--ds-card-muted-fg)"
          >
            {tier}
          </text>
          <line
            x1="78"
            y1={y}
            x2="526"
            y2={y}
            stroke="var(--ds-border)"
            strokeWidth="0.75"
          />
          <line
            x1="78"
            y1={y - 4}
            x2="78"
            y2={y + 4}
            stroke="var(--ds-card-muted-fg)"
            strokeWidth="0.9"
          />
        </g>
      ))}

      {/* Tier 3 Phantom & Zone boundaries (0.9px dashed 5 4) */}
      <rect
        x="92"
        y="18"
        width="430"
        height="76"
        rx="7.2"
        fill="none"
        stroke="var(--ds-card-muted-fg)"
        strokeOpacity="0.55"
        strokeWidth="0.9"
        strokeDasharray="5 4"
      />
      <text x="104" y="34" fontFamily="var(--font-mono)" fontSize="10" fill="var(--ds-card-muted-fg)">
        Internet Edge
      </text>

      <rect
        x="92"
        y="108"
        width="430"
        height="234"
        rx="7.2"
        fill="none"
        stroke="var(--ds-card-muted-fg)"
        strokeOpacity="0.55"
        strokeWidth="0.9"
        strokeDasharray="5 4"
      />
      <text x="104" y="124" fontFamily="var(--font-mono)" fontSize="10" fill="var(--ds-card-muted-fg)">
        Office LAN
      </text>

      {/* Orthogonal routed & access links */}
      {/* Tier 1 focal path: edge-rt-01 -> fw-01 -> core-sw-01 -> acc-sw-01 -> srv-01 */}
      <line x1="256" y1="58" x2="342" y2="58" stroke="var(--ds-primary)" strokeWidth="2.2" />
      <path
        d="M 402 78 V 112 H 308 V 128"
        fill="none"
        stroke="var(--ds-primary)"
        strokeWidth="2.2"
      />
      <path
        d="M 284 168 V 196 H 204 V 214"
        fill="none"
        stroke="var(--ds-primary)"
        strokeWidth="2.2"
      />
      <line x1="204" y1="254" x2="204" y2="296" stroke="var(--ds-primary)" strokeWidth="2.2" />

      {/* Secondary branch: core-sw-01 -> acc-sw-02 */}
      <path
        d="M 332 168 V 196 H 412 V 214"
        fill="none"
        stroke="var(--ds-card-muted-fg)"
        strokeOpacity="0.7"
        strokeWidth="1.2"
      />

      {/* Tier 2 Object enclosures (6 labeled nodes <= 7 ceiling) */}
      {[
        { id: 'edge-rt-01', port: 'Gi0/0', x: 136, y: 38 },
        { id: 'fw-01', port: 'Gi0/1', x: 342, y: 38 },
        { id: 'core-sw-01', port: 'Te1/0/1', x: 248, y: 128 },
        { id: 'acc-sw-01', port: 'Te1/0/48', x: 144, y: 214 },
        { id: 'acc-sw-02', port: 'Te1/0/48', x: 352, y: 214 },
        { id: 'srv-01', port: 'eth0 · VLAN 10', x: 144, y: 296 },
      ].map((node) => (
        <g key={node.id} transform={`translate(${node.x}, ${node.y})`}>
          <rect
            width="120"
            height="40"
            rx="5.76"
            fill="var(--ds-bg)"
            stroke="var(--ds-fg)"
            strokeOpacity="0.72"
            strokeWidth="1.2"
          />
          <circle cx="13" cy="15" r="2.8" fill="#4cbc64" />
          <text
            x="22"
            y="18.5"
            fontFamily="var(--font-sans)"
            fontSize="11.5"
            fontWeight="600"
            fill="var(--ds-fg)"
          >
            {node.id}
          </text>
          <text
            x="22"
            y="31.5"
            fontFamily="var(--font-mono)"
            fontSize="9.8"
            fill="var(--ds-card-muted-fg)"
          >
            {node.port}
          </text>
        </g>
      ))}
    </svg>
  );
}

const LAB_SWITCH_PORTS: readonly SwitchPortAssignment[] = [
  { port: 1, name: 'Gi0/1', peer: 'fw-01', peerPort: 'ix0', mode: 'trunk', vlan: 10, speed: '2.5G', status: 'up' },
  { port: 2, name: 'Gi0/2', peer: 'pve-01', peerPort: 'eno1', mode: 'trunk', vlan: 20, speed: '2.5G', status: 'up' },
  { port: 3, name: 'Gi0/3', peer: 'pve-02', peerPort: 'eno1', mode: 'trunk', vlan: 20, speed: '2.5G', status: 'up' },
  { port: 4, name: 'Gi0/4', peer: 'nas-01', peerPort: 'eth0', mode: 'access', vlan: 20, speed: '2.5G', status: 'up' },
  { port: 7, name: 'Gi0/7', peer: 'ap-01', peerPort: 'eth0', mode: 'trunk', vlan: 10, speed: '2.5G', poe: 'at', status: 'up' },
  { port: 8, name: 'Gi0/8', peer: 'ups-01', peerPort: 'mgmt0', mode: 'access', vlan: 10, speed: '1G', status: 'up' },
  { port: 'S1', name: 'SFP+1', peer: 'core-sw-01', peerPort: 'SFP+1', mode: 'trunk', vlan: 10, speed: '10G', transceiver: '10G-DAC', status: 'up' },
  { port: 'S2', name: 'SFP+2', peer: 'nas-01', peerPort: 'ens1f0', mode: 'access', vlan: 20, speed: '10G', transceiver: '10G-SR', status: 'up' },
];

/**
 * Live interactive @marrow/ui hardware & cabling specimen rendered directly on the landing page.
 * Zero fake live telemetry — purely declarative static wiring, VLANs, and line rates.
 */
export function HardwareSpecimenShowcase() {
  const [selected, setSelected] = useState<SwitchPortAssignment>(LAB_SWITCH_PORTS[6]!);

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
      <div className="flex flex-col justify-between rounded-[var(--radius-lg)] border border-[var(--ds-border)] bg-[var(--ds-bg)] p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-xs text-[var(--ds-card-muted-fg)]">
            &lt;SwitchUnit preset=&quot;10in-8x-rj45-2x-sfp+&quot; /&gt;
          </span>
          <span className="font-mono text-xs tabular-nums text-[var(--ds-card-muted-fg)]">
            Click any port to inspect wiring
          </span>
        </div>

        <div className="overflow-x-auto py-2">
          <SwitchUnit
            preset="10in-8x-rj45-2x-sfp+"
            vendor="MARROW"
            model="SW-10G-8P"
            ports={LAB_SWITCH_PORTS}
            idPrefix="landing-sw"
            onSelectPort={(port) => setSelected(port)}
          />
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--ds-border)] pt-3 font-mono text-xs tabular-nums">
          <span className="font-semibold text-[var(--ds-fg)]">
            {selected.name ?? `Port ${selected.port}`}
            {selected.peer ? ` → ${selected.peer}:${selected.peerPort}` : ' · Unpatched'}
          </span>
          <span className="text-[var(--ds-card-muted-fg)]">
            {[
              selected.speed,
              selected.mode,
              selected.vlan ? `VLAN ${selected.vlan}` : undefined,
              selected.poe ? 'PoE+' : undefined,
              selected.transceiver,
            ]
              .filter(Boolean)
              .join(' · ')}
          </span>
        </div>
      </div>

      <div className="flex flex-col justify-between gap-4 rounded-[var(--radius-lg)] border border-[var(--ds-border)] bg-[var(--ds-bg)] p-4 sm:p-5">
        <div>
          <span className="font-mono text-xs text-[var(--ds-card-muted-fg)]">
            &lt;PatchCord /&gt; · &lt;VlanBadge /&gt; · &lt;CableBadge /&gt;
          </span>
          <div className="mt-3 space-y-2.5">
            <PatchCord
              media="dac-twinax"
              speed="10G"
              lengthLabel="1.0m"
              label="SFP+1 → core-sw-01:SFP+1"
              idPrefix="landing-cord-dac"
            />
            <PatchCord
              media="cat6a"
              speed="2.5G"
              poe="at"
              lengthLabel="2.0m"
              label="Gi0/7 → ap-01:eth0"
              idPrefix="landing-cord-poe"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-t border-[var(--ds-border)] pt-3">
          <VlanBadge vlan={10} name="Mgmt" cidr="192.0.2.0/24" color="#4cbc64" />
          <VlanBadge vlan={20} name="Compute" cidr="198.51.100.0/24" color="#58a9e9" />
          <CableBadge media="dac-twinax" speed="10G" status="up" />
        </div>
      </div>
    </div>
  );
}
