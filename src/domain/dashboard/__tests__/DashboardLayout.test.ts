import { describe, it, expect } from 'vitest';

import type { ChartId } from '@domain/shared';

import {
  ChartAlreadyInDashboardError,
  ChartNotInDashboardError,
  LayoutOverlapError,
} from '../errors';
import { DashboardLayout, DEFAULT_LAYOUT_CONFIG } from '../value-objects';

describe('DashboardLayout', () => {
  const chart1 = 'chart-1' as ChartId;
  const chart2 = 'chart-2' as ChartId;
  const chart3 = 'chart-3' as ChartId;

  describe('empty', () => {
    it('should create empty layout with default configuration', () => {
      const layout = DashboardLayout.empty();

      expect(layout.columns).toBe(DEFAULT_LAYOUT_CONFIG.columns);
      expect(layout.rowHeight).toBe(DEFAULT_LAYOUT_CONFIG.rowHeight);
      expect(layout.isEmpty).toBe(true);
      expect(layout.itemCount).toBe(0);
    });

    it('should create empty layout with custom configuration', () => {
      const layout = DashboardLayout.empty(16, 80);

      expect(layout.columns).toBe(16);
      expect(layout.rowHeight).toBe(80);
    });
  });

  describe('addItem', () => {
    it('should add item at specified position', () => {
      const layout = DashboardLayout.empty();
      const updated = layout.addItem(chart1, { x: 0, y: 0, width: 6, height: 2 });

      expect(updated.hasChart(chart1)).toBe(true);
      expect(updated.itemCount).toBe(1);

      const item = updated.getItem(chart1);
      expect(item?.x).toBe(0);
      expect(item?.y).toBe(0);
      expect(item?.width).toBe(6);
      expect(item?.height).toBe(2);
    });

    it('should auto-position item when position not specified', () => {
      const layout = DashboardLayout.empty();
      const updated = layout.addItem(chart1);

      const item = updated.getItem(chart1);
      expect(item?.x).toBe(0);
      expect(item?.y).toBe(0);
    });

    it('should throw error when adding duplicate chart', () => {
      const layout = DashboardLayout.empty().addItem(chart1);

      expect(() => layout.addItem(chart1)).toThrow(ChartAlreadyInDashboardError);
    });

    it('should throw error when items overlap', () => {
      const layout = DashboardLayout.empty().addItem(chart1, {
        x: 0,
        y: 0,
        width: 6,
        height: 2,
      });

      expect(() => layout.addItem(chart2, { x: 4, y: 1, width: 6, height: 2 })).toThrow(
        LayoutOverlapError
      );
    });

    it('should allow adjacent items (horizontal)', () => {
      const layout = DashboardLayout.empty()
        .addItem(chart1, { x: 0, y: 0, width: 6, height: 2 })
        .addItem(chart2, { x: 6, y: 0, width: 6, height: 2 });

      expect(layout.itemCount).toBe(2);
    });

    it('should allow adjacent items (vertical)', () => {
      const layout = DashboardLayout.empty()
        .addItem(chart1, { x: 0, y: 0, width: 6, height: 2 })
        .addItem(chart2, { x: 0, y: 2, width: 6, height: 2 });

      expect(layout.itemCount).toBe(2);
    });
  });

  describe('removeItem', () => {
    it('should remove an existing item', () => {
      const layout = DashboardLayout.empty()
        .addItem(chart1, { x: 0, y: 0, width: 6, height: 2 })
        .addItem(chart2, { x: 6, y: 0, width: 6, height: 2 });

      const updated = layout.removeItem(chart1);

      expect(updated.hasChart(chart1)).toBe(false);
      expect(updated.hasChart(chart2)).toBe(true);
      expect(updated.itemCount).toBe(1);
    });

    it('should throw error when removing non-existent chart', () => {
      const layout = DashboardLayout.empty();

      expect(() => layout.removeItem(chart1)).toThrow(ChartNotInDashboardError);
    });
  });

  describe('updateItem', () => {
    it('should update item position', () => {
      const layout = DashboardLayout.empty().addItem(chart1, { x: 0, y: 0, width: 6, height: 2 });

      const updated = layout.updateItem(chart1, { x: 6, y: 0 });
      const item = updated.getItem(chart1);

      expect(item?.x).toBe(6);
      expect(item?.y).toBe(0);
    });

    it('should update item size', () => {
      const layout = DashboardLayout.empty().addItem(chart1, { x: 0, y: 0, width: 6, height: 2 });

      const updated = layout.updateItem(chart1, { width: 12, height: 4 });
      const item = updated.getItem(chart1);

      expect(item?.width).toBe(12);
      expect(item?.height).toBe(4);
    });

    it('should throw error when updating non-existent chart', () => {
      const layout = DashboardLayout.empty();

      expect(() => layout.updateItem(chart1, { x: 0 })).toThrow(ChartNotInDashboardError);
    });

    it('should throw error when update causes overlap', () => {
      const layout = DashboardLayout.empty()
        .addItem(chart1, { x: 0, y: 0, width: 6, height: 2 })
        .addItem(chart2, { x: 6, y: 0, width: 6, height: 2 });

      expect(() => layout.updateItem(chart1, { width: 12 })).toThrow(LayoutOverlapError);
    });
  });

  describe('findNextAvailablePosition', () => {
    it('should return origin for empty layout', () => {
      const layout = DashboardLayout.empty();
      const pos = layout.findNextAvailablePosition(6, 2);

      expect(pos).toEqual({ x: 0, y: 0 });
    });

    it('should find position next to existing item (horizontal)', () => {
      const layout = DashboardLayout.empty().addItem(chart1, { x: 0, y: 0, width: 6, height: 2 });

      const pos = layout.findNextAvailablePosition(6, 2);

      expect(pos).toEqual({ x: 6, y: 0 });
    });

    it('should find position below when row is full', () => {
      const layout = DashboardLayout.empty()
        .addItem(chart1, { x: 0, y: 0, width: 6, height: 2 })
        .addItem(chart2, { x: 6, y: 0, width: 6, height: 2 });

      const pos = layout.findNextAvailablePosition(6, 2);

      expect(pos).toEqual({ x: 0, y: 2 });
    });

    it('should find first gap that fits the item', () => {
      const layout = DashboardLayout.empty()
        .addItem(chart1, { x: 0, y: 0, width: 4, height: 2 })
        .addItem(chart2, { x: 8, y: 0, width: 4, height: 2 });

      // There's a gap at x:4-7, which fits a width-4 item
      const pos = layout.findNextAvailablePosition(4, 2);

      expect(pos).toEqual({ x: 4, y: 0 });
    });
  });

  describe('isPositionAvailable', () => {
    it('should return true for empty position', () => {
      const layout = DashboardLayout.empty().addItem(chart1, { x: 0, y: 0, width: 6, height: 2 });

      expect(layout.isPositionAvailable(6, 0, 6, 2)).toBe(true);
    });

    it('should return false for overlapping position', () => {
      const layout = DashboardLayout.empty().addItem(chart1, { x: 0, y: 0, width: 6, height: 2 });

      expect(layout.isPositionAvailable(4, 1, 6, 2)).toBe(false);
    });

    it('should return false for out of bounds position', () => {
      const layout = DashboardLayout.empty();

      expect(layout.isPositionAvailable(-1, 0, 6, 2)).toBe(false);
      expect(layout.isPositionAvailable(10, 0, 6, 2)).toBe(false);
    });

    it('should exclude specified chart from overlap check', () => {
      const layout = DashboardLayout.empty().addItem(chart1, { x: 0, y: 0, width: 6, height: 2 });

      // Position would overlap with chart1, but we're excluding it
      expect(layout.isPositionAvailable(0, 0, 8, 3, chart1)).toBe(true);
    });
  });

  describe('chartIds', () => {
    it('should return all chart IDs', () => {
      const layout = DashboardLayout.empty()
        .addItem(chart1, { x: 0, y: 0, width: 6, height: 2 })
        .addItem(chart2, { x: 6, y: 0, width: 6, height: 2 })
        .addItem(chart3, { x: 0, y: 2, width: 12, height: 2 });

      const ids = layout.chartIds;

      expect(ids).toHaveLength(3);
      expect(ids).toContain(chart1);
      expect(ids).toContain(chart2);
      expect(ids).toContain(chart3);
    });
  });

  describe('totalRows', () => {
    it('should return 0 for empty layout', () => {
      const layout = DashboardLayout.empty();
      expect(layout.totalRows).toBe(0);
    });

    it('should return correct row count', () => {
      const layout = DashboardLayout.empty()
        .addItem(chart1, { x: 0, y: 0, width: 6, height: 2 })
        .addItem(chart2, { x: 0, y: 2, width: 6, height: 3 });

      expect(layout.totalRows).toBe(5);
    });
  });

  describe('withColumns', () => {
    it('should adjust items when reducing columns', () => {
      const layout = DashboardLayout.empty().addItem(chart1, { x: 8, y: 0, width: 4, height: 2 });

      const updated = layout.withColumns(10);
      const item = updated.getItem(chart1);

      // Item should be moved to fit within 10 columns
      expect(item?.right).toBeLessThanOrEqual(10);
    });
  });

  describe('toJSON / reconstitute', () => {
    it('should serialize and deserialize correctly', () => {
      const layout = DashboardLayout.empty()
        .addItem(chart1, { x: 0, y: 0, width: 6, height: 2 })
        .addItem(chart2, { x: 6, y: 0, width: 6, height: 2 });

      const json = layout.toJSON();
      const reconstituted = DashboardLayout.reconstitute(json);

      expect(reconstituted.columns).toBe(layout.columns);
      expect(reconstituted.rowHeight).toBe(layout.rowHeight);
      expect(reconstituted.itemCount).toBe(layout.itemCount);
      expect(reconstituted.hasChart(chart1)).toBe(true);
      expect(reconstituted.hasChart(chart2)).toBe(true);
    });
  });
});
