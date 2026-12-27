# Marrow — Agent Operating Router

Marrow compiles declarative network topology YAML (`input/*.yaml`) into self-contained, interactive, offline HTML network diagrams.

## Product Scope & Philosophy (Hard Boundaries)
- **100% Automated Compiler (Zero Drag-and-Drop / Zero Manual Editor)**: Marrow is strictly an automated declarative topology-to-diagram compiler driven by YAML, CLI, and AI agents. Never build manual drag-and-drop node editors, manual cable-drawing UIs, or in-browser manual editing playgrounds.
- **Strictly a Pure Diagram Tool (No NSoT / IPAM Platform)**: Keep Marrow focused purely on network diagram compilation, visual semantics, and static/interactive diagram artifacts. NSoT/IPAM/SQLite inventory platform work lives in a separate repository.
- **Restrained Neutral-First Design & Progressive Disclosure ([`DESIGN.md`](DESIGN.md))**:
  - Canonical specification lives in [`DESIGN.md`](DESIGN.md) (derived from `raiz-toff/PersonalDesignSystem`) and is documented visually piece-by-piece under `docs/content/docs/ui/(foundation)/`. Read `DESIGN.md` before modifying `@marrow/visual`, `@marrow/site`, `@marrow/runtime` UI markup, `@marrow/ui`, or `docs/` styles.
  - **Shadcn-Adapted Curation & Documentation-First Workflow**:
    - Do not invent a custom design system from scratch — adapt `shadcn/ui` primitives and patterns and curate them to Marrow's taste (consult `.agents/skills/shadcn/SKILL.md` for all `shadcn` CLI & composition rules).
    - **Canonical Marrow `shadcn` Preset (`b4iTlAlqi` in `docs/components.json`)**:
      - `style`: `base-rhea` (`@base-ui/react` primitives)
      - `baseColor` / `theme`: `neutral` (`oklch(1 0 0)` light / `oklch(0.145 0 0)` dark)
      - `radius`: `small` (`0.45rem`)
      - `iconLibrary`: `phosphor` (`@phosphor-icons/react`)
      - `font`: `Inter` (`--font-sans`, `--font-heading: var(--font-sans)`) paired with `JetBrains Mono` (`--font-mono`, `tabular-nums` strictly for IPs, CIDRs, VLANs, speeds, ports, and CLI blocks)
      - `menuColor`: `default`, `menuAccent`: `subtle`
      - Keep the base theme strictly to standard `shadcn/ui` CSS variables (do not invent `--marrow-*` status variables in the global theme — component-specific status/cable semantics belong inside the components themselves).
    - **Upstream Reference vs. Marrow Registry Boundary**: When pulling any component from `shadcn/ui` or another React registry/author — even when styled with Marrow's `b4iTlAlqi` theme — **never** list it under **UI → Components** (`docs/content/docs/ui/(components)/` or `scripts/build-registry.mjs`). Simply applying Marrow's theme does not make an upstream primitive a Marrow component; reference upstream components directly from their source, and reserve **UI → Components** strictly for components whose structure, behaviour, and domain logic are built or reworked specifically for Marrow.
    - **Step-by-Step Pacing (Do Not Overwork Ahead)**: Establish the **UI → Foundation** design system first before reworking components. Work strictly one piece at a time as directed by the user — never preemptively rewrite or bulk-edit components ahead of the current step.
    - **UI Docs Minimalism (Show, Don't Lecture)**: Keep all `/docs/ui/**` pages ultra-clean like `ui.shadcn.com` — 1-line summary, live interactive preview, copy-paste install/config snippet, and compact reference table. Cut philosophy paragraphs, "why it matters" essays, and wordy explanations.
  - Neutral zinc/stone surfaces (`#09090b` / `#18181b` / `#27272a` dark, `#f8f8f6` / `#efefec` / `#e2e2de` light) — never blue-grey or navy backgrounds behind text, never neon glows or `drop-shadow`, never skeuomorphic inner boxes, and colour only as a small pre-attentive signal (`6–8px` dot or `1.5px` stroke).
  - Spacious Shell architecture: `--bg-raise` outer gutter, borderless `264px` sidebar, `20px`-radius inset `.m-main-column` surface, clean hairline right inspector & About modal, and curated mobile bottom-bar/sheet chrome.
  - Enforce a 3-data-point scan limit on canvas nodes, sidebar rows, and `@marrow/ui` React components: keep diagram nodes at `icon + 1-line name` (deferring specs, guests, and tables to the slide-over inspector), strip `"Key:"` label spam and uppercase micro-headers, use `12px` minimum font size (`Figtree` + tabular `JetBrains Mono`), concentric radii (`8px`, `12px`, `20px`, `9999px`), and proximity whitespace instead of `1px` boxes around sub-sections.

## Operating Modes (Select Exactly One per Task)

| Mode | Trigger | Context to Load | Invariant / Boundary |
| :--- | :--- | :--- | :--- |
| **Mode 1: Network Diagrams** | Creating, importing, or editing network topologies | Load `.agents/skills/marrow-topology/SKILL.md` | Author in `input/`. Run `validate` & `snapshot`. **Do NOT read `packages/` source code.** |
| **Mode 2: Compiler Coding** | Modifying Marrow's TypeScript compiler or packages | Read `DESIGN.md`, `docs/content/docs/(marrow)/contributing/packages.mdx` & `architecture.mdx` | Modify `packages/`. Run `npm test` & `compile`. **Do NOT load `marrow-topology`.** |
| **Mode 3: Writing Docs / ADRs** | Writing technical docs, ADRs, or runbooks | Load `.agents/skills/technical-documentation/SKILL.md` | Follow Diátaxis framework standards. Use Nygard format for ADRs. |

## Quick Command Reference
Run from repository root. Flags require `--` separator (e.g., `npm run validate -- input/net.yaml --json`).

```bash
npm run validate <file> [--json]       # Schema, reference & geometry-lint verification (exit code 0 required)
npm run build <file> [--single] [-o X] # Compile standalone HTML or multi-page site
npm run dev                            # Live hot-reloading preview server (127.0.0.1:5200)
npm run snapshot <file> [-o X.png]     # Headless visual verification (Playwright Chromium)
npm run icons search <query...> [--json] # Search verified icon catalog (batch multi-query supported)
npm test                               # Run full test suite (Vitest)
npm run compile                        # Rebuild TypeScript packages and runtime bundle
```

## Skills & Updates: Verification, Authorization & Self-Healing

1. **Check for Updates**: When running, check skills and dependencies (`npx skills check`, toolchain checks).
2. **Safe vs. Impacting Updates**:
   - **Safe Updates**: Apply non-breaking patches cleanly without altering custom configuration or unrelated code.
   - **Impacting / Breaking Updates**: If an update changes schemas, alters existing diagram syntax, or affects compiler outputs, **stop and notify the user**. Detail what will be affected and obtain explicit user authorization before updating.
3. **Autonomous Self-Healing**:
   - When updates introduce minor issues (deprecated keys, renamed attributes, minor layout warnings, missing icons), the agent must **self-heal on its own**:
     - Run `npm run validate <file> --json` or `npm test` to capture exact diagnostics.
     - Automatically remediate syntax changes, update renamed keys, and recompile packages.
     - Confirm the fix with 0 errors before reporting back.
   - Escalate to the user only if the issue requires architectural design decisions or risks data loss.

## Non-Negotiable Invariants
1. **Validate Before Ready**: Zero errors on `validate` before claiming a diagram task is done.
2. **Never Guess Icons**: Query `npm run icons search <keyword>` to find valid icon IDs.
3. **Declare Meaning**: Topology structure (`tier`, `zone`, `ha_pair_with`) must be explicitly declared; layout is computed, never guessed from names.
4. **Authorize Impacting Updates**: Never silently apply breaking updates that affect topology schemas or user files without user authorization.
5. **Autonomous Self-Healing**: Automatically heal minor update regressions through the diagnostic/validation loop.
6. **Never Hand-Edit Generated Code**: Do not touch `output/`, `dist/`, or `icon-packs/**/svg/`.
7. **No Unauthorized Commits**: Never run git commit or push without explicit user request.

