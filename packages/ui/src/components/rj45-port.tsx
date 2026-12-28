'use client';

import React from 'react';
import { HW_BEVEL, HW_STROKE } from './hardware-defs.js';
import {
  PortCassette,
  PortGroup,
  SmdLedSvg,
  type BasePortProps,
  type PortGroupProps,
  type PortSpecConfig,
  type PortVlanPip,
} from './port-cassette.js';

export type Rj45PortProps = BasePortProps;
export { PortGroup, type PortGroupProps, type PortVlanPip };

const RJ45_SPEC: PortSpecConfig = {
  mediaKey: 'rj45',
  mediaLabel: 'RJ45',
  viewWidth: 64,
  viewHeight: 44,
  cassetteWidth: 'w-[36px]',
  cassetteWidthLg: 'w-[58px]',
  rightLedKind: 'poe',
  defaultSignal: '#58a9e9',
  flippable: true,
  integratedLeds: true,
  renderSvg: ({ uid, leftLed, rightLed }) => (
    <g>
      {/* Stealth gunmetal MagJack EMI shield outer housing */}
      <rect
        x="2"
        y="2"
        width="60"
        height="40"
        rx="3"
        fill={`url(#${uid}-metal)`}
        stroke={HW_STROKE}
        strokeWidth="1.15"
      />
      {/* Top inner specular catch-light */}
      <line
        x1="4.5"
        y1="3.4"
        x2="59.5"
        y2="3.4"
        stroke={HW_BEVEL}
        strokeWidth="0.9"
      />

      {/* Integrated corner SMD LED prisms flanking the 8P8C T-latch */}
      <SmdLedSvg x={6} y={5.2} w={9.5} h={4.6} color={leftLed} />
      <SmdLedSvg x={48.5} y={5.2} w={9.5} h={4.6} color={rightLed} />

      {/* Stepped 8P8C T-latch recessed bore */}
      <path
        d="M25 5.2H39V9.8H44.5V14.2H54.5V38.5H9.5V14.2H19.5V9.8H25V5.2Z"
        fill={`url(#${uid}-bore)`}
        stroke="#09090b"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />

      {/* Inner 1-point perspective cavity side bevels & backplane */}
      <path
        d="M9.5 38.5L14.5 33.2H49.5L54.5 38.5Z"
        fill={`url(#${uid}-wall)`}
      />
      <rect
        x="14.5"
        y="17.5"
        width="35"
        height="15.7"
        rx="1"
        fill="#070709"
        stroke="#27272f"
        strokeWidth="0.6"
      />

      {/* Side EMI spring-grounding fingers */}
      <rect
        x="9.8"
        y="20"
        width="2.2"
        height="10"
        rx="0.7"
        fill={`url(#${uid}-metal)`}
      />
      <rect
        x="52"
        y="20"
        width="2.2"
        height="10"
        rx="0.7"
        fill={`url(#${uid}-metal)`}
      />

      {/* All 8 precision gold 8P8C spring-wire contacts + dark comb guide slots */}
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
        const px = 17.1 + i * 4.1;
        return (
          <g key={i}>
            <rect
              x={px - 0.35}
              y={24.2}
              width={2.1}
              height={13.8}
              rx="0.6"
              fill="#050506"
            />
            <rect
              x={px}
              y={24.8}
              width={1.45}
              height={12.8}
              rx="0.65"
              fill={`url(#${uid}-gold)`}
            />
          </g>
        );
      })}
    </g>
  ),
};

function Rj45PortBase({ className, ...props }: Rj45PortProps) {
  return <PortCassette spec={RJ45_SPEC} className={className} {...props} />;
}

export const RJ45_PORT_SPEC = RJ45_SPEC;

export const Rj45Port = Object.assign(Rj45PortBase, {
  Group: PortGroup,
  portSpec: RJ45_SPEC,
});
