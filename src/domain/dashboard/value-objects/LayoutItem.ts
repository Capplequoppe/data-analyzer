/**
 * LayoutItem Value Object
 *
 * Represents the position and size of a chart within a dashboard grid.
 * Immutable - all modifications return new instances.
 */

import type { ChartId } from '@domain/shared';

import { LayoutItemValidationError, LayoutOutOfBoundsError } from '../errors';

/**
 * Default layout item dimensions
 */
export const DEFAULT_LAYOUT_ITEM = {
  width: 6,
  height: 2,
  minWidth: 2,
  minHeight: 1,
  maxColumns: 12,
} as const;

/**
 * Position and size for a layout item
 */
export interface LayoutPosition {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Updates allowed for a layout item
 */
export interface LayoutItemUpdates {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
}

/**
 * JSON representation of a layout item
 */
export interface LayoutItemJSON {
  chartId: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * LayoutItem Value Object
 *
 * Represents a single chart's position and size in the dashboard grid.
 * Grid uses 12 columns with arbitrary rows.
 */
export class LayoutItem {
  private readonly _chartId: ChartId;
  private readonly _x: number;
  private readonly _y: number;
  private readonly _width: number;
  private readonly _height: number;

  private constructor(chartId: ChartId, x: number, y: number, width: number, height: number) {
    this._chartId = chartId;
    this._x = x;
    this._y = y;
    this._width = width;
    this._height = height;
  }

  // Accessors

  get chartId(): ChartId {
    return this._chartId;
  }

  get x(): number {
    return this._x;
  }

  get y(): number {
    return this._y;
  }

  get width(): number {
    return this._width;
  }

  get height(): number {
    return this._height;
  }

  /**
   * Get the right edge (exclusive) of this item
   */
  get right(): number {
    return this._x + this._width;
  }

  /**
   * Get the bottom edge (exclusive) of this item
   */
  get bottom(): number {
    return this._y + this._height;
  }

  // Factory methods

  /**
   * Create a new layout item with validation
   */
  static create(
    chartId: ChartId,
    x: number,
    y: number,
    width: number,
    height: number,
    columns: number = DEFAULT_LAYOUT_ITEM.maxColumns
  ): LayoutItem {
    // Validate position
    if (x < 0) {
      throw new LayoutItemValidationError('X position cannot be negative');
    }
    if (y < 0) {
      throw new LayoutItemValidationError('Y position cannot be negative');
    }

    // Validate dimensions
    if (width < DEFAULT_LAYOUT_ITEM.minWidth) {
      throw new LayoutItemValidationError(`Width must be at least ${DEFAULT_LAYOUT_ITEM.minWidth}`);
    }
    if (height < DEFAULT_LAYOUT_ITEM.minHeight) {
      throw new LayoutItemValidationError(
        `Height must be at least ${DEFAULT_LAYOUT_ITEM.minHeight}`
      );
    }

    // Validate bounds
    if (x + width > columns) {
      throw new LayoutOutOfBoundsError(
        `Item extends beyond grid bounds: x(${x}) + width(${width}) > columns(${columns})`
      );
    }

    return new LayoutItem(chartId, x, y, width, height);
  }

  /**
   * Create a layout item with default position
   */
  static createDefault(chartId: ChartId, x: number = 0, y: number = 0): LayoutItem {
    return LayoutItem.create(chartId, x, y, DEFAULT_LAYOUT_ITEM.width, DEFAULT_LAYOUT_ITEM.height);
  }

  /**
   * Reconstitute a layout item from persistence (no validation)
   */
  static reconstitute(data: LayoutItemJSON): LayoutItem {
    return new LayoutItem(data.chartId as ChartId, data.x, data.y, data.width, data.height);
  }

  // Modification methods (return new instances)

  /**
   * Create a new layout item with updated position
   */
  withPosition(x: number, y: number, columns: number = DEFAULT_LAYOUT_ITEM.maxColumns): LayoutItem {
    return LayoutItem.create(this._chartId, x, y, this._width, this._height, columns);
  }

  /**
   * Create a new layout item with updated size
   */
  withSize(
    width: number,
    height: number,
    columns: number = DEFAULT_LAYOUT_ITEM.maxColumns
  ): LayoutItem {
    return LayoutItem.create(this._chartId, this._x, this._y, width, height, columns);
  }

  /**
   * Create a new layout item with partial updates
   */
  withUpdates(
    updates: LayoutItemUpdates,
    columns: number = DEFAULT_LAYOUT_ITEM.maxColumns
  ): LayoutItem {
    return LayoutItem.create(
      this._chartId,
      updates.x ?? this._x,
      updates.y ?? this._y,
      updates.width ?? this._width,
      updates.height ?? this._height,
      columns
    );
  }

  // Collision detection

  /**
   * Check if this item overlaps with another item
   */
  overlaps(other: LayoutItem): boolean {
    // Items don't overlap if one is completely to the left, right, above, or below the other
    return !(
      this.right <= other.x ||
      other.right <= this.x ||
      this.bottom <= other.y ||
      other.bottom <= this.y
    );
  }

  /**
   * Check if this item fits within the given bounds
   */
  fitsInBounds(columns: number): boolean {
    return this.right <= columns && this._x >= 0 && this._y >= 0;
  }

  // Comparison

  /**
   * Check equality with another layout item
   */
  equals(other: LayoutItem | null | undefined): boolean {
    if (!other) return false;
    return (
      this._chartId === other._chartId &&
      this._x === other._x &&
      this._y === other._y &&
      this._width === other._width &&
      this._height === other._height
    );
  }

  // Serialization

  /**
   * Convert to plain object for persistence
   */
  toJSON(): LayoutItemJSON {
    return {
      chartId: this._chartId,
      x: this._x,
      y: this._y,
      width: this._width,
      height: this._height,
    };
  }
}
