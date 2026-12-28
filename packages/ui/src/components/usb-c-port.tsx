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

export type UsbCPortProps = BasePortProps;
export { PortGroup, type PortGroupProps, type PortVlanPip };

const USB_C_SPEC: PortSpecConfig = {
  mediaKey: 'usb-c',
  mediaLabel: 'USB-C',
  viewWidth: 58,
  viewHeight: 44,
  cassetteWidth: 'w-[34px]',
  cassetteWidthLg: 'w-[54px]',
  defaultSignal: '#58a9e9',
  renderSvg: ({ uid }) => (
    <g>
      {/* Anodized mounting bezel */}
      <rect
        x="2.5"
        y="3"
        width="53"
        height="38"
        rx="3"
        fill={`url(#${uid}-metal)`}
        stroke={HW_STROKE}
        strokeWidth="1.15"
      />

      {/* Seamless drawn gunmetal Type-C stadium shell */}
      <rect
        x="6.5"
        y="12"
        width="45"
        height="20"
        rx="10"
        fill="color-mix(in srgb, var(--foreground) 14%, var(--muted))"
        stroke={HW_STROKE}
        strokeWidth="1.1"
      />
      <rect
        x="9"
        y="14.4"
        width="40"
        height="15.2"
        rx="7.6"
        fill={`url(#${uid}-bore)`}
        stroke="#09090b"
        strokeWidth="0.9"
      />

      {/* Centered reversible 24-pin Type-C tongue wafer + top/bottom gold micro-contacts */}
      <rect
        x="15"
        y="20.2"
        width="28"
        height="3.6"
        rx="1.4"
        fill="#d4d4d8"
        stroke="#3f3f46"
        strokeWidth="0.6"
      />
      {[17.5, 20.7, 23.9, 27.1, 30.3, 33.5, 36.7, 39.9].map((px) => (
        <g key={px}>
          <rect
            x={px}
            y="19.1"
            width="1.5"
            height="1.2"
            rx="0.3"
            fill={`url(#${uid}-gold)`}
          />
          <rect
            x={px}
            y="23.7"
            width="1.5"
            height="1.2"
            rx="0.3"
            fill={`url(#${uid}-gold)`}
          />
        </g>
      ))}
    </g>
  ),
};

function UsbCPortBase({ className, ...props }: UsbCPortProps) {
  return <PortCassette spec={USB_C_SPEC} className={className} {...props} />;
}

export const USB_C_PORT_SPEC = USB_C_SPEC;

export const UsbCPort = Object.assign(UsbCPortBase, {
  Group: PortGroup,
  portSpec: USB_C_SPEC,
});
