'use client';

import React from 'react';
import {
  PortCassette,
  PortGroup,
  SmdLedSvg,
  type BasePortProps,
  type PortGroupProps,
  type PortSpecConfig,
  type PortVlanPip,
} from './port-cassette.js';

export type ConsolePortProps = BasePortProps;
export { PortGroup, type PortGroupProps, type PortVlanPip };

const CONSOLE_SPEC: PortSpecConfig = {
  mediaKey: 'console',
  mediaLabel: 'Console',
  viewWidth: 64,
  viewHeight: 44,
  cassetteWidth: 'w-[36px]',
  cassetteWidthLg: 'w-[58px]',
  defaultSignal: '#19A9B8',
  flippable: true,
  integratedLeds: true,
  renderSvg: ({ uid, leftLed }) => (
    <g>
      {/* Brushed outer frame + Glacier-Aqua OOB console identification collar */}
      <rect
        x="2"
        y="2"
        width="60"
        height="40"
        rx="3"
        fill={`url(#${uid}-metal)`}
        stroke="#19A9B8"
        strokeOpacity="0.8"
        strokeWidth="1.35"
      />
      <rect
        x="3.6"
        y="3.6"
        width="56.8"
        height="36.8"
        rx="2"
        fill="none"
        stroke="#19A9B8"
        strokeOpacity="0.32"
        strokeWidth="1.2"
      />

      {/* Left SMD session LED + right etched CLI prompt glyph `>_` */}
      <SmdLedSvg x={6} y={5.4} w={9.2} h={4.5} color={leftLed} />
      <path
        d="M49.5 6.2L52 7.8L49.5 9.4M53.3 9.4H56.8"
        fill="none"
        stroke="#19A9B8"
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Stepped 8P8C rollover bore */}
      <path
        d="M25 5.4H39V9.8H44.5V14.2H54.5V38.5H9.5V14.2H19.5V9.8H25V5.4Z"
        fill={`url(#${uid}-bore)`}
        stroke="#09090b"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
      <path
        d="M9.5 38.5L14.5 33.2H49.5L54.5 38.5Z"
        fill={`url(#${uid}-wall)`}
      />

      {/* 8 gold RS-232 rollover contacts */}
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
        const px = 17.1 + i * 4.1;
        return (
          <rect
            key={i}
            x={px}
            y={25.2}
            width={1.45}
            height={12.4}
            rx="0.65"
            fill={`url(#${uid}-gold)`}
          />
        );
      })}
    </g>
  ),
};

function ConsolePortBase({ className, ...props }: ConsolePortProps) {
  return <PortCassette spec={CONSOLE_SPEC} className={className} {...props} />;
}

export const CONSOLE_PORT_SPEC = CONSOLE_SPEC;

export const ConsolePort = Object.assign(ConsolePortBase, {
  Group: PortGroup,
  portSpec: CONSOLE_SPEC,
});
