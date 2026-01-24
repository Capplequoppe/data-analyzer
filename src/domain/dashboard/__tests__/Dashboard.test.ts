import { describe, it, expect } from 'vitest';

import type { ChartId } from '@domain/shared';

import { Dashboard, DashboardLayout, DashboardValidationError } from '../index';

describe('Dashboard', () => {
  const chart1 = 'chart-1' as ChartId;
  const chart2 = 'chart-2' as ChartId;

  describe('create', () => {
    it('should create dashboard with name', () => {
      const dashboard = Dashboard.create({ name: 'Sales Overview' });

      expect(dashboard.name).toBe('Sales Overview');
      expect(dashboard.description).toBeNull();
      expect(dashboard.isEmpty).toBe(true);
      expect(dashboard.id).toBeDefined();
      expect(dashboard.createdAt).toBeInstanceOf(Date);
      expect(dashboard.updatedAt).toBeInstanceOf(Date);
    });

    it('should create dashboard with description', () => {
      const dashboard = Dashboard.create({
        name: 'Sales Overview',
        description: 'Key sales metrics',
      });

      expect(dashboard.description).toBe('Key sales metrics');
    });

    it('should create dashboard with custom layout', () => {
      const layout = DashboardLayout.empty(16, 80);
      const dashboard = Dashboard.create({
        name: 'Custom Layout',
        layout,
      });

      expect(dashboard.layout.columns).toBe(16);
      expect(dashboard.layout.rowHeight).toBe(80);
    });

    it('should trim whitespace from name and description', () => {
      const dashboard = Dashboard.create({
        name: '  Sales Overview  ',
        description: '  Key metrics  ',
      });

      expect(dashboard.name).toBe('Sales Overview');
      expect(dashboard.description).toBe('Key metrics');
    });

    it('should throw error for empty name', () => {
      expect(() => Dashboard.create({ name: '' })).toThrow(DashboardValidationError);

      expect(() => Dashboard.create({ name: '   ' })).toThrow(DashboardValidationError);
    });
  });

  describe('reconstitute', () => {
    it('should reconstitute dashboard from persisted data', () => {
      const createdAt = new Date('2024-01-15T10:00:00Z');
      const updatedAt = new Date('2024-01-15T14:00:00Z');

      const dashboard = Dashboard.reconstitute({
        id: '550e8400-e29b-41d4-a716-446655440000',
        name: 'Reconstituted Dashboard',
        description: 'Description',
        layout: {
          columns: 12,
          rowHeight: 100,
          items: [{ chartId: chart1, x: 0, y: 0, width: 6, height: 2 }],
        },
        createdAt,
        updatedAt,
      });

      expect(dashboard.id).toBe('550e8400-e29b-41d4-a716-446655440000');
      expect(dashboard.name).toBe('Reconstituted Dashboard');
      expect(dashboard.description).toBe('Description');
      expect(dashboard.chartCount).toBe(1);
      expect(dashboard.createdAt).toEqual(createdAt);
      expect(dashboard.updatedAt).toEqual(updatedAt);
    });
  });

  describe('chart management', () => {
    it('should add chart to dashboard', () => {
      const dashboard = Dashboard.create({ name: 'Test' });

      dashboard.addChart(chart1, { x: 0, y: 0, width: 6, height: 2 });

      expect(dashboard.hasChart(chart1)).toBe(true);
      expect(dashboard.chartCount).toBe(1);
      expect(dashboard.chartIds).toContain(chart1);
    });

    it('should remove chart from dashboard', () => {
      const dashboard = Dashboard.create({ name: 'Test' });
      dashboard.addChart(chart1);
      dashboard.addChart(chart2);

      dashboard.removeChart(chart1);

      expect(dashboard.hasChart(chart1)).toBe(false);
      expect(dashboard.hasChart(chart2)).toBe(true);
      expect(dashboard.chartCount).toBe(1);
    });

    it('should update chart position', () => {
      const dashboard = Dashboard.create({ name: 'Test' });
      dashboard.addChart(chart1, { x: 0, y: 0, width: 6, height: 2 });

      dashboard.updateChartPosition(chart1, { x: 6, y: 0 });

      const item = dashboard.layout.getItem(chart1);
      expect(item?.x).toBe(6);
    });

    it('should update multiple chart positions', () => {
      const dashboard = Dashboard.create({ name: 'Test' });
      dashboard.addChart(chart1, { x: 0, y: 0, width: 6, height: 2 });
      dashboard.addChart(chart2, { x: 6, y: 0, width: 6, height: 2 });

      dashboard.updateChartPositions([
        { chartId: chart1, updates: { y: 2 } },
        { chartId: chart2, updates: { y: 2 } },
      ]);

      const item1 = dashboard.layout.getItem(chart1);
      const item2 = dashboard.layout.getItem(chart2);
      expect(item1?.y).toBe(2);
      expect(item2?.y).toBe(2);
    });
  });

  describe('layout management', () => {
    it('should set layout', () => {
      const dashboard = Dashboard.create({ name: 'Test' });
      const newLayout = DashboardLayout.empty(16, 80).addItem(chart1, {
        x: 0,
        y: 0,
        width: 8,
        height: 3,
      });

      dashboard.setLayout(newLayout);

      expect(dashboard.layout.columns).toBe(16);
      expect(dashboard.layout.rowHeight).toBe(80);
      expect(dashboard.hasChart(chart1)).toBe(true);
    });

    it('should set row height', () => {
      const dashboard = Dashboard.create({ name: 'Test' });

      dashboard.setRowHeight(120);

      expect(dashboard.layout.rowHeight).toBe(120);
    });

    it('should throw error for invalid row height', () => {
      const dashboard = Dashboard.create({ name: 'Test' });

      expect(() => dashboard.setRowHeight(30)).toThrow(DashboardValidationError);
    });
  });

  describe('property updates', () => {
    it('should rename dashboard', () => {
      const dashboard = Dashboard.create({ name: 'Old Name' });

      dashboard.rename('New Name');

      expect(dashboard.name).toBe('New Name');
    });

    it('should throw error for empty name on rename', () => {
      const dashboard = Dashboard.create({ name: 'Test' });

      expect(() => dashboard.rename('')).toThrow(DashboardValidationError);
    });

    it('should update description', () => {
      const dashboard = Dashboard.create({ name: 'Test' });

      dashboard.setDescription('New description');

      expect(dashboard.description).toBe('New description');
    });

    it('should allow null description', () => {
      const dashboard = Dashboard.create({
        name: 'Test',
        description: 'Initial',
      });

      dashboard.setDescription(null);

      expect(dashboard.description).toBeNull();
    });
  });

  describe('validation', () => {
    it('should validate successfully for valid dashboard', () => {
      const dashboard = Dashboard.create({ name: 'Valid Dashboard' });
      dashboard.addChart(chart1);

      const validation = dashboard.validate();

      expect(validation.valid).toBe(true);
      expect(validation.errors).toHaveLength(0);
    });
  });

  describe('duplicate', () => {
    it('should create duplicate with new ID and name', () => {
      const original = Dashboard.create({
        name: 'Original',
        description: 'Description',
      });
      original.addChart(chart1, { x: 0, y: 0, width: 6, height: 2 });
      original.addChart(chart2, { x: 6, y: 0, width: 6, height: 2 });

      const duplicate = original.duplicate('Original (Copy)');

      expect(duplicate.id).not.toBe(original.id);
      expect(duplicate.name).toBe('Original (Copy)');
      expect(duplicate.description).toBe('Description');
      expect(duplicate.chartCount).toBe(2);
      expect(duplicate.hasChart(chart1)).toBe(true);
      expect(duplicate.hasChart(chart2)).toBe(true);
    });
  });

  describe('toJSON', () => {
    it('should serialize dashboard to JSON', () => {
      const dashboard = Dashboard.create({
        name: 'Test Dashboard',
        description: 'Test description',
      });
      dashboard.addChart(chart1, { x: 0, y: 0, width: 6, height: 2 });

      const json = dashboard.toJSON();

      expect(json.id).toBe(dashboard.id);
      expect(json.name).toBe('Test Dashboard');
      expect(json.description).toBe('Test description');
      expect(json.layout.columns).toBe(12);
      expect(json.layout.items).toHaveLength(1);
      expect(json.layout.items[0].chartId).toBe(chart1);
      expect(typeof json.createdAt).toBe('string');
      expect(typeof json.updatedAt).toBe('string');
    });
  });
});
