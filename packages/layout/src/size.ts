import { measureText, truncateToWidth } from '@marrow/metrics';
import type { Device } from '@marrow/model';
import type { LayoutMetrics } from './metrics.js';

/** Visual constants shared with the renderers. */
export const CHIP = 64;
/** MUST match the font-size renderers draw labels at (.m-label CSS + canvas
 *  engine) — the reservation is only honest if we measure what we draw. */
const LABEL_SIZE = 12;
const LABEL_GAP = 6;
const MAX_LABEL_W = 168;

const SUBTITLE_GAP = 3;
const TAG_FONT = 9.5;
const TAG_H = 15;
const TAG_PAD_X = 6;
const TAG_GAP = 4;
const TAG_ROW_GAP = 5;
const MAX_TAG_CHARS = 12;
const MAX_TAGS_ROW_W = 204;

export interface NodeSizing {
  /** Full node footprint (chip ∪ label ∪ subtitle ∪ tags), what layout must reserve. */
  w: number;
  h: number;
  labelText: string;
  labelW: number;
  labelH: number;
  chipSize: number;
  labelSize: number;
  labelGap: number;
  /** Untruncated name, present only when labelText lost characters. */
  labelFull?: string;
  subtitleText?: string;
  subtitleW?: number;
  subtitleH?: number;
  tags?: string[];
  tagsW?: number;
}

function clampTag(raw: string): string {
  const s = raw.replace(/\s+/g, ' ').trim();
  return s.length <= MAX_TAG_CHARS ? s : s.slice(0, MAX_TAG_CHARS - 1) + '…';
}

function fitTags(rawTags: readonly string[]): { tags: string[]; rowW: number } {
  const clean = rawTags.map(clampTag).filter(Boolean);
  if (clean.length === 0) return { tags: [], rowW: 0 };

  const pillW = (text: string): number => Math.ceil(measureText(text, TAG_FONT).w) + 2 * TAG_PAD_X;
  const rowWidth = (items: readonly string[]): number =>
    items.reduce((sum, t) => sum + pillW(t), 0) + Math.max(0, items.length - 1) * TAG_GAP;

  for (let count = Math.min(3, clean.length); count >= 1; count--) {
    const rest = clean.length - count;
    const candidate = rest > 0 ? [...clean.slice(0, count), `+${rest}`] : clean.slice(0, count);
    const w = rowWidth(candidate);
    if (w <= MAX_TAGS_ROW_W || count === 1) {
      return { tags: candidate, rowW: w };
    }
  }
  return { tags: [], rowW: 0 };
}

/**
 * Nodes are sized from their CONTENT — v1's hardcoded device_size constants
 * are exactly how labels ended up colliding.
 */
export function sizeNode(device: Device, metrics?: LayoutMetrics): NodeSizing {
  const chip = metrics?.chip ?? CHIP;
  const labelSize = metrics?.labelSize ?? LABEL_SIZE;
  const labelGap = metrics?.labelGap ?? LABEL_GAP;
  const maxLabelW = metrics?.maxLabelW ?? MAX_LABEL_W;

  // Collapse whitespace the way SVG rendering will (newlines/tabs in YAML
  // names would otherwise desync measurement from drawing); never let a
  // blank name produce an unlabeled node.
  const name = device.name.replace(/\s+/g, ' ').trim() || device.id;
  const labelText = truncateToWidth(name, labelSize, maxLabelW);
  const measured = measureText(labelText, labelSize);
  let w = Math.max(chip, Math.ceil(measured.w));
  let h = chip + labelGap + Math.ceil(measured.h);

  const sizing: NodeSizing = {
    w,
    h,
    labelText,
    labelW: Math.ceil(measured.w),
    labelH: Math.ceil(measured.h),
    chipSize: chip,
    labelSize,
    labelGap,
  };
  if (labelText !== name) sizing.labelFull = name;

  if (device.subtitle !== undefined) {
    const rawSub = device.subtitle.replace(/\s+/g, ' ').trim();
    if (rawSub !== '') {
      const subSize = Math.max(9.5, Math.round((labelSize - 1.5) * 10) / 10);
      const maxSubW = Math.round(maxLabelW * 1.08);
      const subText = truncateToWidth(rawSub, subSize, maxSubW);
      const subMeasured = measureText(subText, subSize);
      const subW = Math.ceil(subMeasured.w);
      const subH = Math.ceil(subMeasured.h);
      sizing.subtitleText = subText;
      sizing.subtitleW = subW;
      sizing.subtitleH = subH;
      w = Math.max(w, subW);
      h += SUBTITLE_GAP + subH;
    }
  }

  if (device.tags !== undefined && device.tags.length > 0) {
    const fitted = fitTags(device.tags);
    if (fitted.tags.length > 0) {
      sizing.tags = fitted.tags;
      sizing.tagsW = fitted.rowW;
      w = Math.max(w, fitted.rowW);
      h += TAG_ROW_GAP + TAG_H;
    }
  }

  sizing.w = w;
  sizing.h = h;
  return sizing;
}
