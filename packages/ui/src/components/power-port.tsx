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

export type PowerPortProps = BasePortProps;
export { PortGroup, type PortGroupProps, type PortVlanPip };

const POWER_SPEC: PortSpecConfig = {
  mediaKey: 'power',
  mediaLabel: 'IEC Power',
  viewWidth: 68,
  viewHeight: 44,
  cassetteWidth: 'w-[38px]',
  cassetteWidthLg: 'w-[62px]',
  rightLedKind: 'power',
  defaultSignal: '#f2af54',
  renderSvg: ({ uid }) => (
    <g>
      {/* Molded IEC 60320 C14 outer chassis bezel */}
      <rect
        x="2.5"
        y="2.5"
        width="63"
        height="39"
        rx="3.5"
        fill={`url(#${uid}-metal)`}
        stroke={HW_STROKE}
        strokeWidth="1.15"
      />

      {/* Deep chamfered-pentagon IEC C14 safety shroud well */}
      <path
        d="M19.5 7H48.5L58.5 17V36.5H9.5V17L19.5 7Z"
        fill={`url(#${uid}-bore)`}
        stroke="#09090b"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      {/* Inner 1-point perspective wall bevel */}
      <path
        d="M21.5 10.5H46.5L54.2 18.2V33H13.8V18.2L21.5 10.5Z"
        fill="#08080a"
        stroke="#26262e"
        strokeWidth="0.8"
        strokeLinejoin="round"
      />

      {/* 3 vertical brass/nickel IEC blades: Earth (top-center), Line & Neutral (bottom) */}
      {[
        { x: 32.1, y: 12.2, h: 9.8 },
        { x: 19.6, y: 21.8, h: 9.6 },
        { x: 44.6, y: 21.8, h: 9.6 },
      ].map((b, idx) => (
        <g key={idx}>
          <rect
            x={b.x - 1}
            y={b.y - 0.8}
            width="5.8"
            height={b.h + 1.6}
            rx="1"
            fill="#040405"
          />
          <rect
            x={b.x}
            y={b.y}
            width="3.8"
            height={b.h}
            rx="0.8"
            fill={`url(#${uid}-gold)`}
            stroke="#78350f"
            strokeWidth="0.55"
          />
          <rect
            x={b.x + 0.7}
            y={b.y + 0.8}
            width="1.1"
            height={b.h - 1.6}
            rx="0.4"
            fill="#fef3c7"
            fillOpacity="0.6"
          />
        </g>
      ))}
    </g>
  ),
};

function PowerPortBase({ className, ...props }: PowerPortProps) {
  return <PortCassette spec={POWER_SPEC} className={className} {...props} />;
}

export const POWER_PORT_SPEC = POWER_SPEC;

export const PowerPort = Object.assign(PowerPortBase, {
  Group: PortGroup,
  portSpec: POWER_SPEC,
});
