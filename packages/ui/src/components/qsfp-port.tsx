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

export type QsfpPortProps = BasePortProps;
export { PortGroup, type PortGroupProps, type PortVlanPip };

const QSFP_SPEC: PortSpecConfig = {
  mediaKey: 'qsfp',
  mediaLabel: 'QSFP28',
  viewWidth: 96,
  viewHeight: 44,
  cassetteWidth: 'w-[52px]',
  cassetteWidthLg: 'w-[84px]',
  rightLedKind: 'optical',
  defaultSignal: '#19A9B8',
  renderSvg: ({ uid, connected }) => (
    <g>
      {/* Top 9 extruded aluminum riding heatsink fins */}
      {[8, 17.5, 27, 36.5, 46, 55.5, 65, 74.5, 84].map((fx) => (
        <rect
          key={fx}
          x={fx}
          y="2"
          width="4"
          height="6.5"
          rx="0.9"
          fill={`url(#${uid}-metal)`}
          stroke={HW_STROKE}
          strokeWidth="0.8"
        />
      ))}

      {/* Wide stamped gunmetal QSFP28 / QSFP-DD spine cage */}
      <rect
        x="2"
        y="8"
        width="92"
        height="33"
        rx="3"
        fill={`url(#${uid}-metal)`}
        stroke={HW_STROKE}
        strokeWidth="1.15"
      />

      {/* Deep MPO optical cage cavity */}
      <rect
        x="7"
        y="12.2"
        width="82"
        height="24.6"
        rx="2"
        fill={`url(#${uid}-bore)`}
        stroke="#09090b"
        strokeWidth="1.1"
      />

      {/* Precision MPO-12 optical ferrule block */}
      <rect
        x="13"
        y="16.2"
        width="70"
        height="15.2"
        rx="2"
        fill="#191920"
        stroke="#363642"
        strokeWidth="0.95"
      />

      {/* Left & right stainless MPO precision alignment guide pins */}
      {[18.5, 77.5].map((gx) => (
        <g key={gx}>
          <circle
            cx={gx}
            cy={23.8}
            r={2.4}
            fill={`url(#${uid}-ceramic)`}
            stroke="#27272a"
            strokeWidth="0.6"
          />
          <circle cx={gx - 0.6} cy={23.2} r={0.6} fill="#ffffff" />
        </g>
      ))}

      {/* 4 parallel high-speed MPO optical lane windows (4x25G / 4x100G) */}
      {[26.5, 39.2, 51.9, 64.6].map((lx) => (
        <g key={lx}>
          <rect
            x={lx}
            y="18.8"
            width="8.8"
            height="10"
            rx="1.4"
            fill="#070709"
            stroke="#3f3f4a"
            strokeWidth="0.8"
          />
          <circle
            cx={lx + 4.4}
            cy={23.8}
            r={2.2}
            fill={connected ? '#19A9B8' : '#27272a'}
          />
          <circle
            cx={lx + 3.8}
            cy={23.1}
            r={0.65}
            fill="#ffffff"
            fillOpacity={connected ? 0.65 : 0.2}
          />
        </g>
      ))}

      {/* Pull-tab bail latch bar */}
      <rect
        x="22"
        y="34"
        width="52"
        height="2"
        rx="1"
        fill={`url(#${uid}-metal)`}
      />
    </g>
  ),
};

function QsfpPortBase({ className, ...props }: QsfpPortProps) {
  return <PortCassette spec={QSFP_SPEC} className={className} {...props} />;
}

export const QSFP_PORT_SPEC = QSFP_SPEC;

export const QsfpPort = Object.assign(QsfpPortBase, {
  Group: PortGroup,
  portSpec: QSFP_SPEC,
});
