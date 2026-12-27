import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { HomeLayout } from 'fumadocs-ui/layouts/home';
import { baseOptions } from '@/lib/layout.shared';
import { DemoExample, type Example } from '@/components/live-diagram';
import { CopyCommand, SetupPrompt } from '@/components/agent-setup-card';
import { PixelArt } from '@/components/pixel-art';
import { HeroScene, OfficeScene } from '@/components/pixel-scenes';
import * as S from '@/components/pixel-sprites';

const REPO = 'https://github.com/raiz-toff/Marrow';
const AGENTS = ['Claude Code', 'Cursor', 'Cline', 'Windsurf', 'Antigravity'];

const demo = (id: string, label: string, file: string): Example => ({
  id,
  label,
  file,
  yaml: readFileSync(join(process.cwd(), 'demos', file), 'utf8'),
});

// An excerpt of fixtures/valid/small-office.yaml, verbatim.
const OFFICE_YAML = `zones:
  - id: edge
    name: Internet Edge
  - id: office
    name: Office LAN

devices:
  - id: edge-rt-01
    name: Edge Route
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
  # … seven more devices, then the links`;

// A real run, abridged: two mistakes, the fix, then the rest of the loop.
type Line = [kind: 'cmd' | 'err' | 'warn' | 'ok' | 'dim' | 'out', text: string];
const SESSION: Line[] = [
  ['cmd', 'npm run validate -- input/office.yaml'],
  ['err', '✖ MRW-E010 devices[1].icon:8:50  Unknown icon "affinity/tile/firewal" for device "fw-01"'],
  ['dim', '    did you mean: affinity/tile/firewall, affinity/tile/firewall3, affinity/tile/camera'],
  ['dim', '    hint: browse the catalog with `marrow icons search <keyword>`'],
  ['err', '✖ MRW-E009 links[1].to:12:31  Link references unknown device "core-sw-02"'],
  ['dim', '    did you mean: core-sw-01'],
  ['warn', '▲ MRW-W103 devices[2]:9:5  Device "core-sw-01" has no links'],
  ['err', '✖ 2 errors, 1 warning — input/office.yaml'],
  ['dim', '# the agent fixes the icon id and the device reference'],
  ['cmd', 'npm run validate -- input/office.yaml'],
  ['ok', '✔ 0 errors, 0 warnings — input/office.yaml'],
  ['cmd', 'npm run snapshot -- input/office.yaml -o office.png'],
  ['out', 'snapshot office.png — 3 nodes, 2 edges'],
  ['cmd', 'npm run build -- input/office.yaml --single -o office.html'],
  ['out', 'built office.html — 3 nodes, 2 edges, 288 KB, lint clean'],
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
  ['validate', 'Checks the schema, every reference and the geometry of the computed layout. Exit code 0 means ready.'],
  ['snapshot', 'Renders a PNG in headless Chromium, so the agent looks at the picture before you do.'],
  ['build', 'Compiles one self-contained HTML file, or a multi-page site when the network is large.'],
];

const FACTS: [S.Sprite, string, string][] = [
  [S.FILE, 'One HTML file', 'Styles, the runtime and the icons a diagram uses are inlined. Commit it next to the YAML or attach it to a change.'],
  [S.LAPTOP, 'No network requests', 'No CDN, no web fonts, no telemetry. It opens on an air-gapped network exactly as it does on your laptop.'],
  [S.TWINS, 'Byte-identical builds', 'The same YAML produces the same bytes, and a geometry defect fails the build instead of shipping.'],
];

const FLAGS = [
  ['?chrome=minimal', 'hides the command bar, sidebar and minimap'],
  ['&inspector=off', 'keeps the inspector closed on click'],
  ['&theme=dark', 'overrides the authored theme'],
  ['#d=core-sw-01', 'opens with that device selected'],
];

const IFRAME = `<iframe
  src="/diagrams/branch.html?chrome=minimal"
  title="Branch office network"
  style="width:100%; height:600px; border:none;"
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

function FileBlock({ title, children, className = '' }: { title: string; children: ReactNode; className?: string }) {
  return (
    <figure className={`min-w-0 overflow-hidden rounded-[var(--radius)] border border-[var(--ds-border)] bg-[var(--code-bg)] ${className}`}>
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
  sprite,
  title,
  lead,
  children,
}: {
  id: string;
  sprite?: S.Sprite;
  title: string;
  lead: string;
  children: ReactNode;
}) {
  return (
    <>
      <HatchDivider />
      <section aria-labelledby={id} className="px-4 py-12 sm:px-8 sm:py-16">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-6">
          {sprite && <PixelArt sprite={sprite} scale={3} className="mt-0.5 shrink-0 text-[var(--ds-fg)]" />}
          <div>
            <h2
              id={id}
              className="max-w-[34ch] text-[length:var(--type-h2-size)] font-semibold leading-[1.15] tracking-[-0.01em] text-[var(--ds-fg)]"
            >
              {title}
            </h2>
            <p className="mt-2.5 max-w-[65ch] text-base leading-[1.6] text-[var(--ds-muted-fg)]">
              {lead}
            </p>
          </div>
        </div>
        <div className="mt-8 sm:mt-12">{children}</div>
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
        {/* Hero: one Figtree 300 hero per page, paired with the animated pixel HeroScene */}
        <section className="grid items-center gap-12 px-4 pt-12 pb-16 sm:px-8 sm:pt-16 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:pb-20">
          <div>
            <div className="mb-6 inline-flex items-center gap-2.5 rounded-[var(--radius-full)] bg-[var(--ds-card)] px-3.5 py-1.5 shadow-[inset_0_0_0_1px_var(--ds-border)]">
              <span className="size-2 rounded-full bg-[var(--ds-accent)]" aria-hidden="true" />
              <PixelArt sprite={S.FIBRE} scale={2} />
              <span className="text-xs font-medium text-[var(--ds-card-muted-fg)]">
                The network, down to the core
              </span>
            </div>

            <h1 className="text-[length:var(--type-hero-size)] font-light leading-[1.05] tracking-[-0.02em] text-[var(--ds-fg)]">
              Describe the network.
              <br />
              Get the diagram.
            </h1>

            <p className="mt-6 max-w-[58ch] text-base sm:text-lg leading-[1.6] text-[var(--ds-muted-fg)]">
              Marrow is an agentic diagram tool. Tell your coding agent what the network is; it
              writes the topology as YAML, checks it, looks at the result and builds an interactive
              diagram in one HTML file that works offline. There is no canvas to draw on.
            </p>

            <div className="mt-8">
              <SetupPrompt>
                <CopyCommand command="npm run build -- input/net.yaml" />
              </SetupPrompt>
            </div>

            <p className="mt-6 text-sm leading-[1.5] text-[var(--ds-muted-fg)]">
              Works with <span className="font-medium text-[var(--ds-fg)]">{AGENTS.join(', ')}</span> and any agent that runs commands.
            </p>
          </div>

          <div className="rounded-[var(--radius-lg)] border border-[var(--ds-border)] bg-[var(--ds-card)] p-4 sm:p-6">
            <HeroScene className="mx-auto w-full max-w-[640px] text-[var(--ds-fg)]" />
          </div>
        </section>

        <Section
          id="live"
          sprite={S.WINDOW}
          title="This is a compiled diagram, not a screenshot."
          lead="Pick a topology, then click a device or a cable to inspect it. Show the YAML it was built from."
        >
          <DemoExample examples={examples} />
        </Section>

        <Section
          id="declare"
          sprite={S.ROUTER}
          title="Say what the network is, not where things go."
          lead="Each device declares its tier and its zone. Marrow computes one layout from that, so a change to the network is a change in one place."
        >
          <div className="grid gap-6 lg:grid-cols-2">
            <FileBlock title="fixtures/valid/small-office.yaml">
              <Yaml source={OFFICE_YAML} />
            </FileBlock>
            <figure className="flex flex-col justify-between rounded-[var(--radius)] border border-[var(--ds-border)] bg-[var(--ds-card)] p-6">
              <OfficeScene className="w-full text-[var(--ds-fg)]" />
              <figcaption className="mt-4 text-xs leading-[1.4] text-[var(--ds-card-muted-fg)]">
                All ten devices: tiers set the rank, top to bottom; zones draw the boundary. No
                coordinates anywhere in the file.
              </figcaption>
            </figure>
          </div>
        </Section>

        <Section
          id="loop"
          sprite={S.AGENT}
          title="Your agent runs the loop."
          lead="Every diagnostic carries a stable code, the line and column, a fix hint and did-you-mean suggestions, so the agent corrects itself before you look."
        >
          <div className="grid gap-8 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
            <FileBlock title="terminal">
              {SESSION.map(([kind, text], i) => (
                <span key={i} className={`block ${TONE[kind]}`}>
                  {kind === 'cmd' && <span className="select-none text-[var(--code-comment)]">$ </span>}
                  {text || ' '}
                </span>
              ))}
            </FileBlock>
            <ol className="flex flex-col gap-6">
              {LOOP.map(([cmd, body], i) => (
                <li key={cmd} className="flex gap-4">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-[var(--radius-full)] bg-[var(--ds-card)] text-xs font-semibold text-[var(--ds-fg)] tabular-nums shadow-[inset_0_0_0_1px_var(--ds-border)]">
                    {i + 1}
                  </span>
                  <div>
                    <p className="font-mono text-sm font-semibold text-[var(--ds-fg)]">{cmd}</p>
                    <p className="mt-1 max-w-[65ch] text-sm leading-[1.5] text-[var(--ds-muted-fg)]">{body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </Section>

        <Section
          id="offline"
          title="One file. Works offline. Same bytes every time."
          lead="A diagram built today opens the same way in five years, because nothing it depends on can go away."
        >
          <ul className="grid gap-8 sm:grid-cols-3">
            {FACTS.map(([sprite, title, body]) => (
              <li key={title} className="flex flex-col">
                <PixelArt sprite={sprite} scale={3} className="text-[var(--ds-fg)]" />
                <h3 className="mt-5 text-[length:var(--type-h3-size)] font-semibold leading-[1.2] tracking-[-0.01em] text-[var(--ds-fg)]">
                  {title}
                </h3>
                <p className="mt-2 max-w-[65ch] text-sm leading-[1.5] text-[var(--ds-muted-fg)]">{body}</p>
              </li>
            ))}
          </ul>
        </Section>

        <Section
          id="embed"
          sprite={S.CLOUD}
          title="Embed it anywhere."
          lead="Put the HTML file in an iframe and set its chrome from the URL, or install the React component from the shadcn registry."
        >
          <div className="grid gap-8 lg:grid-cols-2">
            <div className="min-w-0">
              <FileBlock title="index.html">
                <span className="text-[var(--code-command)]">{IFRAME}</span>
              </FileBlock>
              <dl className="mt-6 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2.5 text-sm">
                {FLAGS.map(([flag, effect]) => (
                  <div key={flag} className="contents">
                    <dt className="font-mono text-xs sm:text-sm text-[var(--code-command)]">{flag}</dt>
                    <dd className="text-[var(--ds-muted-fg)]">{effect}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="min-w-0">
              <CopyCommand command="npx shadcn@latest add https://marrowdiagram.vercel.app/r/topology-canvas.json" />
              <p className="mt-6 max-w-[58ch] text-sm leading-[1.6] text-[var(--ds-muted-fg)]">
                Adds <code className="rounded-[var(--radius-sm)] bg-[var(--code-bg)] px-1.5 py-0.5 font-mono text-xs text-[var(--code-fg)]">&lt;MarrowEmbed /&gt;</code>, which follows you
                site&apos;s light or dark theme and opens the diagram full screen. See{' '}
                <Link href="/docs/guides/embedding" className={LINK}>
                  embedding
                </Link>{' '}
                for every flag.
              </p>
            </div>
          </div>
        </Section>

        <HatchDivider />
        <section aria-labelledby="start" className="px-4 py-16 sm:px-8 sm:py-24">
          <div className="flex items-end gap-3">
            <PixelArt sprite={S.AGENT} scale={4} className="text-[var(--ds-fg)]" />
            <PixelArt sprite={S.SPARKLE} scale={3} className="mb-16 text-[var(--ds-fg)]" />
          </div>
          <h2
            id="start"
            className="mt-6 max-w-[22ch] text-[length:var(--type-h1-size)] font-semibold leading-[1.1] tracking-[-0.01em] text-[var(--ds-fg)]"
          >
            Your next diagram is one prompt away.
          </h2>
          <div className="mt-6">
            <SetupPrompt id="closing">
              <Link
                href="/docs"
                className="ds-btn-outline ds-focus inline-flex h-11 w-full sm:w-auto items-center justify-center px-6"
              >
                Read the docs
              </Link>
            </SetupPrompt>
          </div>
        </section>

        <footer className="flex flex-col gap-3 border-t border-[var(--ds-border)] px-4 py-8 text-sm text-[var(--ds-muted-fg)] sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>Marrow is a hobby project by Rajkumar Neupane, released under the MIT license.</p>
          <div className="flex gap-6">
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
