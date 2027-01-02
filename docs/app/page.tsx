import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { HomeLayout } from 'fumadocs-ui/layouts/home';
import {
  FileHtmlIcon,
  GitCommitIcon,
  WifiSlashIcon,
} from '@phosphor-icons/react/dist/ssr';
import { baseOptions } from '@/lib/layout.shared';
import { DemoExample, type Example } from '@/components/live-diagram';
import { CopyCommand, SetupPrompt } from '@/components/agent-setup-card';
import {
  CompilerCutawaySvg,
  HardwareSpecimenShowcase,
  TierZoneElevationSvg,
} from '@/components/landing-diagrams';
import { AUTHOR_URL, buildHomeJsonLd } from '@/lib/seo';

const REPO = 'https://github.com/raiz-toff/Marrow';
const AGENTS = ['Claude Code', 'Cursor', 'Antigravity', 'Cline', 'Windsurf'];

const demo = (id: string, label: string, file: string): Example => ({
  id,
  label,
  file,
  yaml: readFileSync(join(process.cwd(), 'demos', file), 'utf8'),
});

// An excerpt of fixtures/valid/small-office.yaml using RFC 5737 documentation IPs.
const OFFICE_YAML = `zones:
  - id: edge
    name: Internet Edge
  - id: office
    name: Office LAN

devices:
  - id: edge-rt-01
    name: Edge Router
    icon: affinity/tile/route
    tier: edge
    zone: edge
  - id: fw-01
    name: Perimeter Firewall
    icon: affinity/tile/firewall
    tier: edge
    zone: edge
  - id: core-sw-01
    name: Core Switch
    icon: affinity/tile/switch-multilaye
    tier: core
    zone: office
  # ... access switches and endpoints follow, then links`;

type Line = [kind: 'cmd' | 'err' | 'warn' | 'ok' | 'dim' | 'out', text: string];
const SESSION: Line[] = [
  ['cmd', 'npm run validate -- input/office.yaml'],
  ['err', '✖ MRW-E010 devices[1].icon:8:50  Unknown icon "affinity/tile/firewal" for device "fw-01"'],
  ['dim', '    did you mean: affinity/tile/firewall, affinity/tile/firewall3, affinity/tile/camera'],
  ['dim', '    hint: browse the catalog with `marrow icons search <keyword>`'],
  ['err', '✖ MRW-E009 links[1].to:12:31  Link references unknown device "core-sw-02"'],
  ['dim', '    did you mean: core-sw-01'],
  ['warn', '▲ MRW-W103 devices[2]:9:5  Device "core-sw-01" has no links'],
  ['err', '✖ 2 errors, 1 warning (input/office.yaml)'],
  ['dim', '# the agent fixes the icon ID and the device reference'],
  ['cmd', 'npm run validate -- input/office.yaml'],
  ['ok', '✔ 0 errors, 0 warnings (input/office.yaml)'],
  ['cmd', 'npm run snapshot -- input/office.yaml -o office.png'],
  ['out', 'snapshot office.png (3 nodes, 2 edges)'],
  ['cmd', 'npm run build -- input/office.yaml --single -o office.html'],
  ['out', 'built office.html (3 nodes, 2 edges, 288 KB, lint clean)'],
];

const TONE: Record<Line[0], string> = {
  cmd: 'text-[var(--code-command)]',
  err: 'text-[var(--code-error)]',
  warn: 'text-[var(--code-number)]',
  ok: 'text-[var(--code-string)]',
  dim: 'text-[var(--code-comment)]',
  out: 'text-[var(--code-fg)]',
};

const LOOP = [
  ['validate', 'Verifies schema keys, interface references, VLANs, and layout geometry. Exit code 0 means ready.'],
  ['snapshot', 'Renders a Retina PNG in headless Chromium so your coding agent checks the visual layout before you do.'],
  ['build', 'Compiles one self-contained offline HTML file, or a multi-page site for larger networks.'],
];

const FACTS = [
  {
    Icon: FileHtmlIcon,
    title: 'One HTML file',
    body: 'Styles, interactive runtime, hardware port views, and vendor icons are inlined. Commit it next to your YAML or attach it to a ticket.',
  },
  {
    Icon: WifiSlashIcon,
    title: 'Zero network requests',
    body: 'No external CDNs, no remote fonts, and no telemetry beacons. Opens identically inside an air-gapped lab or browser tab.',
  },
  {
    Icon: GitCommitIcon,
    title: 'Byte-identical builds',
    body: 'The same YAML produces the exact same bytes every run, and geometry overlap checks fail fast before broken diagrams ship.',
  },
] as const;

const FLAGS = [
  ['?chrome=minimal', 'hides the command bar, sidebar, and minimap'],
  ['&inspector=off', 'keeps the detail inspector closed on click'],
  ['&theme=dark', 'overrides the authored light or dark theme'],
  ['#d=core-sw-01', 'boots focused on a specific device or link'],
];

const IFRAME = `<iframe
  src="/demo/tiered.html#chrome=minimal"
  title="Enterprise campus network"
  style="width:100%; height:560px; border:none;"
></iframe>`;

function Yaml({ source }: { source: string }) {
  return source.split('\n').map((line, i) => {
    if (line.trimStart().startsWith('#')) {
      return (
        <span key={i} className="block text-[var(--code-comment)]">
          {line}
        </span>
      );
    }
    const m = /^(\s*-?\s*)([\w-]+:)(.*)$/.exec(line);
    return (
      <span key={i} className="block">
        {m ? (
          <>
            {m[1]}
            <span className="text-[var(--code-command)]">{m[2]}</span>
            <span className="text-[var(--code-string)]">{m[3]}</span>
          </>
        ) : (
          <span className="text-[var(--code-comment)]">{line || ' '}</span>
        )}
      </span>
    );
  });
}

function FileBlock({
  title,
  children,
  className = '',
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <figure
      className={`min-w-0 overflow-hidden rounded-[var(--radius)] border border-[var(--ds-border)] bg-[var(--code-bg)] ${className}`}
    >
      <figcaption className="border-b border-[var(--ds-border)] px-4 py-2.5 font-mono text-xs text-[var(--ds-card-muted-fg)]">
        {title}
      </figcaption>
      <pre className="overflow-x-auto p-4 font-mono text-sm leading-[1.6] text-[var(--code-fg)]">
        <code>{children}</code>
      </pre>
    </figure>
  );
}

function HatchDivider() {
  return <div className="ds-hatch-band" aria-hidden="true" />;
}

function Section({
  id,
  title,
  lead,
  children,
}: {
  id: string;
  title: string;
  lead: string;
  children: ReactNode;
}) {
  return (
    <>
      <HatchDivider />
      <section aria-labelledby={id} className="px-4 py-12 sm:px-8 sm:py-16">
        <div>
          <h2
            id={id}
            className="max-w-[36ch] text-[length:var(--type-h2-size)] font-semibold leading-[1.15] tracking-[-0.01em] text-[var(--ds-fg)]"
          >
            {title}
          </h2>
          <p className="mt-2.5 max-w-[65ch] text-base leading-[1.6] text-[var(--ds-muted-fg)]">
            {lead}
          </p>
        </div>
        <div className="mt-8 sm:mt-10">{children}</div>
      </section>
    </>
  );
}

const LINK =
  'ds-focus rounded-[var(--radius-sm)] font-medium text-[var(--ds-primary)] underline decoration-1 underline-offset-[3px]';

export default function HomePage() {
  const examples = [
    demo('homelab', '10G Homelab', 'homelab.yaml'),
    demo('tiered', 'Enterprise backbone', 'tiered.yaml'),
    demo('trunks', 'VLAN trunks', 'trunk-vlans.yaml'),
    demo('hub', 'WAN hub', 'hub-spoke.yaml'),
  ];

  return (
    <HomeLayout {...baseOptions()} className="landing">
      <div className="mx-auto w-full max-w-[1240px] border-x border-[var(--ds-border)]">
        {/* Hero: one-line summary, clear actions, and ISO 128 compiler cutaway specimen */}
        <section className="grid items-center gap-10 px-4 pt-12 pb-16 sm:px-8 sm:pt-16 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1.1fr)] lg:pb-20">
          <div>
            <div className="mb-6 inline-flex items-center gap-2 rounded-[var(--radius)] border border-[var(--ds-border)] bg-[var(--ds-card)] px-3 py-1.5">
              <span className="size-1.5 rounded-full bg-[#4cbc64]" aria-hidden="true" />
              <span className="font-mono text-xs text-[var(--ds-card-muted-fg)]">
                marrow v2 · offline topology compiler + 38 shadcn/ui primitives
              </span>
            </div>

            <h1 className="text-[length:var(--type-hero-size)] font-light leading-[1.05] tracking-[-0.02em] text-[var(--ds-fg)]">
              Describe the network.
              <br />
              Compile the diagram.
            </h1>

            <p className="mt-6 max-w-[58ch] text-base sm:text-lg leading-[1.6] text-[var(--ds-muted-fg)]">
              Hand your coding agent Cisco configs, Proxmox notes, or topology YAML. Marrow
              validates every interface and VLAN, computes collision-free routing, and outputs one
              interactive HTML file that works offline with zero drag-and-drop.
            </p>

            <div className="mt-8">
              <SetupPrompt>
                <CopyCommand command="npm i -g marrow-cli" />
              </SetupPrompt>
            </div>

            <p className="mt-5 text-sm leading-[1.5] text-[var(--ds-muted-fg)]">
              Works with <span className="font-medium text-[var(--ds-fg)]">{AGENTS.join(', ')}</span>,
              or install skills directly via{' '}
              <code className="rounded-[var(--radius-sm)] border border-[var(--ds-border)] bg-[var(--code-bg)] px-1.5 py-0.5 font-mono text-xs text-[var(--code-fg)]">
                npx skills add raiz-toff/Marrow
              </code>
              .
            </p>
          </div>

          <figure className="m-0 overflow-hidden rounded-[var(--radius-lg)] border border-[var(--ds-border)] bg-[var(--ds-card)] p-3 sm:p-4">
            <CompilerCutawaySvg className="mx-auto block h-auto w-full" />
            <figcaption className="sr-only">
              ISO 128 schematic showing homelab.yaml compiling into an orthogonal two-zone topology across fw-01, core-sw-01, pve-01, nas-01, and ap-01.
            </figcaption>
          </figure>
        </section>

        <Section
          id="live"
          title="Compiled interactive specimen, not a static image."
          lead="Switch topologies, toggle minimal or full workbench chrome, and click any device or cable to inspect physical ports, VLANs, and YAML source."
        >
          <DemoExample examples={examples} modes />
        </Section>

        <Section
          id="declare"
          title="Declare roles and zones, never pixel coordinates."
          lead="Every device declares its tier and zone. Marrow computes vertical rank planes and orthogonal cable channels automatically from topology meaning."
        >
          <div className="grid gap-6 lg:grid-cols-2">
            <FileBlock title="fixtures/valid/small-office.yaml">
              <Yaml source={OFFICE_YAML} />
            </FileBlock>
            <figure className="m-0 flex flex-col justify-between rounded-[var(--radius-lg)] border border-[var(--ds-border)] bg-[var(--ds-card)] p-4 sm:p-5">
              <TierZoneElevationSvg className="block h-auto w-full" />
              <figcaption className="mt-3 border-t border-[var(--ds-border)] pt-3 text-xs leading-[1.45] text-[var(--ds-card-muted-fg)]">
                Four horizontal tier datum planes set vertical rank; dashed zone containers draw
                spatial boundaries with zero coordinates in YAML.
              </figcaption>
            </figure>
          </div>
        </Section>

        <Section
          id="hardware"
          title="38 precision SVG hardware and cabling components for React."
          lead="Document rack switches, keystone patch panels, terminated patch cords, and 802.1Q VLAN trunks directly in Next.js or MDX via our shadcn/ui registry."
        >
          <HardwareSpecimenShowcase />
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <CopyCommand command="npx shadcn@latest add https://marrowdiagram.vercel.app/r/switch-unit.json" />
            <div className="flex flex-wrap items-center gap-5 text-sm">
              <Link href="/docs/ui" className={LINK}>
                Browse all 38 UI components
              </Link>
              <Link href="/docs/showcase/community" className={LINK}>
                Explore Community Gallery
              </Link>
            </div>
          </div>
        </Section>

        <Section
          id="loop"
          title="Structured diagnostics built for autonomous repair."
          lead="Every error carries a stable code, line and column numbers, a fix hint, and did-you-mean suggestions so agents self-correct before you inspect."
        >
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
            <FileBlock title="terminal">
              {SESSION.map(([kind, text], i) => (
                <span key={i} className={`block ${TONE[kind]}`}>
                  {kind === 'cmd' && (
                    <span className="select-none text-[var(--code-comment)]">$ </span>
                  )}
                  {text || ' '}
                </span>
              ))}
            </FileBlock>
            <ol className="flex flex-col gap-6">
              {LOOP.map(([cmd, body], i) => (
                <li key={cmd} className="flex gap-4">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-[var(--radius-sm)] border border-[var(--ds-border)] bg-[var(--ds-card)] font-mono text-xs font-semibold tabular-nums text-[var(--ds-fg)]">
                    {i + 1}
                  </span>
                  <div>
                    <p className="font-mono text-sm font-semibold text-[var(--ds-fg)]">{cmd}</p>
                    <p className="mt-1 max-w-[65ch] text-sm leading-[1.5] text-[var(--ds-muted-fg)]">
                      {body}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </Section>

        <Section
          id="offline"
          title="One file. Works offline. Deterministic bytes."
          lead="A topology compiled today opens identically years from now because zero external assets or runtime services can disappear."
        >
          <ul className="grid gap-6 sm:grid-cols-3">
            {FACTS.map(({ Icon, title, body }) => (
              <li
                key={title}
                className="flex flex-col rounded-[var(--radius-lg)] border border-[var(--ds-border)] bg-[var(--ds-card)] p-5"
              >
                <Icon className="size-5 text-[var(--ds-fg)]" weight="regular" />
                <h3 className="mt-4 text-[length:var(--type-h3-size)] font-semibold leading-[1.2] tracking-[-0.01em] text-[var(--ds-fg)]">
                  {title}
                </h3>
                <p className="mt-2 max-w-[65ch] text-sm leading-[1.55] text-[var(--ds-muted-fg)]">
                  {body}
                </p>
              </li>
            ))}
          </ul>
        </Section>

        <Section
          id="embed"
          title="Embed in any docs site or NOC dashboard."
          lead="Drop the standalone HTML file into an iframe with URL chrome flags, or install MarrowEmbed from the shadcn registry for automatic theme sync."
        >
          <div className="grid gap-8 lg:grid-cols-2">
            <div className="min-w-0">
              <FileBlock title="index.html">
                <span className="text-[var(--code-command)]">{IFRAME}</span>
              </FileBlock>
              <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2.5 text-sm">
                {FLAGS.map(([flag, effect]) => (
                  <div key={flag} className="contents">
                    <dt className="font-mono text-xs sm:text-sm text-[var(--code-command)]">
                      {flag}
                    </dt>
                    <dd className="text-[var(--ds-muted-fg)]">{effect}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="min-w-0">
              <CopyCommand command="npx shadcn@latest add https://marrowdiagram.vercel.app/r/topology-canvas.json" />
              <p className="mt-6 max-w-[58ch] text-sm leading-[1.6] text-[var(--ds-muted-fg)]">
                Installs{' '}
                <code className="rounded-[var(--radius-sm)] border border-[var(--ds-border)] bg-[var(--code-bg)] px-1.5 py-0.5 font-mono text-xs text-[var(--code-fg)]">
                  &lt;MarrowEmbed /&gt;
                </code>
                , which syncs light and dark themes automatically and expands full screen. Read the{' '}
                <Link href="/docs/guides/embedding" className={LINK}>
                  embedding guide
                </Link>{' '}
                for every URL flag.
              </p>
            </div>
          </div>
        </Section>

        <HatchDivider />
        <section aria-labelledby="start" className="px-4 py-16 sm:px-8 sm:py-20">
          <h2
            id="start"
            className="max-w-[24ch] text-[length:var(--type-h1-size)] font-semibold leading-[1.1] tracking-[-0.01em] text-[var(--ds-fg)]"
          >
            Your next network diagram is one YAML file away.
          </h2>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <SetupPrompt id="closing">
              <Link
                href="/docs/getting-started/quickstart"
                className="ds-btn-outline ds-focus inline-flex h-11 w-full sm:w-auto items-center justify-center px-6"
              >
                Read the quickstart
              </Link>
              <Link
                href="/docs/ui"
                className="ds-btn-outline ds-focus inline-flex h-11 w-full sm:w-auto items-center justify-center px-6"
              >
                Explore 38 UI components
              </Link>
            </SetupPrompt>
          </div>
        </section>

        <footer className="flex flex-col gap-3 border-t border-[var(--ds-border)] px-4 py-8 text-sm text-[var(--ds-muted-fg)] sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(buildHomeJsonLd()) }}
          />
          <p>
            Marrow is an open-source project by{' '}
            <a
              href={AUTHOR_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-[var(--ds-border)] underline-offset-4 transition-colors hover:text-[var(--ds-fg)]"
            >
              Rajkumar Neupane
            </a>
            , released under the MIT license.
          </p>
          <div className="flex gap-6">
            <Link
              href="/docs/showcase/community"
              className="ds-focus inline-flex min-h-11 items-center rounded-[var(--radius-sm)] transition-colors duration-150 hover:text-[var(--ds-fg)]"
            >
              Community
            </Link>
            <a
              href={REPO}
              target="_blank"
              rel="noopener noreferrer"
              className="ds-focus inline-flex min-h-11 items-center rounded-[var(--radius-sm)] transition-colors duration-150 hover:text-[var(--ds-fg)]"
            >
              GitHub
            </a>
            <a
              href={`${REPO}/issues`}
              target="_blank"
              rel="noopener noreferrer"
              className="ds-focus inline-flex min-h-11 items-center rounded-[var(--radius-sm)] transition-colors duration-150 hover:text-[var(--ds-fg)]"
            >
              Report a bug
            </a>
          </div>
        </footer>
      </div>
    </HomeLayout>
  );
}
