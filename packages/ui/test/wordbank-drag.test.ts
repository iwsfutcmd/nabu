/**
 * Unit tests for word-bank drag geometry, hit-testing, ordering, and keyboard reordering
 * across LTR, RTL, vertical-rl, and vertical-lr layouts.
 */
import { describe, expect, it } from "vitest";
import {
  DRAG_THRESHOLD_PX,
  dropZone,
  insertionIndex,
  insertTile,
  logicalRect,
  moveTile,
  pressStep,
  previewOrderOf,
  removeTile,
  reorderStep,
  type Rect,
} from "../src/player/wordbank-drag.ts";

const rect = (left: number, top: number, width: number, height: number): Rect => ({
  left,
  top,
  right: left + width,
  bottom: top + height,
});

describe("tile order updates", () => {
  it("moves a placed tile forward and backward without mutating", () => {
    const order = [10, 20, 30, 40];
    expect(moveTile(order, 0, 2)).toEqual([20, 30, 10, 40]);
    expect(moveTile(order, 3, 1)).toEqual([10, 40, 20, 30]);
    expect(order).toEqual([10, 20, 30, 40]);
  });

  it("returns the same array reference on no-op or out-of-range moves", () => {
    const order = [1, 2, 3];
    expect(moveTile(order, 1, 1)).toBe(order);
    expect(moveTile(order, -1, 2)).toBe(order);
    expect(moveTile(order, 5, 0)).toBe(order);
    expect(moveTile(order, 0, -5)).toBe(order);
    expect(moveTile(order, 2, 99)).toBe(order);
  });

  it("inserts a new tile at start, middle, or end and avoids duplicates", () => {
    const order = [1, 2, 3];
    expect(insertTile(order, 4, 0)).toEqual([4, 1, 2, 3]);
    expect(insertTile(order, 4, 2)).toEqual([1, 2, 4, 3]);
    expect(insertTile(order, 4, 99)).toEqual([1, 2, 3, 4]);
    expect(insertTile(order, 1, 2)).toEqual([2, 3, 1]);
    expect(insertTile(order, 2, 1)).toBe(order);
  });

  it("removes a tile or returns the same reference if absent", () => {
    const order = [1, 2, 3];
    expect(removeTile(order, 2)).toEqual([1, 3]);
    expect(removeTile(order, 9)).toBe(order);
  });

  it("computes live preview orders for reordering, inserting, and returning to bank", () => {
    const order = [2, 5, 1];
    expect(previewOrderOf(order, 2, 2)).toEqual([5, 1, 2]);
    expect(previewOrderOf(order, 2, null)).toEqual([5, 1]);
    expect(previewOrderOf(order, 4, 1)).toEqual([2, 4, 5, 1]);
    expect(previewOrderOf(order, 4, null)).toBe(order);
  });
});

describe("logical projection", () => {
  it("orders inline coordinates in reading order for LTR, RTL, and vertical modes", () => {
    const rightTile = rect(200, 10, 80, 40);
    const leftTile = rect(100, 10, 80, 40);
    expect(logicalRect(leftTile, "ltr", "horizontal-tb").inlineStart).toBeLessThan(
      logicalRect(rightTile, "ltr", "horizontal-tb").inlineStart,
    );
    expect(logicalRect(rightTile, "rtl", "horizontal-tb").inlineStart).toBeLessThan(
      logicalRect(leftTile, "rtl", "horizontal-tb").inlineStart,
    );

    // vertical-rl: rightmost column is block-first; top tile is inline-first.
    const col0Top = rect(200, 10, 40, 60);
    const col0Bot = rect(200, 80, 40, 60);
    const col1Top = rect(150, 10, 40, 60);
    expect(logicalRect(col0Top, "ltr", "vertical-rl").inlineStart).toBeLessThan(
      logicalRect(col0Bot, "ltr", "vertical-rl").inlineStart,
    );
    expect(logicalRect(col0Top, "ltr", "vertical-rl").blockStart).toBeLessThan(
      logicalRect(col1Top, "ltr", "vertical-rl").blockStart,
    );
    // vertical-lr: leftmost column is block-first.
    expect(logicalRect(col1Top, "ltr", "vertical-lr").blockStart).toBeLessThan(
      logicalRect(col0Top, "ltr", "vertical-lr").blockStart,
    );
  });
});

describe("insertionIndex", () => {
  it("returns 0 for an empty answer row", () => {
    expect(insertionIndex([], { x: 50, y: 20 }, "ltr", "horizontal-tb")).toBe(0);
  });

  it("finds insertion points in a single LTR row", () => {
    // [0..80], [90..170], [180..260] — midpoints 40, 130, 220
    const rects = [rect(0, 10, 80, 40), rect(90, 10, 80, 40), rect(180, 10, 80, 40)];
    expect(insertionIndex(rects, { x: 10, y: 30 }, "ltr", "horizontal-tb")).toBe(0);
    expect(insertionIndex(rects, { x: 85, y: 30 }, "ltr", "horizontal-tb")).toBe(1);
    expect(insertionIndex(rects, { x: 175, y: 30 }, "ltr", "horizontal-tb")).toBe(2);
    expect(insertionIndex(rects, { x: 250, y: 30 }, "ltr", "horizontal-tb")).toBe(3);
  });

  it("finds insertion points in a single RTL row (right to left)", () => {
    // Tile 0 is rightmost [200..280] (mid 240), tile 1 [110..190] (mid 150), tile 2 [20..100] (mid 60)
    const rects = [rect(200, 10, 80, 40), rect(110, 10, 80, 40), rect(20, 10, 80, 40)];
    expect(insertionIndex(rects, { x: 270, y: 30 }, "rtl", "horizontal-tb")).toBe(0);
    expect(insertionIndex(rects, { x: 195, y: 30 }, "rtl", "horizontal-tb")).toBe(1);
    expect(insertionIndex(rects, { x: 105, y: 30 }, "rtl", "horizontal-tb")).toBe(2);
    expect(insertionIndex(rects, { x: 10, y: 30 }, "rtl", "horizontal-tb")).toBe(3);
  });

  it("handles wrapped multi-row LTR and RTL answer rows", () => {
    // Line 0: tile 0 [0..80], tile 1 [90..170]
    // Line 1: tile 2 [0..80], tile 3 [90..170]
    const ltr = [
      rect(0, 0, 80, 40),
      rect(90, 0, 80, 40),
      rect(0, 50, 80, 40),
      rect(90, 50, 80, 40),
    ];
    // Empty space at the end of line 0 -> after tile 1 (index 2)
    expect(insertionIndex(ltr, { x: 250, y: 20 }, "ltr", "horizontal-tb")).toBe(2);
    // Start of line 1 -> before tile 2 (index 2)
    expect(insertionIndex(ltr, { x: 10, y: 70 }, "ltr", "horizontal-tb")).toBe(2);
    // Between tile 2 and tile 3 -> index 3
    expect(insertionIndex(ltr, { x: 85, y: 70 }, "ltr", "horizontal-tb")).toBe(3);
    // Past end of line 1 -> index 4
    expect(insertionIndex(ltr, { x: 250, y: 70 }, "ltr", "horizontal-tb")).toBe(4);

    // RTL wrapped: line 0 right-to-left, line 1 right-to-left
    const rtl = [
      rect(200, 0, 80, 40),
      rect(110, 0, 80, 40),
      rect(200, 50, 80, 40),
      rect(110, 50, 80, 40),
    ];
    expect(insertionIndex(rtl, { x: 20, y: 20 }, "rtl", "horizontal-tb")).toBe(2);
    expect(insertionIndex(rtl, { x: 195, y: 70 }, "rtl", "horizontal-tb")).toBe(3);
    expect(insertionIndex(rtl, { x: 20, y: 70 }, "rtl", "horizontal-tb")).toBe(4);
  });

  it("handles multi-column vertical-rl and vertical-lr layouts", () => {
    // vertical-rl: column 0 at x=200..240 (tiles 0, 1), column 1 at x=150..190 (tiles 2, 3)
    const vrl = [
      rect(200, 0, 40, 60),
      rect(200, 70, 40, 60),
      rect(150, 0, 40, 60),
      rect(150, 70, 40, 60),
    ];
    expect(insertionIndex(vrl, { x: 220, y: 10 }, "ltr", "vertical-rl")).toBe(0);
    expect(insertionIndex(vrl, { x: 220, y: 65 }, "ltr", "vertical-rl")).toBe(1);
    expect(insertionIndex(vrl, { x: 220, y: 160 }, "ltr", "vertical-rl")).toBe(2);
    expect(insertionIndex(vrl, { x: 170, y: 65 }, "ltr", "vertical-rl")).toBe(3);
    expect(insertionIndex(vrl, { x: 170, y: 160 }, "ltr", "vertical-rl")).toBe(4);

    // vertical-lr: column 0 at x=10..50, column 1 at x=60..100
    const vlr = [
      rect(10, 0, 40, 60),
      rect(10, 70, 40, 60),
      rect(60, 0, 40, 60),
    ];
    expect(insertionIndex(vlr, { x: 30, y: 65 }, "ltr", "vertical-lr")).toBe(1);
    expect(insertionIndex(vlr, { x: 80, y: 10 }, "ltr", "vertical-lr")).toBe(2);
    expect(insertionIndex(vlr, { x: 80, y: 55 }, "ltr", "vertical-lr")).toBe(3);
  });

  it("stays stable around the live placeholder without oscillating", () => {
    // [A: 0..120], [PLACEHOLDER: 128..168], [B: 176..256]
    const rects = [rect(0, 0, 120, 40), rect(128, 0, 40, 40), rect(176, 0, 80, 40)];
    // Anywhere from A's midpoint (60) to B's midpoint (216) keeps placeholder at index 1.
    expect(insertionIndex(rects, { x: 70, y: 20 }, "ltr", "horizontal-tb", 1)).toBe(1);
    expect(insertionIndex(rects, { x: 148, y: 20 }, "ltr", "horizontal-tb", 1)).toBe(1);
    expect(insertionIndex(rects, { x: 200, y: 20 }, "ltr", "horizontal-tb", 1)).toBe(1);
    // Crossing A's midpoint moves to 0; crossing B's midpoint moves to 2.
    expect(insertionIndex(rects, { x: 50, y: 20 }, "ltr", "horizontal-tb", 1)).toBe(0);
    expect(insertionIndex(rects, { x: 220, y: 20 }, "ltr", "horizontal-tb", 1)).toBe(2);

    // Lone placeholder on line 0 when line wrap pushes A to line 1: empty space on line 0 stays 0.
    const wrapped = [rect(0, 0, 80, 40), rect(0, 50, 180, 40)];
    expect(insertionIndex(wrapped, { x: 180, y: 20 }, "ltr", "horizontal-tb", 0)).toBe(0);
  });
});

describe("dropZone", () => {
  it("classifies horizontal answer and bank zones", () => {
    const answer = rect(0, 100, 400, 80);
    const bank = rect(0, 200, 400, 80);
    // Placed tile: stays in answer above bank (even arcing slightly above), returns on bank.
    expect(dropZone({ x: 100, y: 140 }, answer, bank, "placed", "ltr", "horizontal-tb")).toBe("answer");
    expect(dropZone({ x: 100, y: 40 }, answer, bank, "placed", "ltr", "horizontal-tb")).toBe("answer");
    expect(dropZone({ x: 100, y: 210 }, answer, bank, "placed", "ltr", "horizontal-tb")).toBe("bank");
    // Bank tile: enters answer row, cancels over bank or far away.
    expect(dropZone({ x: 100, y: 140 }, answer, bank, "bank", "ltr", "horizontal-tb")).toBe("answer");
    expect(dropZone({ x: 100, y: 210 }, answer, bank, "bank", "ltr", "horizontal-tb")).toBe("cancel");
    expect(dropZone({ x: 100, y: 10 }, answer, bank, "bank", "ltr", "horizontal-tb")).toBe("cancel");
  });

  it("classifies vertical-rl and vertical-lr answer and bank zones", () => {
    // vertical-rl: answer on right (x=220..300), bank on left (x=100..200)
    const vrlAnswer = rect(220, 0, 80, 250);
    const vrlBank = rect(100, 0, 100, 250);
    expect(dropZone({ x: 260, y: 100 }, vrlAnswer, vrlBank, "placed", "ltr", "vertical-rl")).toBe("answer");
    expect(dropZone({ x: 150, y: 100 }, vrlAnswer, vrlBank, "placed", "ltr", "vertical-rl")).toBe("bank");
    expect(dropZone({ x: 260, y: 100 }, vrlAnswer, vrlBank, "bank", "ltr", "vertical-rl")).toBe("answer");
    expect(dropZone({ x: 150, y: 100 }, vrlAnswer, vrlBank, "bank", "ltr", "vertical-rl")).toBe("cancel");

    // vertical-lr: answer on left (x=100..180), bank on right (x=200..300)
    const vlrAnswer = rect(100, 0, 80, 250);
    const vlrBank = rect(200, 0, 100, 250);
    expect(dropZone({ x: 140, y: 100 }, vlrAnswer, vlrBank, "placed", "ltr", "vertical-lr")).toBe("answer");
    expect(dropZone({ x: 250, y: 100 }, vlrAnswer, vlrBank, "placed", "ltr", "vertical-lr")).toBe("bank");
    expect(dropZone({ x: 140, y: 100 }, vlrAnswer, vlrBank, "bank", "ltr", "vertical-lr")).toBe("answer");
    expect(dropZone({ x: 250, y: 100 }, vlrAnswer, vlrBank, "bank", "ltr", "vertical-lr")).toBe("cancel");
  });
});

describe("reorderStep", () => {
  it("maps arrow keys to logical reading order", () => {
    expect(reorderStep("ArrowLeft", "ltr", "horizontal-tb")).toBe(-1);
    expect(reorderStep("ArrowRight", "ltr", "horizontal-tb")).toBe(1);
    expect(reorderStep("ArrowUp", "ltr", "horizontal-tb")).toBe(0);

    expect(reorderStep("ArrowRight", "rtl", "horizontal-tb")).toBe(-1);
    expect(reorderStep("ArrowLeft", "rtl", "horizontal-tb")).toBe(1);

    expect(reorderStep("ArrowUp", "ltr", "vertical-rl")).toBe(-1);
    expect(reorderStep("ArrowDown", "ltr", "vertical-rl")).toBe(1);
    expect(reorderStep("ArrowLeft", "ltr", "vertical-rl")).toBe(0);
    expect(reorderStep("ArrowUp", "ltr", "vertical-lr")).toBe(-1);
    expect(reorderStep("ArrowDown", "ltr", "vertical-lr")).toBe(1);
  });
});

describe("a press becomes a drag", () => {
  it("drags a mouse or pen once it travels the threshold", () => {
    for (const type of ["mouse", "pen"]) {
      expect(pressStep(type, false, DRAG_THRESHOLD_PX - 1)).toBe("wait");
      expect(pressStep(type, false, DRAG_THRESHOLD_PX)).toBe("drag");
    }
  });

  it("leaves a finger's swipe to the page until it has rested on the tile", () => {
    expect(pressStep("touch", false, 0)).toBe("wait");
    expect(pressStep("touch", false, DRAG_THRESHOLD_PX)).toBe("abandon");
    expect(pressStep("touch", true, 0)).toBe("drag");
    expect(pressStep("touch", true, 40)).toBe("drag");
  });
});
