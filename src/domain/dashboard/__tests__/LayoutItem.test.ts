import { describe, it, expect } from 'vitest';

import type { ChartId } from '@domain/shared';

import { LayoutItemValidationError, LayoutOutOfBoundsError } from '../errors';
import { DEFAULT_LAYOUT_ITEM, LayoutItem } from '../value-objects/LayoutItem';

describe('LayoutItem', () => {
  const chartId = 'chart-123' as ChartId;

  describe('create', () => {
    it('should create a layout item with valid parameters', () => {
      const item = LayoutItem.create(chartId, 0, 0, 6, 2);

      expect(item.chartId).toBe(chartId);
      expect(item.x).toBe(0);
      expect(item.y).toBe(0);
      expect(item.width).toBe(6);
      expect(item.height).toBe(2);
    });

    it('should throw error for negative x position', () => {
      expect(() => LayoutItem.create(chartId, -1, 0, 6, 2)).toThrow(LayoutItemValidationError);
    });

    it('should throw error for negative y position', () => {
      expect(() => LayoutItem.create(chartId, 0, -1, 6, 2)).toThrow(LayoutItemValidationError);
    });

    it('should throw error for width below minimum', () => {
      expect(() => LayoutItem.create(chartId, 0, 0, DEFAULT_LAYOUT_ITEM.minWidth - 1, 2)).toThrow(
        LayoutItemValidationError
      );
    });

    it('should throw error for height below minimum', () => {
      expect(() => LayoutItem.create(chartId, 0, 0, 6, DEFAULT_LAYOUT_ITEM.minHeight - 1)).toThrow(
        LayoutItemValidationError
      );
    });

    it('should throw error when item extends beyond grid bounds', () => {
      expect(() => LayoutItem.create(chartId, 10, 0, 6, 2, 12)).toThrow(LayoutOutOfBoundsError);
    });
  });

  describe('createDefault', () => {
    it('should create item with default dimensions', () => {
      const item = LayoutItem.createDefault(chartId);

      expect(item.chartId).toBe(chartId);
      expect(item.x).toBe(0);
      expect(item.y).toBe(0);
      expect(item.width).toBe(DEFAULT_LAYOUT_ITEM.width);
      expect(item.height).toBe(DEFAULT_LAYOUT_ITEM.height);
    });

    it('should create item at specified position with default size', () => {
      const item = LayoutItem.createDefault(chartId, 3, 2);

      expect(item.x).toBe(3);
      expect(item.y).toBe(2);
    });
  });

  describe('computed properties', () => {
    it('should calculate right edge correctly', () => {
      const item = LayoutItem.create(chartId, 2, 0, 4, 2);
      expect(item.right).toBe(6);
    });

    it('should calculate bottom edge correctly', () => {
      const item = LayoutItem.create(chartId, 0, 3, 6, 2);
      expect(item.bottom).toBe(5);
    });
  });

  describe('overlaps', () => {
    it('should detect overlapping items', () => {
      const item1 = LayoutItem.create('chart-1' as ChartId, 0, 0, 6, 2);
      const item2 = LayoutItem.create('chart-2' as ChartId, 4, 1, 6, 2);

      expect(item1.overlaps(item2)).toBe(true);
      expect(item2.overlaps(item1)).toBe(true);
    });

    it('should not detect overlap for adjacent items (horizontal)', () => {
      const item1 = LayoutItem.create('chart-1' as ChartId, 0, 0, 6, 2);
      const item2 = LayoutItem.create('chart-2' as ChartId, 6, 0, 6, 2);

      expect(item1.overlaps(item2)).toBe(false);
      expect(item2.overlaps(item1)).toBe(false);
    });

    it('should not detect overlap for adjacent items (vertical)', () => {
      const item1 = LayoutItem.create('chart-1' as ChartId, 0, 0, 6, 2);
      const item2 = LayoutItem.create('chart-2' as ChartId, 0, 2, 6, 2);

      expect(item1.overlaps(item2)).toBe(false);
      expect(item2.overlaps(item1)).toBe(false);
    });

    it('should not detect overlap for non-adjacent items', () => {
      const item1 = LayoutItem.create('chart-1' as ChartId, 0, 0, 4, 2);
      const item2 = LayoutItem.create('chart-2' as ChartId, 8, 4, 4, 2);

      expect(item1.overlaps(item2)).toBe(false);
    });
  });

  describe('fitsInBounds', () => {
    it('should return true for item within bounds', () => {
      const item = LayoutItem.create(chartId, 0, 0, 6, 2);
      expect(item.fitsInBounds(12)).toBe(true);
    });

    it('should return false for item extending beyond columns', () => {
      const item = LayoutItem.create(chartId, 8, 0, 6, 2, 14); // Create with more columns
      expect(item.fitsInBounds(12)).toBe(false);
    });
  });

  describe('withPosition', () => {
    it('should create new item with updated position', () => {
      const item = LayoutItem.create(chartId, 0, 0, 6, 2);
      const updated = item.withPosition(3, 4);

      expect(updated.x).toBe(3);
      expect(updated.y).toBe(4);
      expect(updated.width).toBe(6);
      expect(updated.height).toBe(2);
      expect(item.x).toBe(0); // Original unchanged
    });
  });

  describe('withSize', () => {
    it('should create new item with updated size', () => {
      const item = LayoutItem.create(chartId, 0, 0, 6, 2);
      const updated = item.withSize(4, 3);

      expect(updated.x).toBe(0);
      expect(updated.y).toBe(0);
      expect(updated.width).toBe(4);
      expect(updated.height).toBe(3);
    });
  });

  describe('withUpdates', () => {
    it('should apply partial updates', () => {
      const item = LayoutItem.create(chartId, 0, 0, 6, 2);
      const updated = item.withUpdates({ x: 2, height: 4 });

      expect(updated.x).toBe(2);
      expect(updated.y).toBe(0);
      expect(updated.width).toBe(6);
      expect(updated.height).toBe(4);
    });
  });

  describe('equals', () => {
    it('should return true for equal items', () => {
      const item1 = LayoutItem.create(chartId, 0, 0, 6, 2);
      const item2 = LayoutItem.create(chartId, 0, 0, 6, 2);

      expect(item1.equals(item2)).toBe(true);
    });

    it('should return false for different positions', () => {
      const item1 = LayoutItem.create(chartId, 0, 0, 6, 2);
      const item2 = LayoutItem.create(chartId, 1, 0, 6, 2);

      expect(item1.equals(item2)).toBe(false);
    });

    it('should return false for null', () => {
      const item = LayoutItem.create(chartId, 0, 0, 6, 2);
      expect(item.equals(null)).toBe(false);
    });
  });

  describe('toJSON / reconstitute', () => {
    it('should serialize and deserialize correctly', () => {
      const item = LayoutItem.create(chartId, 2, 3, 4, 5);
      const json = item.toJSON();
      const reconstituted = LayoutItem.reconstitute(json);

      expect(reconstituted.chartId).toBe(item.chartId);
      expect(reconstituted.x).toBe(item.x);
      expect(reconstituted.y).toBe(item.y);
      expect(reconstituted.width).toBe(item.width);
      expect(reconstituted.height).toBe(item.height);
    });
  });
});
