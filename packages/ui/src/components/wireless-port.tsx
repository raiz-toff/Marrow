'use client';

import React from 'react';
import { HW_STROKE } from './hardware-defs.js';
import {
  PortCassette,
  PortGroup,
  type BasePortProps,
  type PortGroupProps,
  type PortSpecConfig,
  type PortVlanPip,
} from './port-cassette.js';

export type WirelessPortProps = BasePortProps;
export { PortGroup, type PortGroupProps, type PortVlanPip };

function hexPoints(cx: number, cy: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`);
  }
  return pts.join(' ');
}

const WIRELESS_SPEC: PortSpecConfig = {
  mediaKey: 'wireless',
  mediaLabel: 'RF Coax',
  viewWidth: 64,
  viewHeight: 44,
  cassetteWidth: 'w-[36px]',
  cassetteWidthLg: 'w-[58px]',
  rightLedKind: 'rf',
  defaultSignal: '#19A9B8',
  renderSvg: ({ uid }) => (
    <g>
      {/* Anodized RF bulkhead mounting plate */}
      <rect
        x="4"
        y="2.5"
        width="56"
        height="39"
        rx="3"
        fill={`url(#${uid}-metal)`}
        stroke={HW_STROKE}
        strokeWidth="1.15"
      />

      {/* Machined gold-plated hexagonal RP-SMA lock-nut + washer */}
      <circle
        cx="32"
        cy="22"
        r="16.5"
        fill="#141418"
        stroke="#2c2c34"
        strokeWidth="0.9"
      />
      <polygon
        points={hexPoints(32, 22, 15.2)}
        fill={`url(#${uid}-gold)`}
        stroke="#78350f"
        strokeWidth="1"
      />

      {/* Threaded brass coaxial outer conductor barrel */}
      <circle
        cx="32"
        cy="22"
        r="10.6"
        fill={`url(#${uid}-gold)`}
        stroke="#451a03"
        strokeWidth="1"
      />

      {/* White PTFE (Teflon) dielectric insulator ring */}
      <circle
        cx="32"
        cy="22"
        r="7.4"
        fill={`url(#${uid}-ceramic)`}
        stroke="#52525b"
        strokeWidth="0.7"
      />

      {/* Center gold RF conductor pin & coax socket */}
      <circle
        cx="32"
        cy="22"
        r="3.1"
        fill="#18181b"
        stroke="#78350f"
        strokeWidth="0.6"
      />
      <circle cx="32" cy="22" r="1.9" fill={`url(#${uid}-gold)`} />
      <circle cx="31.3" cy="21.3" r="0.65" fill="#fef3c7" />
    </g>
  ),
};

function WirelessPortBase({ className, ...props }: WirelessPortProps) {
  return <PortCassette spec={WIRELESS_SPEC} className={className} {...props} />;
}

export const WIRELESS_PORT_SPEC = WIRELESS_SPEC;

export const WirelessPort = Object.assign(WirelessPortBase, {
  Group: PortGroup,
  portSpec: WIRELESS_SPEC,
});
