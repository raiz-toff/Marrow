/**
 * Link semantics → symbol (ADR-0009). Pattern comes from the mode; the chip
 * carries the exact detail (VLANs / encap / protocol / lag / PoE / Wi-Fi). A
 * `lag` id always takes the chip — it's the aggregation identity — while the
 * mode still drives the pattern (so a LAG'd trunk reads as a double rail).
 */
import { cssSafe } from './escape.js';
import {
  effectiveMode,
  kindSpec,
  modeSpec,
  normalizeStatus,
  poeLabel,
  type LinkFields,
  type LinkGlyph,
  type LinkPattern,
} from './spec.js';

export interface LinkPresentation {
  /** Effective mode after deriving from attributes (encap ⇒ tunnel). */
  mode?: string;
  pattern: LinkPattern;
  /** Midpoint chip text, or undefined. */
  chip?: string;
  glyph?: LinkGlyph;
}

export function linkPresentation(l: LinkFields): LinkPresentation {
  const mode = effectiveMode(l);
  const spec = modeSpec(mode);
  const kSpec = kindSpec(l.kind);
  const out: LinkPresentation = { pattern: spec?.pattern ?? 'solid' };
  if (mode !== undefined) out.mode = mode;

  let chip: readonly [string, LinkGlyph] | undefined =
    l.lag !== undefined ? [l.lag.toUpperCase(), 'bundle'] : (spec?.chip(l) ?? kSpec?.chip?.(l));

  if (l.poe !== undefined && l.lag === undefined) {
    const pText = poeLabel(l.poe);
    chip = chip !== undefined ? [`${chip[0]} · ${pText}`, 'bolt'] : [pText, 'bolt'];
  }

  if (chip !== undefined) {
    out.chip = chip[0];
    out.glyph = chip[1];
  }
  return out;
}

/** One-line human summary of a link's logical semantics for the inspector. */
export function linkSemanticsWords(l: LinkFields & { nativeVlan?: number }): string[] {
  const words = [...(modeSpec(effectiveMode(l))?.words(l) ?? [])];
  const kWords = kindSpec(l.kind)?.words(l) ?? [];
  for (const w of kWords) if (!words.includes(w)) words.push(w);
  if (l.poe !== undefined) words.push(poeLabel(l.poe));
  if (l.lag !== undefined) words.push(l.lacp !== undefined ? `${l.lag} · LACP ${l.lacp}` : l.lag);
  return words;
}

/** The class list both tiers key paint off: `m-edge m-status-… m-speed-… m-kind-… m-mode-… m-flow`. */
export function edgeClasses(l: {
  status: string;
  speed?: string;
  kind?: string;
  mode?: string;
  encap?: string;
  animated?: boolean;
}): string {
  const mode = effectiveMode(l);
  const kSpec = kindSpec(l.kind);
  return (
    `m-edge m-status-${normalizeStatus(l.status)}` +
    (l.speed ? ` m-speed-${cssSafe(l.speed)}` : '') +
    (kSpec ? ` m-kind-${cssSafe(kSpec.id)}` : '') +
    (mode ? ` m-mode-${cssSafe(mode)}` : '') +
    (l.animated ? ' m-flow' : '')
  );
}
