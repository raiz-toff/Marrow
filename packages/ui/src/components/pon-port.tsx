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

export type PonPortProps = BasePortProps;
export { PortGroup, type PortGroupProps, type PortVlanPip };

const PON_SPEC: PortSpecConfig = {
  mediaKey: 'pon',
  mediaLabel: 'PON Fiber',
  viewWidth: 64,
  viewHeight: 44,
  cassetteWidth: 'w-[36px]',
  cassetteWidthLg: 'w-[58px]',
  rightLedKind: 'optical',
  defaultSignal: '#4cbc64',
  renderSvg: ({ uid, connected }) => (
    <g>
      {/* Outer bulkhead adapter frame */}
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

      {/* Signature SC/APC angled-polish Leaf-Green keyed inner shroud */}
      <path
        d="M26 4.5H38V8.5H50.5V37.5H13.5V8.5H26V4.5Z"
        fill={`url(#${uid}-bore)`}
        stroke="#4cbc64"
        strokeOpacity={connected ? 0.85 : 0.45}
        strokeWidth="1.35"
        strokeLinejoin="round"
      />

      {/* Cylindrical SC alignment sleeve */}
      <circle
        cx="32"
        cy="23.2"
        r="11.2"
        fill="#111613"
        stroke="#273a2d"
        strokeWidth="1.1"
      />
      <circle
        cx="32"
        cy="23.2"
        r="8.2"
        fill="#060807"
        stroke="#1e2b22"
        strokeWidth="0.8"
      />

      {/* Precision circular 2.5mm zirconia ceramic SC ferrule + 8° APC green laser core */}
      <circle
        cx="32"
        cy="23.2"
        r="5.2"
        fill={`url(#${uid}-ceramic)`}
        stroke="#3f3f46"
        strokeWidth="0.7"
      />
      <circle
        cx="32"
        cy="23.2"
        r="2.0"
        fill={connected ? '#4cbc64' : '#18181b'}
      />
      <circle
        cx="30.8"
        cy="21.9"
        r="0.75"
        fill="#ffffff"
        fillOpacity="0.7"
      />
    </g>
  ),
};

function PonPortBase({ className, ...props }: PonPortProps) {
  return <PortCassette spec={PON_SPEC} className={className} {...props} />;
}

export const PON_PORT_SPEC = PON_SPEC;

export const PonPort = Object.assign(PonPortBase, {
  Group: PortGroup,
  portSpec: PON_SPEC,
});
