/**
 * Pure geometry, hit-testing, and ordering for dragging word-bank tiles.
 *
 * Works uniformly across LTR, RTL, vertical-rl, and vertical-lr layouts by projecting
 * physical viewport coordinates onto logical (inline, block) coordinates.
 */
import type { Direction } from "@nabu/i18n";
import type { WritingMode } from "./shared.ts";

/** Minimum pointer travel before a press becomes a drag rather than a click/tap. */
export const DRAG_THRESHOLD_PX = 6;

/**
 * How long a finger rests on a tile before it can drag it (touch only). Until then a tile leaves the
 * page's own gestures alone: a swipe that starts on a tile scrolls the page, as on any button.
 */
export const HOLD_MS = 250;

/** What a press that has not yet become a drag does next: keep waiting, start dragging, or let go. */
export type PressStep = "wait" | "drag" | "abandon";

/**
 * The next step of a press. A mouse or pen drags once it travels the threshold. A finger drags only
 * after resting `HOLD_MS` (`held`); travelling the threshold before that is a swipe, left to the page.
 */
export const pressStep = (pointerType: string, held: boolean, distance: number): PressStep => {
  if (pointerType !== "touch") return distance >= DRAG_THRESHOLD_PX ? "drag" : "wait";
  if (held) return "drag";
  return distance >= DRAG_THRESHOLD_PX ? "abandon" : "wait";
};

/** Forgiving hit padding (CSS px) around the answer row on its non-bank sides. */
const ANSWER_PAD_PX = 24;

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface Rect {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

export interface LogicalPoint {
  readonly inline: number;
  readonly block: number;
}

export interface LogicalRect {
  readonly inlineStart: number;
  readonly inlineEnd: number;
  readonly inlineMid: number;
  readonly blockStart: number;
  readonly blockEnd: number;
  readonly blockMid: number;
}

export type DragSource = "bank" | "placed";
export type DropZone = "answer" | "bank" | "cancel";

/** Projects a viewport point onto the writing mode's logical (inline, block) axes. */
export const logicalPoint = (p: Point, dir: Direction, mode: WritingMode): LogicalPoint => {
  if (mode === "horizontal-tb") {
    return {
      inline: dir === "rtl" ? -p.x : p.x,
      block: p.y,
    };
  }
  return {
    inline: dir === "rtl" ? -p.y : p.y,
    block: mode === "vertical-rl" ? -p.x : p.x,
  };
};

/** Projects a viewport rectangle onto the writing mode's logical (inline, block) axes. */
export const logicalRect = (r: Rect, dir: Direction, mode: WritingMode): LogicalRect => {
  const a = logicalPoint({ x: r.left, y: r.top }, dir, mode);
  const b = logicalPoint({ x: r.right, y: r.bottom }, dir, mode);
  const inlineStart = Math.min(a.inline, b.inline);
  const inlineEnd = Math.max(a.inline, b.inline);
  const blockStart = Math.min(a.block, b.block);
  const blockEnd = Math.max(a.block, b.block);
  return {
    inlineStart,
    inlineEnd,
    inlineMid: (inlineStart + inlineEnd) / 2,
    blockStart,
    blockEnd,
    blockMid: (blockStart + blockEnd) / 2,
  };
};

const clamp = (n: number, min: number, max: number): number => Math.max(min, Math.min(max, n));

/** Moves the tile at `from` to `to` within `order`. Returns `order` unchanged on no-op. */
export const moveTile = (order: readonly number[], from: number, to: number): readonly number[] => {
  if (from < 0 || from >= order.length) return order;
  const dest = clamp(to, 0, order.length - 1);
  if (dest === from) return order;
  const tile = order[from];
  if (tile === undefined) return order;
  const next = order.filter((_, i) => i !== from);
  next.splice(dest, 0, tile);
  return next;
};

/** Inserts `tile` at `at` (moving it if already placed, so duplicates never occur). */
export const insertTile = (order: readonly number[], tile: number, at: number): readonly number[] => {
  const without = order.filter((t) => t !== tile);
  const dest = clamp(at, 0, without.length);
  const next = [...without];
  next.splice(dest, 0, tile);
  if (next.length === order.length && next.every((v, i) => v === order[i])) return order;
  return next;
};

/** Removes `tile` from `order`. Returns `order` unchanged if not present. */
export const removeTile = (order: readonly number[], tile: number): readonly number[] => {
  if (!order.includes(tile)) return order;
  return order.filter((t) => t !== tile);
};

/**
 * The answer-row order to preview (and commit on drop) while dragging `tile`.
 * `targetIndex === null` omits `tile` (bank tile outside answer row, or placed tile over bank).
 */
export const previewOrderOf = (
  order: readonly number[],
  tile: number,
  targetIndex: number | null,
): readonly number[] => (targetIndex === null ? removeTile(order, tile) : insertTile(order, tile, targetIndex));

interface Line {
  readonly start: number;
  end: number;
  blockStart: number;
  blockEnd: number;
}

const intervalDistance = (value: number, start: number, end: number): number =>
  value < start ? start - value : value > end ? value - end : 0;

/**
 * Computes the insertion index (within the non-dragged tiles, `0..nonDragged.length`)
 * for a pointer at `point` given the rendered rectangles of all tiles currently shown in
 * the answer row (including any live placeholder at `placeholderIndex`).
 *
 * Grouping into visual flex lines first ensures wrapped rows/columns hit-test accurately,
 * and mapping `placeholderIndex` and `placeholderIndex + 1` back to `placeholderIndex`
 * prevents oscillation when tiles differ in size or trigger line wraps.
 */
export const insertionIndex = (
  rects: readonly Rect[],
  point: Point,
  dir: Direction,
  mode: WritingMode,
  placeholderIndex?: number,
): number => {
  if (rects.length === 0) return 0;
  const p = logicalPoint(point, dir, mode);
  const items = rects.map((r) => logicalRect(r, dir, mode));

  const lines: Line[] = [];
  for (let i = 0; i < items.length; i++) {
    const cur = items[i] as LogicalRect;
    const last = lines.at(-1);
    const prev = i > 0 ? items[i - 1] : undefined;
    if (last === undefined || prev === undefined || cur.inlineStart < prev.inlineStart - 1 || cur.blockStart >= last.blockEnd - 1) {
      lines.push({ start: i, end: i, blockStart: cur.blockStart, blockEnd: cur.blockEnd });
    } else {
      last.end = i;
      last.blockStart = Math.min(last.blockStart, cur.blockStart);
      last.blockEnd = Math.max(last.blockEnd, cur.blockEnd);
    }
  }

  let bestLine = lines[0] as Line;
  let bestDist = intervalDistance(p.block, bestLine.blockStart, bestLine.blockEnd);
  let bestMidDist = Math.abs(p.block - (bestLine.blockStart + bestLine.blockEnd) / 2);
  for (let i = 1; i < lines.length; i++) {
    const line = lines[i] as Line;
    const dist = intervalDistance(p.block, line.blockStart, line.blockEnd);
    const midDist = Math.abs(p.block - (line.blockStart + line.blockEnd) / 2);
    if (dist < bestDist || (dist === bestDist && midDist < bestMidDist)) {
      bestLine = line;
      bestDist = dist;
      bestMidDist = midDist;
    }
  }

  let raw = bestLine.end + 1;
  for (let i = bestLine.start; i <= bestLine.end; i++) {
    if (p.inline < (items[i] as LogicalRect).inlineMid) {
      raw = i;
      break;
    }
  }

  if (placeholderIndex === undefined || placeholderIndex < 0) return raw;
  if (raw === placeholderIndex || raw === placeholderIndex + 1) return placeholderIndex;
  return raw < placeholderIndex ? raw : raw - 1;
};

/** Classifies where releasing a dragged tile at `point` should land. */
export const dropZone = (
  point: Point,
  answerRect: Rect,
  bankRect: Rect,
  source: DragSource,
  dir: Direction,
  mode: WritingMode,
): DropZone => {
  const p = logicalPoint(point, dir, mode);
  const answer = logicalRect(answerRect, dir, mode);
  const bank = logicalRect(bankRect, dir, mode);
  if (source === "placed") {
    return p.block >= bank.blockStart ? "bank" : "answer";
  }
  const split = (answer.blockEnd + bank.blockStart) / 2;
  const inAnswer =
    p.block <= split &&
    p.block >= answer.blockStart - ANSWER_PAD_PX &&
    p.inline >= answer.inlineStart - ANSWER_PAD_PX &&
    p.inline <= answer.inlineEnd + ANSWER_PAD_PX;
  return inAnswer ? "answer" : "cancel";
};

/**
 * Direction step (-1 earlier, +1 later, 0 none) for Shift+Arrow keyboard reordering
 * of a focused placed tile, following the answer row's inline reading direction.
 */
export const reorderStep = (key: string, dir: Direction, mode: WritingMode): -1 | 1 | 0 => {
  if (mode === "horizontal-tb") {
    if (key === "ArrowLeft") return dir === "rtl" ? 1 : -1;
    if (key === "ArrowRight") return dir === "rtl" ? -1 : 1;
    return 0;
  }
  if (key === "ArrowUp") return dir === "rtl" ? 1 : -1;
  if (key === "ArrowDown") return dir === "rtl" ? -1 : 1;
  return 0;
};
