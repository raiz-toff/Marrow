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

export type SerialPortProps = BasePortProps;
export { PortGroup, type PortGroupProps, type PortVlanPip };

function hexPoints(cx: number, cy: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i + Math.PI / 6;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`);
  }
  return pts.join(' ');
}

const SERIAL_SPEC: PortSpecConfig = {
  mediaKey: 'serial',
  mediaLabel: 'RS-232 DB9',
  viewWidth: 78,
  viewHeight: 44,
  cassetteWidth: 'w-[44px]',
  cassetteWidthLg: 'w-[70px]',
  defaultSignal: '#f2af54',
  renderSvg: ({ uid }) => (
    <g>
      {/* Anodized rectangular D-sub mounting flange */}
      <rect
        x="2"
        y="4"
        width="74"
        height="36"
        rx="3"
        fill={`url(#${uid}-metal)`}
        stroke={HW_STROKE}
        strokeWidth="1.15"
      />

      {/* Left & right machined hexagonal #4-40 jackscrew standoffs */}
      {[10.5, 67.5].map((hx) => (
        <g key={hx}>
          <polygon
            points={hexPoints(hx, 22, 5.4)}
            fill="color-mix(in srgb, var(--foreground) 14%, var(--muted))"
            stroke={HW_STROKE}
            strokeWidth="0.95"
          />
          <circle
            cx={hx}
            cy={22}
            r={2.1}
            fill="#09090b"
            stroke="#3f3f46"
            strokeWidth="0.7"
          />
        </g>
      ))}

      {/* Raised gunmetal D-subminiature trapezoidal shield + recessed D-cavity */}
      <path
        d="M21.5 9.5H56.5C59 9.5 60.8 11.7 60.2 14.2L57.5 29.8C57.1 32.1 55.2 33.8 52.8 33.8H25.2C22.8 33.8 20.9 32.1 20.5 29.8L17.8 14.2C17.2 11.7 19 9.5 21.5 9.5Z"
        fill="color-mix(in srgb, var(--foreground) 14%, var(--muted))"
        stroke={HW_STROKE}
        strokeWidth="1.1"
      />
      <path
        d="M23.4 12.2H54.6C56.4 12.2 57.7 13.8 57.3 15.6L55.1 28.4C54.8 30.1 53.3 31.3 51.6 31.3H26.4C24.7 31.3 23.2 30.1 22.9 28.4L20.7 15.6C20.3 13.8 21.6 12.2 23.4 12.2Z"
        fill={`url(#${uid}-bore)`}
        stroke="#09090b"
        strokeWidth="0.95"
      />

      {/* 9 precision circular gold-plated male RS-232 pins (5 top + 4 staggered bottom) */}
      {[26.6, 32.8, 39, 45.2, 51.4].map((px) => (
        <g key={`t-${px}`}>
          <circle
            cx={px}
            cy={18.2}
            r={2.05}
            fill={`url(#${uid}-gold)`}
            stroke="#451a03"
            strokeWidth="0.55"
          />
          <circle cx={px - 0.55} cy={17.6} r={0.55} fill="#fef3c7" />
        </g>
      ))}
      {[29.7, 35.9, 42.1, 48.3].map((px) => (
        <g key={`b-${px}`}>
          <circle
            cx={px}
            cy={25.4}
            r={2.05}
            fill={`url(#${uid}-gold)`}
            stroke="#451a03"
            strokeWidth="0.55"
          />
          <circle cx={px - 0.55} cy={24.8} r={0.55} fill="#fef3c7" />
        </g>
      ))}
    </g>
  ),
};

function SerialPortBase({ className, ...props }: SerialPortProps) {
  return <PortCassette spec={SERIAL_SPEC} className={className} {...props} />;
}

export const SERIAL_PORT_SPEC = SERIAL_SPEC;

export const SerialPort = Object.assign(SerialPortBase, {
  Group: PortGroup,
  portSpec: SERIAL_SPEC,
});
