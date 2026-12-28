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

export type SfpPortProps = BasePortProps;
export { PortGroup, type PortGroupProps, type PortVlanPip };

const SFP_SPEC: PortSpecConfig = {
  mediaKey: 'sfp',
  mediaLabel: 'SFP+',
  viewWidth: 76,
  viewHeight: 44,
  cassetteWidth: 'w-[42px]',
  cassetteWidthLg: 'w-[68px]',
  rightLedKind: 'optical',
  defaultSignal: '#19A9B8',
  renderSvg: ({ uid, connected }) => (
    <g>
      {/* Stamped gunmetal SFP+ EMI cage bezel */}
      <rect
        x="2"
        y="3"
        width="72"
        height="38"
        rx="3"
        fill={`url(#${uid}-metal)`}
        stroke={HW_STROKE}
        strokeWidth="1.15"
      />
      {/* Top EMI ground spring-finger tabs */}
      {[12, 27, 43, 58].map((tx) => (
        <rect
          key={tx}
          x={tx}
          y="1.6"
          width="6.5"
          height="2.2"
          rx="0.7"
          fill={`url(#${uid}-metal)`}
          stroke={HW_STROKE}
          strokeWidth="0.7"
        />
      ))}

      {/* Deep transceiver receptacle cavity */}
      <rect
        x="6.5"
        y="7.5"
        width="63"
        height="29"
        rx="2"
        fill={`url(#${uid}-bore)`}
        stroke="#09090b"
        strokeWidth="1.1"
      />

      {/* Center duplex LC divider septum */}
      <rect
        x="36.6"
        y="8.2"
        width="2.8"
        height="24.5"
        rx="0.8"
        fill={`url(#${uid}-metal)`}
      />

      {/* Twin Duplex LC Optical Bores (RX left, TX right) + Zirconia Ceramic Ferrules */}
      {[21.5, 54.5].map((cx) => (
        <g key={cx}>
          {/* Outer optical alignment sleeve */}
          <circle
            cx={cx}
            cy={20.8}
            r={9.6}
            fill="#131318"
            stroke="#2e2e38"
            strokeWidth="1.1"
          />
          <circle
            cx={cx}
            cy={20.8}
            r={6.8}
            fill="#070709"
            stroke="#22222a"
            strokeWidth="0.8"
          />
          {/* Smooth circular white zirconia ceramic ferrule */}
          <circle
            cx={cx}
            cy={20.8}
            r={4.2}
            fill={`url(#${uid}-ceramic)`}
            stroke="#3f3f46"
            strokeWidth="0.65"
          />
          {/* Single-mode / multimode laser fiber core */}
          <circle
            cx={cx}
            cy={20.8}
            r={1.65}
            fill={connected ? '#19A9B8' : '#18181b'}
          />
          <circle
            cx={cx - 1.1}
            cy={19.6}
            r={0.65}
            fill="#ffffff"
            fillOpacity="0.65"
          />
        </g>
      ))}

      {/* Bottom pull-bail metal latch bar */}
      <rect
        x="15"
        y="33.2"
        width="46"
        height="2.4"
        rx="1.1"
        fill={`url(#${uid}-metal)`}
        stroke="#09090b"
        strokeWidth="0.6"
      />
    </g>
  ),
};

function SfpPortBase({ className, ...props }: SfpPortProps) {
  return <PortCassette spec={SFP_SPEC} className={className} {...props} />;
}

export const SFP_PORT_SPEC = SFP_SPEC;

export const SfpPort = Object.assign(SfpPortBase, {
  Group: PortGroup,
  portSpec: SFP_SPEC,
});
