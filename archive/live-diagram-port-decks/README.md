# Archived Experiment: Live Diagram Port Decks (`1de336d` Baseline)

Saved before reverting to clean `HEAD` (`1de336d`) so individual parts can be reused or adapted later.

## Contents

- `ports.ts` — Pure-SVG precision CAD port renderer (`rj45`, `sfp+`, `qsfp28`, `pon`, `console`, `usb-c`, `serial`, `power`, `wireless`, `virtual`), matte anodized SVG `<defs>` (`hardwareDefsSvg`), and deterministic device-port synthesis (`resolveDevicePorts`, `comparePortNames`, `inferPortMedia`) with zero React dependency (originally placed at `packages/visual/src/ports.ts`).
- `live-diagram-port-decks.patch` — Unified git diff against `1de336d` covering:
  - `packages/visual/src/index.ts` (exports from `ports.ts`)
  - `packages/render-svg/src/index.ts` (`hardwareDefsSvg('m-hw')` in `<defs>` + `.m-chip-bevel` line on stage nodes)
  - `packages/site/src/styles.ts` (anodized `.m-chip`, `.m-node-portbtn`, `.m-deck-card`, and Inspector `.m-insp-portcard` CSS)
  - `packages/runtime/src/client/main.ts` (`setupNodePortDecks` world-space SVG `<DeviceNode />` expansion on `.m-camera` + Inspector `Ports (N)` CAD strip + context menu & `E` shortcut)
  - `packages/runtime/test/boot.test.ts` (happy-dom boot assertions)

## Re-applying (if needed later)

```bash
cp archive/live-diagram-port-decks/ports.ts packages/visual/src/ports.ts
git apply archive/live-diagram-port-decks/live-diagram-port-decks.patch
npm run compile
```
