import { ImageResponse } from 'next/og';
import { DEFAULT_TITLE } from '@/lib/seo';

export const alt = DEFAULT_TITLE;
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/**
 * 1200 x 630 Open Graph cover built per IndexOfRajkumar visual-and-diagrams & github-oss SOPs:
 * - Pure-Neutral #0A0A0A ground (90%+ neutral canvas, zero aurora blobs, zero RN personal mark)
 * - Central 85% safe zone (104px horizontal, 80px vertical margins)
 * - Programmatic ISO 128 four-tier topology schematic with HTML text overlays (Satori forbids <svg><text>)
 */
export default function OpenGraphImage() {
  const nodes = [
    { id: 'fw-01', left: 156, top: 50, width: 148, active: false },
    { id: 'core-sw-01', left: 144, top: 176, width: 172, active: true },
    { id: 'pve-01', left: 46, top: 302, width: 112, active: false },
    { id: 'nas-01', left: 174, top: 302, width: 112, active: false },
    { id: 'ap-01', left: 302, top: 302, width: 112, active: false },
  ];

  return new ImageResponse(
    (
      <div
        style={{
          width: '1200px',
          height: '630px',
          display: 'flex',
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          backgroundColor: '#0A0A0A',
          color: '#FAFAFA',
          padding: '80px 104px',
          fontFamily: 'sans-serif',
        }}
      >
        {/* Left column: concise identity inside safe zone */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            width: '440px',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              marginBottom: '22px',
            }}
          >
            <div
              style={{
                width: '8px',
                height: '8px',
                borderRadius: '2px',
                backgroundColor: '#58A9E9',
              }}
            />
            <span
              style={{
                fontSize: '17px',
                letterSpacing: '0.08em',
                color: '#A1A1A1',
              }}
            >
              MARROW
            </span>
          </div>

          <div
            style={{
              fontSize: '48px',
              fontWeight: 600,
              lineHeight: 1.12,
              letterSpacing: '-0.02em',
              color: '#FAFAFA',
            }}
          >
            YAML to offline network diagrams.
          </div>

          <div
            style={{
              marginTop: '20px',
              fontSize: '20px',
              lineHeight: 1.45,
              color: '#A1A1A1',
            }}
          >
            Declarative topology compiler and 38 shadcn/ui SVG hardware primitives.
          </div>
        </div>

        {/* Right column: ISO 128 four-tier topology schematic */}
        <div
          style={{
            position: 'relative',
            display: 'flex',
            width: '500px',
            height: '440px',
            backgroundColor: '#111111',
            border: '1px solid #262626',
            borderRadius: '8px',
            padding: '20px',
          }}
        >
          <svg width="460" height="400" viewBox="0 0 460 400">
            {/* Tier 4 Datum lines */}
            <line x1="16" y1="74" x2="444" y2="74" stroke="#222222" strokeWidth="1" />
            <line x1="16" y1="200" x2="444" y2="200" stroke="#222222" strokeWidth="1" />
            <line x1="16" y1="326" x2="444" y2="326" stroke="#222222" strokeWidth="1" />

            {/* Tier 3 Zone boundaries (dashed 6 5) */}
            <rect
              x="24"
              y="24"
              width="412"
              height="96"
              rx="7"
              fill="none"
              stroke="#525252"
              strokeWidth="1"
              strokeDasharray="6 5"
            />
            <rect
              x="24"
              y="140"
              width="412"
              height="236"
              rx="7"
              fill="none"
              stroke="#525252"
              strokeWidth="1"
              strokeDasharray="6 5"
            />

            {/* Tier 1 Focal Signal: 2.5px Night Blue 802.1Q trunk */}
            <line x1="227" y1="98" x2="227" y2="176" stroke="#58A9E9" strokeWidth="2.5" />
            <line x1="233" y1="98" x2="233" y2="176" stroke="#58A9E9" strokeWidth="2.5" />
            <path
              d="M 200 224 V 264 H 102 V 302"
              fill="none"
              stroke="#58A9E9"
              strokeWidth="2.5"
            />
            <line x1="230" y1="224" x2="230" y2="302" stroke="#737373" strokeWidth="1.4" />
            <path
              d="M 260 224 V 264 H 358 V 302"
              fill="none"
              stroke="#737373"
              strokeWidth="1.2"
              strokeDasharray="5 4"
            />
          </svg>

          {/* Tier 2 Hardware Enclosures rendered as Satori flex overlays */}
          {nodes.map((node) => (
            <div
              key={node.id}
              style={{
                position: 'absolute',
                left: `${20 + node.left}px`,
                top: `${20 + node.top}px`,
                width: `${node.width}px`,
                height: '48px',
                borderRadius: '6px',
                backgroundColor: '#171717',
                border: node.active ? '1.8px solid #58A9E9' : '1.4px solid #737373',
                display: 'flex',
                alignItems: 'center',
                padding: '0 14px',
                gap: '10px',
              }}
            >
              <div
                style={{
                  width: '7px',
                  height: '7px',
                  borderRadius: '999px',
                  backgroundColor: '#4CBC64',
                }}
              />
              <span
                style={{
                  fontSize: '15px',
                  fontWeight: 600,
                  color: '#FAFAFA',
                }}
              >
                {node.id}
              </span>
            </div>
          ))}
        </div>
      </div>
    ),
    {
      ...size,
    },
  );
}
