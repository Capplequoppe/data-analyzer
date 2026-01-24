/**
 * DashboardLayout Value Object
 *
 * Manages the grid layout configuration and collection of layout items.
 * Handles overlap detection and auto-positioning of charts.
 */

import type { ChartId } from '@domain/shared';

import {
  ChartAlreadyInDashboardError,
  ChartNotInDashboardError,
  LayoutOverlapError,
} from '../errors';
import {
  DEFAULT_LAYOUT_ITEM,
  LayoutItem,
  LayoutItemUpdates,
  LayoutPosition,
  type LayoutItemJSON,
} from './LayoutItem';

/**
 * Default layout configuration
 */
export const DEFAULT_LAYOUT_CONFIG = {
  columns: 12,
  rowHeight: 100,
} as const;

/**
 * JSON representation of a dashboard layout
 */
export interface DashboardLayoutJSON {
  columns: number;
  rowHeight: number;
  items: LayoutItemJSON[];
}

/**
 * DashboardLayout Value Object
 *
 * Represents the complete layout configuration of a dashboard,
 * including grid settings and all chart positions.
 */
export class DashboardLayout {
  private readonly _columns: number;
  private readonly _rowHeight: number;
  private readonly _items: readonly LayoutItem[];

  private constructor(columns: number, rowHeight: number, items: readonly LayoutItem[]) {
    this._columns = columns;
    this._rowHeight = rowHeight;
    this._items = items;
  }

  // Accessors

  get columns(): number {
    return this._columns;
  }

  get rowHeight(): number {
    return this._rowHeight;
  }

  get items(): readonly LayoutItem[] {
    return this._items;
  }

  get itemCount(): number {
    return this._items.length;
  }

  get isEmpty(): boolean {
    return this._items.length === 0;
  }

  /**
   * Get all chart IDs in this layout
   */
  get chartIds(): ChartId[] {
    return this._items.map((item) => item.chartId);
  }

  /**
   * Calculate the total height of the layout in row units
   */
  get totalRows(): number {
    if (this._items.length === 0) return 0;
    return Math.max(...this._items.map((item) => item.bottom));
  }

  // Factory methods

  /**
   * Create an empty layout with default configuration
   */
  static empty(
    columns: number = DEFAULT_LAYOUT_CONFIG.columns,
    rowHeight: number = DEFAULT_LAYOUT_CONFIG.rowHeight
  ): DashboardLayout {
    return new DashboardLayout(columns, rowHeight, []);
  }

  /**
   * Create a layout with specific configuration
   */
  static create(columns: number, rowHeight: number, items: LayoutItem[] = []): DashboardLayout {
    // Validate no overlaps
    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        if (items[i].overlaps(items[j])) {
          throw new LayoutOverlapError(items[i].chartId, items[j].chartId);
        }
      }
    }
    return new DashboardLayout(columns, rowHeight, items);
  }

  /**
   * Reconstitute from persistence
   */
  static reconstitute(data: DashboardLayoutJSON): DashboardLayout {
    const items = data.items.map((item) => LayoutItem.reconstitute(item));
    return new DashboardLayout(data.columns, data.rowHeight, items);
  }

  // Item queries

  /**
   * Get a layout item by chart ID
   */
  getItem(chartId: ChartId): LayoutItem | null {
    return this._items.find((item) => item.chartId === chartId) ?? null;
  }

  /**
   * Check if a chart is in this layout
   */
  hasChart(chartId: ChartId): boolean {
    return this._items.some((item) => item.chartId === chartId);
  }

  // Item management (return new instances)

  /**
   * Add a new chart to the layout
   * If no position specified, finds the next available position
   */
  addItem(chartId: ChartId, position?: Partial<LayoutPosition>): DashboardLayout {
    // Check if chart already exists
    if (this.hasChart(chartId)) {
      throw new ChartAlreadyInDashboardError(chartId);
    }

    // Determine position
    const width = position?.width ?? DEFAULT_LAYOUT_ITEM.width;
    const height = position?.height ?? DEFAULT_LAYOUT_ITEM.height;
    let x = position?.x;
    let y = position?.y;

    // Auto-position if not specified
    if (x === undefined || y === undefined) {
      const autoPos = this.findNextAvailablePosition(width, height);
      x = x ?? autoPos.x;
      y = y ?? autoPos.y;
    }

    // Create the new item
    const newItem = LayoutItem.create(chartId, x, y, width, height, this._columns);

    // Check for overlaps
    for (const existing of this._items) {
      if (newItem.overlaps(existing)) {
        throw new LayoutOverlapError(chartId, existing.chartId);
      }
    }

    return new DashboardLayout(this._columns, this._rowHeight, [...this._items, newItem]);
  }

  /**
   * Remove a chart from the layout
   */
  removeItem(chartId: ChartId): DashboardLayout {
    if (!this.hasChart(chartId)) {
      throw new ChartNotInDashboardError(chartId);
    }

    const newItems = this._items.filter((item) => item.chartId !== chartId);
    return new DashboardLayout(this._columns, this._rowHeight, newItems);
  }

  /**
   * Update a chart's position or size
   */
  updateItem(chartId: ChartId, updates: LayoutItemUpdates): DashboardLayout {
    const existingItem = this.getItem(chartId);
    if (!existingItem) {
      throw new ChartNotInDashboardError(chartId);
    }

    const updatedItem = existingItem.withUpdates(updates, this._columns);

    // Check for overlaps with other items
    for (const item of this._items) {
      if (item.chartId !== chartId && updatedItem.overlaps(item)) {
        throw new LayoutOverlapError(chartId, item.chartId);
      }
    }

    const newItems = this._items.map((item) => (item.chartId === chartId ? updatedItem : item));

    return new DashboardLayout(this._columns, this._rowHeight, newItems);
  }

  /**
   * Update multiple items at once (useful for batch layout changes from drag/drop)
   */
  updateItems(updates: Array<{ chartId: ChartId; updates: LayoutItemUpdates }>): DashboardLayout {
    // Build new items array with updates
    const newItems = this._items.map((item) => {
      const update = updates.find((u) => u.chartId === item.chartId);
      if (update) {
        return item.withUpdates(update.updates, this._columns);
      }
      return item;
    });

    // Check for overlaps
    for (let i = 0; i < newItems.length; i++) {
      for (let j = i + 1; j < newItems.length; j++) {
        if (newItems[i].overlaps(newItems[j])) {
          throw new LayoutOverlapError(newItems[i].chartId, newItems[j].chartId);
        }
      }
    }

    return new DashboardLayout(this._columns, this._rowHeight, newItems);
  }

  /**
   * Replace all items (useful when applying layouts from react-grid-layout)
   */
  withItems(items: LayoutItem[]): DashboardLayout {
    return DashboardLayout.create(this._columns, this._rowHeight, items);
  }

  // Auto-positioning

  /**
   * Find the next available position for a chart of the given size
   * Scans rows top-to-bottom, columns left-to-right
   */
  findNextAvailablePosition(width: number, height: number): { x: number; y: number } {
    // Clamp width to column limit
    const effectiveWidth = Math.min(width, this._columns);

    // Try to find a position starting from y=0
    for (let y = 0; y <= this.totalRows + 10; y++) {
      for (let x = 0; x <= this._columns - effectiveWidth; x++) {
        // Create a test item at this position
        const testItem = LayoutItem.create(
          'test' as ChartId,
          x,
          y,
          effectiveWidth,
          height,
          this._columns
        );

        // Check if it overlaps with any existing item
        let overlaps = false;
        for (const item of this._items) {
          if (testItem.overlaps(item)) {
            overlaps = true;
            break;
          }
        }

        if (!overlaps) {
          return { x, y };
        }
      }
    }

    // Default: place at the bottom
    return { x: 0, y: this.totalRows };
  }

  /**
   * Check if a position is available for a given size
   */
  isPositionAvailable(
    x: number,
    y: number,
    width: number,
    height: number,
    excludeChartId?: ChartId
  ): boolean {
    // Check bounds
    if (x < 0 || y < 0 || x + width > this._columns) {
      return false;
    }

    // Create test item
    const testItem = LayoutItem.create('test' as ChartId, x, y, width, height, this._columns);

    // Check overlaps
    for (const item of this._items) {
      if (excludeChartId && item.chartId === excludeChartId) {
        continue;
      }
      if (testItem.overlaps(item)) {
        return false;
      }
    }

    return true;
  }

  // Layout configuration

  /**
   * Create a layout with different column count
   */
  withColumns(columns: number): DashboardLayout {
    // Items might need to be adjusted if they go out of bounds
    const adjustedItems = this._items.map((item) => {
      if (item.right > columns) {
        // Move item to fit within bounds
        const newX = Math.max(0, columns - item.width);
        return item.withPosition(newX, item.y, columns);
      }
      return item;
    });
    return new DashboardLayout(columns, this._rowHeight, adjustedItems);
  }

  /**
   * Create a layout with different row height
   */
  withRowHeight(rowHeight: number): DashboardLayout {
    return new DashboardLayout(this._columns, rowHeight, this._items);
  }

  // Comparison

  /**
   * Check equality with another layout
   */
  equals(other: DashboardLayout | null | undefined): boolean {
    if (!other) return false;
    if (this._columns !== other._columns || this._rowHeight !== other._rowHeight) {
      return false;
    }
    if (this._items.length !== other._items.length) {
      return false;
    }
    return this._items.every((item, idx) => item.equals(other._items[idx]));
  }

  // Serialization

  /**
   * Convert to plain object for persistence
   */
  toJSON(): DashboardLayoutJSON {
    return {
      columns: this._columns,
      rowHeight: this._rowHeight,
      items: this._items.map((item) => item.toJSON()),
    };
  }
}
