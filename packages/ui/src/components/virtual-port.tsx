'use client';

import React from 'react';
import {
  PortCassette,
  PortGroup,
  type BasePortProps,
  type PortGroupProps,
  type PortSpecConfig,
  type PortVlanPip,
} from './port-cassette.js';

export type VirtualPortProps = BasePortProps;
export { PortGroup, type PortGroupProps, type PortVlanPip };

const VIRTUAL_SPEC: PortSpecConfig = {
  mediaKey: 'virtual',
  mediaLabel: 'Virtual',
  viewWidth: 64,
  viewHeight: 44,
  cassetteWidth: 'w-[36px]',
  cassetteWidthLg: 'w-[58px]',
  defaultSignal: '#19A9B8',
  dashedBorder: true,
  renderSvg: ({ uid, connected, signalColor }) => {
    const strokeHex = connected ? (signalColor ?? '#19A9B8') : '#737373';
    return (
      <g>
        {/* Dashed logical CAD bus bay */}
        <rect
          x="3.5"
          y="3.5"
          width="57"
          height="37"
          rx="3"
          fill={`url(#${uid}-bore)`}
          stroke={strokeHex}
          strokeOpacity={connected ? 0.7 : 0.35}
          strokeWidth="1.2"
          strokeDasharray="3.5 2.5"
        />

        {/* Parallel encrypted tunnel rails */}
        <line
          x1="21"
          y1="19.5"
          x2="43"
          y2="19.5"
          stroke={strokeHex}
          strokeOpacity={connected ? 0.85 : 0.4}
          strokeWidth="1.35"
          strokeDasharray="2.5 2"
        />
        <line
          x1="21"
          y1="24.5"
          x2="43"
          y2="24.5"
          stroke={strokeHex}
          strokeOpacity={connected ? 0.85 : 0.4}
          strokeWidth="1.35"
          strokeDasharray="2.5 2"
        />

        {/* Left & right logical VTEP / WireGuard endpoint nodes */}
        {[15.5, 48.5].map((cx) => (
          <g key={cx}>
            <circle
              cx={cx}
              cy={22}
              r={5.8}
              fill="#12161b"
              stroke={strokeHex}
              strokeOpacity={connected ? 0.9 : 0.45}
              strokeWidth="1.35"
            />
            <circle
              cx={cx}
              cy={22}
              r={2.2}
              fill={strokeHex}
              fillOpacity={connected ? 0.95 : 0.4}
            />
          </g>
        ))}
      </g>
    );
  },
};

function VirtualPortBase({ className, ...props }: VirtualPortProps) {
  return <PortCassette spec={VIRTUAL_SPEC} className={className} {...props} />;
}

export const VIRTUAL_PORT_SPEC = VIRTUAL_SPEC;

export const VirtualPort = Object.assign(VirtualPortBase, {
  Group: PortGroup,
  portSpec: VIRTUAL_SPEC,
});
